#include "ScenarioBook.h"
#include "GraphPreview.h"

#include <QCryptographicHash>
#include <QDateTime>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QRegularExpression>
#include <QSaveFile>
#include <QSet>

namespace FireSystem::ScenarioBook {
namespace {
const QString format = QStringLiteral("firesystem.scenario-book");
const QString pass = QStringLiteral("pass"), fail = QStringLiteral("fail"), unknown = QStringLiteral("unknown");
constexpr int maxTimelineMs = 10000000; // GraphPreview: at most 10,000 intervals of <= 1,000 ms.

bool boundedInteger(const QJsonValue &value, int low, int high)
{
    const auto n = value.toInteger(qint64(low) - 1);
    return n >= low && n <= high;
}

bool simpleId(const QJsonValue &value, const QRegularExpression &re)
{
    return value.isString() && re.match(value.toString()).hasMatch();
}

bool sha(const QJsonValue &value)
{
    static const QRegularExpression pattern(QStringLiteral("\\A[0-9a-f]{64}\\z"));
    return simpleId(value, pattern);
}

bool token(const QJsonValue &value)
{
    static const QRegularExpression pattern(QStringLiteral("\\A[A-Za-z][A-Za-z0-9_.-]{0,47}\\z"));
    return simpleId(value, pattern);
}

bool caseToken(const QJsonValue &value)
{
    // The GUI generates local IDs. Restrict file imports to the same namespace.
    static const QRegularExpression pattern(QStringLiteral("\\Acase-[1-9][0-9]?\\z"));
    return simpleId(value, pattern);
}

bool projectToken(const QJsonValue &value)
{
    static const QRegularExpression pattern(QStringLiteral("\\A[A-Za-z0-9][A-Za-z0-9_.-]{0,47}\\z"));
    return simpleId(value, pattern);
}

bool length(const QJsonValue &value, int maximum)
{
    return value.isString() && value.toString().size() <= maximum;
}

bool keys(const QJsonObject &o, std::initializer_list<const char *> allowed)
{
    if (o.size() != int(allowed.size())) return false;
    for (const auto *key : allowed) if (!o.contains(key)) return false;
    return true;
}

bool nonemptyName(const QJsonValue &v)
{
    if (!length(v, 64) || v.toString().trimmed().isEmpty()) return false;
    for (const auto c : v.toString()) if (c.category() == QChar::Other_Control) return false;
    return true;
}

bool caseShape(const QJsonObject &c)
{
    if (!keys(c, {"id", "name", "endMs", "samples", "expectations"}) || !caseToken(c["id"]) || !nonemptyName(c["name"])
        || !boundedInteger(c["endMs"], 0, maxTimelineMs) || !c["samples"].isArray() || !c["expectations"].isArray()) return false;
    const auto samples = c["samples"].toArray();
    if (samples.size() > maxSamples) return false;
    for (const auto &entry : samples) {
        const auto s = entry.toObject();
        if (!keys(s, {"timeMs", "input", "physical", "value"}) || !boundedInteger(s["timeMs"], 0, maxTimelineMs)
            || !token(s["input"]) || !token(s["physical"])
            || (!s["value"].isNull() && !boundedInteger(s["value"], -1000000, 1000000))) return false;
    }
    const auto expectations = c["expectations"].toArray();
    if (expectations.size() > maxExpectations) return false;
    for (const auto &entry : expectations) {
        const auto e = entry.toObject();
        const auto kind = e["kind"].toString();
        if (kind == "output") {
            if (!keys(e, {"kind", "subject", "on"}) || !token(e["subject"]) || !e["on"].isBool()) return false;
        } else if (kind == "occurs" || kind == "absent") {
            if (!keys(e, {"kind", "subject", "code", "fromMs", "toMs"}) || !token(e["subject"]) || !token(e["code"])
                || !boundedInteger(e["fromMs"], 0, maxTimelineMs) || !boundedInteger(e["toMs"], 0, maxTimelineMs)) return false;
        } else return false;
    }
    return true;
}

bool resultStatus(const QJsonValue &v)
{
    return v == pass || v == fail || v == unknown;
}

bool reportShape(const QJsonObject &r)
{
    if (!keys(r, {"projectId", "projectSha256", "graphSha256", "caseSha256", "utc", "status", "reason",
                  "location", "first", "checks", "executionComplete", "evidenceComplete", "observedThroughMs", "omittedRecords"})
        || !projectToken(r["projectId"]) || !sha(r["projectSha256"]) || !sha(r["graphSha256"]) || !sha(r["caseSha256"])
        || !length(r["utc"], 32) || !QDateTime::fromString(r["utc"].toString(), Qt::ISODateWithMs).isValid()
        || !resultStatus(r["status"]) || !length(r["reason"], 160) || !length(r["location"], 80)
        || !r["executionComplete"].isBool() || !r["evidenceComplete"].isBool() || !boundedInteger(r["observedThroughMs"], -1, maxTimelineMs)
        || !boundedInteger(r["omittedRecords"], 0, 2000000) || !r["checks"].isArray()) return false;
    const auto checks = r["checks"].toArray();
    if (checks.size() > maxExpectations || !boundedInteger(r["first"], -1, checks.size() - 1)) return false;
    for (const auto &v : checks) {
        const auto c = v.toObject();
        if (!keys(c, {"status", "expected", "actual", "timeMs"})
            || !resultStatus(c["status"]) || !length(c["expected"], 160) || !length(c["actual"], 160)
            || (!c["timeMs"].isNull() && !boundedInteger(c["timeMs"], 0, maxTimelineMs))) return false;
    }
    return true;
}

QJsonObject findById(const QJsonArray &source, const QString &id)
{
    for (const auto &v : source) {
        const auto o = v.toObject();
        if (o["id"] == id) return o;
    }
    return {};
}

QJsonObject prepareTimeline(const QJsonObject &graph, const QJsonObject &scenario, QJsonArray &timeline)
{
    const auto inputs = graph["inputs"].toArray();
    for (const auto &value : scenario["samples"].toArray()) {
        const auto row = value.toObject();
        const auto mapped = findById(inputs, row["input"].toString());
        if (mapped.isEmpty() || mapped["physical"] != row["physical"])
            return {{"error", QStringLiteral("输入映射已失效：%1 → %2").arg(row["input"].toString(), row["physical"].toString())},
                    {"location", QStringLiteral("changes[%1]").arg(timeline.size())}};
        timeline.append(QJsonObject{{"timeMs", row["timeMs"]}, {"physical", row["physical"]}, {"value", row["value"]}});
    }
    return {};
}

QJsonObject assertion(const QString &status, const QString &expected, const QString &actual, QJsonValue time = QJsonValue::Null)
{
    return {{"status", status}, {"expected", expected}, {"actual", actual}, {"timeMs", time}};
}

QString label(const QJsonObject &e, int end)
{
    const auto id = e["subject"].toString();
    if (e["kind"] == "output")
        return QStringLiteral("%1 ms：%2 %3").arg(end).arg(id, e["on"].toBool() ? QStringLiteral("开启") : QStringLiteral("关闭"));
    return QStringLiteral("[%1, %2] ms：%3 %4 · %5").arg(e["fromMs"].toInt()).arg(e["toMs"].toInt())
        .arg(e["kind"] == "occurs" ? QStringLiteral("至少出现一次") : QStringLiteral("不得出现"), id, e["code"].toString());
}
} // namespace

QString digest(const QJsonObject &object)
{
    return QString::fromLatin1(QCryptographicHash::hash(QJsonDocument(object).toJson(QJsonDocument::Compact),
                                                       QCryptographicHash::Sha256).toHex());
}

QJsonObject blank(const QString &projectId)
{
    return {{"format", format}, {"version", 1}, {"projectId", projectId}, {"cases", QJsonArray{}}, {"reports", QJsonObject{}}};
}

QString validate(const QJsonObject &document, const QString &projectId)
{
    auto base = document;
    const auto scope = base.take("scope");
    if (!scope.isUndefined()) {
        const auto binding = scope.toObject();
        if (!keys(binding, {"projectSha256", "graphSha256"}) || !sha(binding["projectSha256"]) || !sha(binding["graphSha256"]))
            return QStringLiteral("工况包的工程版本绑定无效");
    }
    if (!keys(base, {"format", "version", "projectId", "cases", "reports"}) || document["format"] != format
        || !boundedInteger(document["version"], 1, 1) || !projectToken(document["projectId"]))
        return QStringLiteral("不是受支持的工况包（版本 1）");
    if (document["projectId"] != projectId) return QStringLiteral("工况包不属于当前工程");
    if (!document["cases"].isArray() || !document["reports"].isObject()) return QStringLiteral("工况包内容无效");
    const auto cases = document["cases"].toArray();
    if (cases.size() > maxCases) return QStringLiteral("每个工程最多保存 %1 个工况").arg(maxCases);
    QSet<QString> ids, names;
    for (qsizetype i = 0; i < cases.size(); ++i) {
        const auto c = cases.at(i).toObject();
        const auto id = c["id"].toString(), name = c["name"].toString().trimmed();
        if (!caseShape(c) || ids.contains(id) || names.contains(name))
            return QStringLiteral("第 %1 个工况格式无效或名称重复").arg(i + 1);
        ids.insert(id);
        names.insert(name);
    }
    const auto reports = document["reports"].toObject();
    for (auto it = reports.constBegin(); it != reports.constEnd(); ++it)
        if (!ids.contains(it.key()) || !reportShape(it.value().toObject()) || it.value().toObject()["projectId"] != projectId)
            return QStringLiteral("工况历史结果格式或工程标识不匹配");
    return {};
}

QJsonObject evaluate(const QJsonObject &project, const QJsonObject &graph, const QJsonObject &scenario)
{
    const auto graphSha = digest(graph), projectSha = digest(project);
    QJsonObject report{{"projectId", project["projectId"]}, {"projectSha256", projectSha}, {"graphSha256", graphSha},
        {"caseSha256", digest(scenario)}, {"utc", QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs)},
        {"status", unknown}, {"location", ""}, {"reason", ""}, {"checks", QJsonArray{}}, {"first", -1},
        {"executionComplete", false}, {"evidenceComplete", false}, {"observedThroughMs", -1}, {"omittedRecords", 0}};
    const auto unavailable = [&](const QString &reason, const QString &where) {
        report["reason"] = reason; report["location"] = where; return report;
    };

