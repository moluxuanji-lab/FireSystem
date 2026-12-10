#include "HandoffReplay.h"

#include "ScenarioBook.h"
#include "WorkflowPreview.h"

#include <QJsonArray>

namespace FireSystem::HandoffReplay {
namespace {
QJsonObject byId(const QJsonArray &items, const QJsonValue &id)
{
    for (const auto &entry : items) {
        const auto row = entry.toObject();
        if (row["id"] == id) return row;
    }
    return {};
}

QJsonObject graphFor(const QJsonObject &project)
{
    const auto workflow = project["workflow"].toObject();
    return workflow["format"] == "firesystem.scan-graph" ? workflow : WorkflowPreview::asGraph(workflow);
}

QJsonObject stimulusProblem(const QJsonObject &baseline, const QJsonObject &target, const QJsonObject &scenario)
{
    const auto baselineInputs = baseline["inputs"].toArray(), inputs = target["inputs"].toArray();
    const int scan = target["scanMs"].toInt();
    const int end = scenario["endMs"].toInt(-1);
    if (scan < 1 || end < 0 || end % scan || end / scan > 10000)
        return {{"reason", QStringLiteral("原结束时刻 %1 ms 不能按此侧 %2 ms 扫描周期原样运行").arg(end).arg(scan)},
                {"location", "endMs"}};
    int index = 0;
    for (const auto &entry : scenario["samples"].toArray()) {
        const auto row = entry.toObject();
        const auto at = row["timeMs"].toInt(-1);
        const auto loc = QStringLiteral("samples[%1]").arg(index++);
        if (at < 0 || at > end || at % scan)
            return {{"reason", QStringLiteral("原样本 %1 ms 未对齐此侧 %2 ms 扫描周期").arg(at).arg(scan)}, {"location", loc}};
        const auto id = row["input"];
        const auto ref = byId(baselineInputs, id), match = byId(inputs, id);
        const auto inputName = id.toString();
        if (match.isEmpty())
            return {{"reason", QStringLiteral("缺少原样本的逻辑输入 %1").arg(inputName)}, {"location", loc}};
        if (match["physical"] != row["physical"])
            return {{"reason", QStringLiteral("输入 %1 的原虚拟通道 %2，在此侧为 %3")
                    .arg(inputName, row["physical"].toString(), match["physical"].toString())}, {"location", loc}};
        if (match["kind"] != ref["kind"])
            return {{"reason", QStringLiteral("输入 %1 的种类已变，不能使用同一原始样本").arg(inputName)}, {"location", loc}};
    }
    return {};
}

QJsonObject side(const ProjectHandoff::Bundle &b, const QJsonObject &graph,
                 const QJsonObject &baseline, const QJsonObject &scenario)
{
    auto issue = stimulusProblem(baseline, graph, scenario);
    auto result = issue.isEmpty() ? ScenarioBook::evaluate(b.project, graph, scenario) : issue;
    if (!issue.isEmpty()) {
        result["status"] = "incompatible";
        result["executionComplete"] = false;
        result["evidenceComplete"] = false;
        result["observedThroughMs"] = -1;
        result["checks"] = QJsonArray{};
    }
    result["projectName"] = b.project["name"];
    result["projectId"] = b.project["projectId"];
    result["fileSha256"] = QString::fromLatin1(b.fileSha256.toHex());
    result["scanMs"] = graph["scanMs"];
    return result;
}

bool known(const QJsonObject &assertion)
{
    return assertion["status"] == "pass" || assertion["status"] == "fail";
}

QString relation(const QJsonObject &l, const QJsonObject &r)
{
    if (!known(l) || !known(r)) return QStringLiteral("unknown");
    for (const auto *key : {"status", "actual", "timeMs"})
        if (l[key] != r[key]) return QStringLiteral("different");
    return QStringLiteral("same");
}
} // namespace

QJsonObject run(const ProjectHandoff::Bundle &baseline, const ProjectHandoff::Bundle &candidate,
                const QString &leftScenarioId)
{
    if (!baseline.error.isEmpty() || !candidate.error.isEmpty())
        return {{"status", "unavailable"}, {"reason", QStringLiteral("请先检查两份交接包。")}};
    const auto scenario = byId(baseline.book["cases"].toArray(), leftScenarioId);
    if (scenario.isEmpty())
        return {{"status", "unavailable"}, {"reason", QStringLiteral("未找到左侧基准包中的所选工况。")}};
    const auto lg = graphFor(baseline.project), rg = graphFor(candidate.project);
    const auto left = side(baseline, lg, lg, scenario);
    const auto right = side(candidate, rg, lg, scenario);
    const auto lc = left["checks"].toArray(), rc = right["checks"].toArray();
    const auto expectations = scenario["expectations"].toArray();
    QJsonArray rows;
    int concreteDifferences = 0, unknownRows = 0;
    for (int i = 0; i < expectations.size(); ++i) {
        const auto l = i < lc.size() ? lc[i].toObject() : QJsonObject();
        const auto r = i < rc.size() ? rc[i].toObject() : QJsonObject();
        const auto e = expectations[i].toObject();
        const auto change = relation(l, r);
        if (change == "different") ++concreteDifferences;
        if (change == "unknown") ++unknownRows;
        QJsonObject row{{"number", i + 1}, {"assertion", e}, {"left", l}, {"right", r}, {"change", change}};
        if (e["kind"] == "output") {
            row["leftPhysical"] = byId(lg["outputs"].toArray(), e["subject"])["physical"].toString();
            row["rightPhysical"] = byId(rg["outputs"].toArray(), e["subject"])["physical"].toString();
        }
        rows.append(row);
    }
    const bool incompatible = left["status"] == "incompatible" || right["status"] == "incompatible";
    const bool uncertain = unknownRows > 0 || !left["evidenceComplete"].toBool() || !right["evidenceComplete"].toBool();
    const auto status = incompatible ? "incompatible" : uncertain ? "unknown"
                                                      : concreteDifferences > 0 ? "different" : "same";
    return {{"status", status}, {"caseId", scenario["id"]}, {"caseName", scenario["name"]},
            {"caseSha256", ScenarioBook::digest(scenario)}, {"endMs", scenario["endMs"]},
            {"sampleCount", scenario["samples"].toArray().size()}, {"assertionCount", expectations.size()},
            {"differenceCount", concreteDifferences}, {"unknownRows", unknownRows},
            {"left", left}, {"right", right}, {"assertions", rows}};
}
} // namespace FireSystem::HandoffReplay
