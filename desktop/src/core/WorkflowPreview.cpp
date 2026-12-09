#include "WorkflowPreview.h"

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

QJsonObject replay(const QJsonObject &draft, const QJsonArray &samples)
{
    if (!validDraft(draft)) return {{"ok",false},{"error", QStringLiteral("流程草案无效")}};
    if (samples.size() > 80) return {{"ok",false},{"error", QStringLiteral("模拟输入无效")}};
    const auto logical = draft["logicalInput"].toString();
    const auto channel = draft["channel"].toString();
    const auto threshold = draft["thresholdC"].toInt();
    const auto custom = draft["logEvent"].toString();
    QJsonArray rows;
    rows.append(record(0, "info", "workflow", "PREVIEW_STARTED",
                       {{"channel", channel}, {"logicalInput", logical}, {"thresholdC", threshold}}));
    bool wasAbove = false;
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
        const bool above = s["valueC"].toInt() >= threshold;
        if (above && !wasAbove) {
            // The audit record is unconditional. An empty extra log code never silences the alarm.
            rows.append(record(time, "warning", "workflow", "ALARM_LEVEL1", fields));
            if (!custom.isEmpty()) rows.append(record(time, "info", "user-rule", custom, fields));
        }
        wasAbove = above;
    }
    const QJsonObject journal{{"format","firesystem.simulation-journal"},{"version",1},
                              {"simulated",true},{"records",rows}};
    return {{"ok",true}, {"journal",journal}};
}
} // namespace FireSystem::WorkflowPreview