    if (!caseShape(scenario)) return unavailable(QStringLiteral("工况格式无效"), QStringLiteral("case"));
    const auto checks = scenario["expectations"].toArray();
    if (checks.isEmpty()) return unavailable(QStringLiteral("请先编写至少一条独立预期"), QStringLiteral("expectations"));
    const auto outputs = graph["outputs"].toArray(), actions = graph["actions"].toArray();
    const int end = scenario["endMs"].toInt();
    QJsonArray timeline;
    const auto invalidMapping = prepareTimeline(graph, scenario, timeline);
    if (!invalidMapping.isEmpty())
        return unavailable(invalidMapping["error"].toString(), invalidMapping["location"].toString());
    const auto observed = GraphPreview::replay(graph, timeline, end);
    const auto journal = observed["journal"].toObject();
    const auto records = journal["records"].toArray();
    const bool complete = observed["ok"].toBool() && !journal["partial"].toBool() && !records.isEmpty()
        && records.last().toObject()["event"] == "REPLAY_FINISHED" && records.last().toObject()["timeMs"] == end;
    const int omitted = journal["omittedRecords"].toInt();
    int through = -1;
    if (complete && omitted == 0) {
        through = end;
    } else if (!records.isEmpty()) {
        // The retained prefix is ordered, followed by a synthetic terminal record.
        // Do not claim the entire final prefix tick unless it was fully observed.
        const auto boundary = (omitted > 0 && records.size() > 1 ? records.at(records.size() - 2) : records.last()).toObject();
        through = boundary["timeMs"].toInt(0) - 1;
    }
    const bool evidenceComplete = complete && omitted == 0;
    report["executionComplete"] = complete;
    report["evidenceComplete"] = evidenceComplete;
    report["observedThroughMs"] = through;
    report["omittedRecords"] = omitted;
    if (!complete) {
        report["reason"] = observed["error"].toString(QStringLiteral("回放未完整执行"));
        report["location"] = observed["location"];
    } else if (!evidenceComplete) {
        report["reason"] = QStringLiteral("回放已完成，但日志截断，整体证据不完整");
        report["location"] = QStringLiteral("journal");
    }

