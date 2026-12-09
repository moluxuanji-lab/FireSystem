#include "WorkflowPreview.h"
#include "GraphPreview.h"
#include "image.h"

#include <QJsonDocument>
#include <QRegularExpression>

namespace FireSystem::WorkflowPreview {
namespace {

bool knownChannel(const QJsonValue &value)
{
    return value == QJsonValue("T1") || value == QJsonValue("T2");
}

bool celsius(const QJsonValue &value)
{
    // The editor's synthetic signals use whole degrees, with explicit bounds.
    const auto n = value.toInteger(-1000);
    return n >= -100 && n <= 250;
}

QJsonObject record(qint64 time, const QString &level, const QString &source,
                   const QString &event, const QJsonObject &fields)
{
    return {{"timeMs", time}, {"level", level}, {"source", source}, {"event", event},
            {"detail", QString::fromUtf8(QJsonDocument(fields).toJson(QJsonDocument::Compact))},
            {"fields", fields}};
}

} // namespace

bool validDraft(const QJsonObject &d)
{
    static const QRegularExpression tag(QStringLiteral("^[A-Za-z][A-Za-z0-9_.-]{0,31}\\z"));
    static const QRegularExpression customCode(QStringLiteral("^USER\\.[A-Z][A-Z0-9_.]{0,38}\\z"));
    return d.size() == 8 && d["format"] == QJsonValue("firesystem.offline-workflow")
        && d["version"].toDouble(-1) == 1.0 && d["comparison"] == QJsonValue("atLeast")
        && d["alarm"] == QJsonValue("level1") && knownChannel(d["channel"])
        && tag.match(d["logicalInput"].toString()).hasMatch() && celsius(d["thresholdC"])
        && d["logEvent"].isString()
        && (d["logEvent"].toString().isEmpty() || customCode.match(d["logEvent"].toString()).hasMatch());
}

QJsonObject asGraph(const QJsonObject &d)
{
    if(!validDraft(d))return {};
    const auto input=d["logicalInput"].toString();
    QJsonArray actions{QJsonObject{{"id","level1"},{"op","alarm"},{"when","atLeast"},{"code","ALARM_LEVEL1"}}};
    if(!d["logEvent"].toString().isEmpty())actions.append(QJsonObject{{"id","extra"},{"op","log"},{"when","atLeast"},{"code",d["logEvent"]}});
    return {{"format","firesystem.scan-graph"},{"version",1},{"scanMs",1},{"inputs",QJsonArray{QJsonObject{
        {"id",input},{"physical",d["channel"].toString()=="T1"?"AI1":"AI2"},{"kind","analog"},{"ttlMs",FSP_MAX_DURATION_MS}}}},
        {"outputs",QJsonArray{}},{"flags",QJsonArray{}},{"nodes",QJsonArray{QJsonObject{{"id","atLeast"},{"op","ge"},{"input",input},{"value",d["thresholdC"]}}}},
        {"actions",actions}};
}

QJsonObject replay(const QJsonObject &draft, const QJsonArray &samples)
{
    if (!validDraft(draft)) return {{"ok",false},{"error", QStringLiteral("流程草案无效")}};
    if (samples.size() > 80) return {{"ok",false},{"error", QStringLiteral("模拟输入无效")}};
    const auto logical = draft["logicalInput"].toString();
    const auto channel = draft["channel"].toString();
    const auto threshold = draft["thresholdC"].toInt();
    QJsonArray rows;
    rows.append(record(0, "info", "workflow", "PREVIEW_STARTED",
                       {{"channel", channel}, {"logicalInput", logical}, {"thresholdC", threshold}}));
    // Older single-threshold drafts are only a UI projection of the shared
    // graph. Existing journal labels and per-sample ordering are preserved.
    const auto bytes=GraphPreview::compileImage(asGraph(draft));fsp_profile g{};fsp_state state{};
    if(bytes.isEmpty()||!fsp_decode(&g,reinterpret_cast<const uint8_t *>(bytes.constData()),bytes.size())||fsp_reset(&g.p,&state)!=FSP_OK)
        return {{"ok",false},{"error",QStringLiteral("流程草案无效")}};
    qint64 previous = 0;
    for (const auto &value : samples) {
        const auto s = value.toObject();
        const qint64 time = s["timeMs"].toInteger(-1);
        if (time < previous || time > 2147483647 || !knownChannel(s["channel"]) || !celsius(s["valueC"]))
            return {{"ok",false},{"error", QStringLiteral("模拟输入无效")}};
        previous = time;
        const bool mapped = s["channel"].toString() == channel;
        const QJsonObject fields{{"logicalInput", mapped ? logical : QString()}, {"channel", s["channel"]},
                                 {"valueC", s["valueC"]}, {"thresholdC", threshold}, {"mapped", mapped}};
        rows.append(record(time, "info", "simulation", "INPUT_SAMPLED", fields));
        if (!mapped) continue;
        const fsp_input in{true,s["valueC"].toInt()};fsp_events fired{};
        if(fsp_scan(&g.p,&state,&in,uint32_t(time),&fired)!=FSP_OK)return {{"ok",false},{"error", QStringLiteral("模拟输入无效")}};
        for(unsigned j=0;j<fired.count;++j){const auto k=fired.data[j].index;
            const bool alarm=g.p.act[k].op==FSP_ALARM;rows.append(record(time,alarm?"warning":"info",alarm?"workflow":"user-rule",
                QString::fromLatin1(g.annotation[k]),fields));}
    }
    const QJsonObject journal{{"format","firesystem.simulation-journal"},{"version",1},
                              {"simulated",true},{"records",rows}};
    return {{"ok",true}, {"journal",journal}};
}
} // namespace FireSystem::WorkflowPreview