    QJsonArray outcomes;
    int firstFailure = -1, firstUnknown = -1;
    for (const auto &value : checks) {
        const auto e = value.toObject();
        const auto id = e["subject"].toString(), desc = label(e, end), kind = e["kind"].toString();
        QJsonObject r;
        if (kind == "output") {
            const auto actual = observed["outputs"].toObject().value(id);
            if (findById(outputs, id).isEmpty()) r = assertion(unknown, desc, QStringLiteral("逻辑输出未定义或已删除"));
            else if (!complete || !actual.isBool()) r = assertion(unknown, desc, QStringLiteral("没有观测到有效终态"));
            else r = assertion(actual == e["on"] ? pass : fail, desc,
                               actual.toBool() ? QStringLiteral("输出开启") : QStringLiteral("输出关闭"), end);
        } else {
            const auto a = findById(actions, id);
            const int from = e["fromMs"].toInt(), to = e["toMs"].toInt();
            if (from > to || to > end) r = assertion(unknown, desc, QStringLiteral("时间窗倒置或超过结束时间"));
            else if ((a["op"] != "alarm" && a["op"] != "log") || a["code"] != e["code"])
                r = assertion(unknown, desc, QStringLiteral("动作或事件代码已失效"));
            else {
                int hit = -1, outside = -1;
                for (const auto &record : records) {
                    const auto item = record.toObject();
                    if (item["event"] != e["code"] || item["fields"].toObject()["action"] != id) continue;
                    const int t = item["timeMs"].toInt(-1);
                    if (t >= from && t <= to) { hit = t; break; }
                    if (outside < 0) outside = t;
                }
                const bool must = kind == "occurs";
                if (hit >= 0) r = assertion(must ? pass : fail, desc, QStringLiteral("已观测到 %1 · %2").arg(id, e["code"].toString()), hit);
                else if (through < to)
                    r = assertion(unknown, desc, through < 0 ? QStringLiteral("时间窗无完整观测")
                        : QStringLiteral("完整记录仅至 %1 ms，不能证明未发生").arg(through));
                else if (outside >= 0 && must)
                    r = assertion(fail, desc, QStringLiteral("窗口内未出现；已观测到窗口外事件"), outside);
                else r = assertion(must ? fail : pass, desc, QStringLiteral("在完整观测窗口内未出现"), to);
            }
        }
        const auto position = int(outcomes.size());
        if (r["status"] == fail && firstFailure < 0) firstFailure = position;
        if (r["status"] == unknown && firstUnknown < 0) firstUnknown = position;
        outcomes.append(r);
    }
    report["status"] = firstFailure >= 0 ? fail : (!evidenceComplete || firstUnknown >= 0 ? unknown : pass);
    report["first"] = firstFailure >= 0 ? firstFailure : firstUnknown;
    report["checks"] = outcomes;
    return report;
}

QJsonObject inspectScan(const QJsonObject &project, const QJsonObject &graph, const QJsonObject &scenario, int timeMs)
{
    const auto bind = [&](QJsonObject result) {
        if(!result["ok"].toBool()&&!result.contains("status"))result["status"]="unavailable";
        result["timeMs"] = timeMs;
        result["caseName"] = scenario["name"];
        result["caseId"] = scenario["id"];
        result["projectId"] = project["projectId"];
        result["projectSha256"] = digest(project);
        result["graphSha256"] = digest(graph);
        result["caseSha256"] = digest(scenario);
        return result;
    };
    if (!caseShape(scenario)) return bind({{"ok", false}, {"error", QStringLiteral("工况格式无效")}, {"location", "case"}});
    QJsonArray timeline;
    auto invalidMapping = prepareTimeline(graph, scenario, timeline);
    if (!invalidMapping.isEmpty()) {
        invalidMapping["ok"] = false;
        return bind(invalidMapping);
    }
    return bind(GraphPreview::inspectScan(graph, timeline, scenario["endMs"].toInt(), timeMs));
}

QJsonObject load(const QString &path, const QString &projectId)
{
    if (!QFileInfo::exists(path)) return {{"ok", true}, {"document", blank(projectId)}};
    QFile input(path);
    if (!QFileInfo(path).isFile() || !input.open(QIODevice::ReadOnly) || input.size() > maxFileBytes)
        return {{"ok", false}, {"error", QStringLiteral("无法读取工况包，或文件超过 512 KB")}};
    QJsonParseError parse;
    const auto data = input.read(maxFileBytes + 1);
    const auto file = QJsonDocument::fromJson(data, &parse);
    const auto value = file.object();
    const auto error = data.size() > maxFileBytes || parse.error != QJsonParseError::NoError
        ? QStringLiteral("工况包无法解析") : validate(value, projectId);
    if (!error.isEmpty()) return {{"ok", false}, {"error", error}};
    return {{"ok", true}, {"document", value}};
}

QString save(const QString &path, const QJsonObject &document, const QString &projectId)
{
    const auto error = validate(document, projectId);
    if (!error.isEmpty()) return error;
    const auto bytes = QJsonDocument(document).toJson(QJsonDocument::Compact);
    if (bytes.size() > maxFileBytes) return QStringLiteral("工况包超过 512 KB，未覆盖原文件");
    QSaveFile file(path);
    file.setDirectWriteFallback(false);
    if (!file.open(QIODevice::WriteOnly) || file.write(bytes) != bytes.size() || !file.commit())
        return QStringLiteral("工况包不能保存；原文件未覆盖");
    return {};
}
} // namespace FireSystem::ScenarioBook
