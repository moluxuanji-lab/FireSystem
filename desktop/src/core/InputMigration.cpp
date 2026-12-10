#include "InputMigration.h"
#include "GraphPreview.h"
#include "OfflineProject.h"
#include "ProjectHandoff.h"
#include "ProjectImage.h"
#include "ScenarioBook.h"
#include "image.h"

#include <QDateTime>
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QRegularExpression>
#include <QSaveFile>

namespace FireSystem::InputMigration {
namespace {
constexpr qsizetype maxBytes = 2 * ProjectHandoff::maxBytes + ScenarioBook::maxFileBytes + 4096;
const auto format = QStringLiteral("firesystem.input-migration");
bool supported(const QJsonObject &graph)
{
    const auto image = GraphPreview::compileImage(graph);
    fsp_profile profile{};
    return fsp_decode(&profile, reinterpret_cast<const uint8_t *>(image.constData()), size_t(image.size()))
        && fsd_profile_supported(&profile);
}

Checkpoint invalid(const QString &reason)
{
    Checkpoint result;
    result.error = reason;
    return result;
}

Checkpoint decode(const QByteArray &bytes)
{
    QJsonParseError error;
    const auto value = QJsonDocument::fromJson(bytes, &error).object();
    if (bytes.size() > maxBytes || error.error != QJsonParseError::NoError || value.size() != 8
        || value["format"] != format || value["version"].toInteger() != 1
        || !QDateTime::fromString(value["utc"].toString(), Qt::ISODateWithMs).isValid())
        return invalid(QStringLiteral("迁移检查点不完整或版本不受支持"));
    const auto before = ProjectHandoff::decode(QJsonDocument(value["before"].toObject()).toJson(QJsonDocument::Compact));
    const auto after = ProjectHandoff::decode(QJsonDocument(value["after"].toObject()).toJson(QJsonDocument::Compact));
    const auto selection = value["selection"].toObject();
    if (!before.error.isEmpty() || !after.error.isEmpty() || selection.size() != 3)
        return invalid(QStringLiteral("无法核对迁移前后的工程与工况"));
    const auto priorBook = value["priorBook"].toObject();
    const auto projectId = before.project["projectId"].toString();
    if (!ScenarioBook::validate(priorBook, projectId).isEmpty()
        || priorBook["cases"] != before.book["cases"]
        || (priorBook.contains("scope") && priorBook["scope"] != before.book["scope"])
        || value["priorBookSha256"] != ScenarioBook::digest(priorBook))
        return invalid(QStringLiteral("原始工况及历史报告不能核对"));
    const auto computed = plan(before.project, priorBook, selection["input"].toString(),
                               selection["nextId"].toString(), selection["nextPhysical"].toString());
    if (!computed.error.isEmpty() || computed.project != after.project || computed.book != after.book)
        return invalid(QStringLiteral("迁移检查点前后版本不吻合"));
    return {before.project, priorBook, after.project, after.book, selection, value["utc"].toString(), {}};
}
}

Plan plan(const QJsonObject &project, const QJsonObject &book, const QString &input,
          const QString &nextId, const QString &nextPhysical)
{
    auto fail = [](const QString &message) { return Plan{{}, {}, {}, message}; };
    auto graph = project["workflow"].toObject();
    if (graph["format"] != "firesystem.scan-graph")
        return fail(QStringLiteral("请先在流程设计页应用图形流程；旧版简式流程不直接迁移"));
    if (const auto error = OfflineProject::error(project); !error.isEmpty()) return fail(error);
    if (!supported(graph)) return fail(QStringLiteral("当前流程超出受支持的虚拟通道能力"));
    if (const auto error = ProjectHandoff::checkScenarios(project, book); !error.isEmpty()) return fail(error);

    static const QRegularExpression idPattern(QStringLiteral("\\A[A-Za-z][A-Za-z0-9_.-]{0,39}\\z"));
    if (!idPattern.match(nextId).hasMatch())
        return fail(QStringLiteral("逻辑输入名须以英文字母开头，只能包含字母、数字、点、下划线或连字符，最多 40 字符"));
    auto inputs = graph["inputs"].toArray();
    qsizetype index = -1;
    for (qsizetype i = 0; i < inputs.size(); ++i)
        if (inputs.at(i).toObject()["id"] == input) index = i;
    if (index < 0) return fail(QStringLiteral("请选择当前工程中的逻辑输入"));
    auto replaced = inputs.at(index).toObject();
    const auto physical = replaced["physical"].toString();
    if (nextId == input && nextPhysical == physical)
        return fail(QStringLiteral("新名称和通道均未变化"));
    for (qsizetype i = 0; i < inputs.size(); ++i) {
        if (i == index) continue;
        const auto row = inputs.at(i).toObject();
        if (row["id"] == nextId) return fail(QStringLiteral("新逻辑名称已被另一个输入使用"));
        if (row["physical"] == nextPhysical) return fail(QStringLiteral("新虚拟通道已被另一个输入使用"));
    }
    for (auto row : graph["outputs"].toArray())
        if (row.toObject()["physical"] == nextPhysical) return fail(QStringLiteral("新虚拟通道已被输出使用"));

    replaced["id"] = nextId;
    replaced["physical"] = nextPhysical;
    inputs[index] = replaced;
    graph["inputs"] = inputs;
    // Only visit input-typed references: a, b, when, id, code, text, flag
    // and output have distinct namespaces and are intentionally left intact.
    QJsonArray impacts;
    const auto impact = [&impacts](const QString &kind, const QString &name, int count = 1) {
        impacts.append(QJsonObject{{"kind", kind}, {"name", name}, {"count", count}});
    };
    auto nodes = graph["nodes"].toArray();
    for (qsizetype i = 0; i < nodes.size(); ++i) {
        auto row = nodes.at(i).toObject();
        const auto op = row["op"].toString();
        if ((op == "ge" || op == "eq" || op == "valid") && row["input"] == input) {
            impact(QStringLiteral("condition"), row["id"].toString());
            row["input"] = nextId;
            nodes[i] = row;
        }
    }
    graph["nodes"] = nodes;
    auto actions = graph["actions"].toArray();
    for (qsizetype i = 0; i < actions.size(); ++i) {
        auto row = actions.at(i).toObject();
        if (row["op"] == "log" && row["capture"] == input) {
            impact(QStringLiteral("capture"), row["id"].toString());
            row["capture"] = nextId;
            actions[i] = row;
        }
    }
    graph["actions"] = actions;
    if (!supported(graph)) return fail(QStringLiteral("新通道不受支持或类型不一致；仅支持同一输入类型的虚拟通道"));

    auto migrated = project;
    migrated["workflow"] = graph;
    if (migrated.contains("rxMap")) {
        auto bindings = migrated["rxMap"].toArray();
        for (qsizetype i = 0; i < bindings.size(); ++i) {
            auto row = bindings.at(i).toObject();
            if (row["input"] != input) continue;
            const auto source = row["source"].toString();
            impact(source == "rs485" ? QStringLiteral("serial") : QStringLiteral("can"),
                   source == "rs485" ? QStringLiteral("站号 %1").arg(row["id"].toInt())
                                     : QStringLiteral("0x%1 · %2").arg(row["id"].toInt(), 0, 16)
                                           .arg(source == "ext" ? QStringLiteral("扩展帧") : QStringLiteral("标准帧")));
            row["input"] = nextId;
            bindings[i] = row;
        }
        migrated["rxMap"] = bindings;
    }

    auto nextBook = book;
    auto cases = nextBook["cases"].toArray();
    for (qsizetype i = 0; i < cases.size(); ++i) {
        auto scenario = cases.at(i).toObject();
        auto samples = scenario["samples"].toArray();
        int hits = 0;
        for (qsizetype j = 0; j < samples.size(); ++j) {
            auto row = samples.at(j).toObject();
            if (row["input"] == input) {
                row["input"] = nextId;
                row["physical"] = nextPhysical;
                samples[j] = row;
                ++hits;
            }
        }
        if (hits) {
            impact(QStringLiteral("scenario"), scenario["name"].toString(), hits);
            scenario["samples"] = samples;
            cases[i] = scenario;
        }
    }
    nextBook["cases"] = cases;
    if (const auto count = book["reports"].toObject().size(); count)
        impact(QStringLiteral("report"), QStringLiteral("旧报告留在源版本"), int(count));
    nextBook["reports"] = QJsonObject{};
    nextBook["scope"] = ProjectHandoff::scope(migrated);

    if (const auto error = OfflineProject::error(migrated); !error.isEmpty()) return fail(error);
    if (const auto error = ProjectHandoff::checkScenarios(migrated, nextBook); !error.isEmpty()) return fail(error);
    // After undoing only the physical pin change, the compiled package must
    // match exactly. This also proves no changes in timing, routes or RX decoding.
    const auto beforeImage = compileSimulationProject(project);
    const auto afterImage = compileSimulationProject(migrated);
    auto normalized = migrated;
    replaced["physical"] = physical;
    inputs[index] = replaced;
    graph["inputs"] = inputs;
    normalized["workflow"] = graph;
    if (beforeImage.isEmpty() || afterImage.isEmpty() || beforeImage != compileSimulationProject(normalized))
        return fail(QStringLiteral("无法证明迁移保持原有离线运行配置，未进行修改"));
    return {migrated, nextBook, impacts, {}};
}

QJsonObject checkpoint(const QJsonObject &project, const QJsonObject &book, const Plan &migration,
                       const QString &input, const QString &nextId, const QString &nextPhysical)
{
    return {{"format", format}, {"version", 1},
            {"selection", QJsonObject{{"input",input},{"nextId",nextId},{"nextPhysical",nextPhysical}}},
            {"utc", QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs)},
            {"before", ProjectHandoff::encode(project, book)}, {"after", ProjectHandoff::encode(migration.project, migration.book)},
            {"priorBook", book}, {"priorBookSha256", ScenarioBook::digest(book)}};
}

QString save(const QString &path, const QJsonObject &document)
{
    const auto bytes = QJsonDocument(document).toJson(QJsonDocument::Compact);
    const auto checked = decode(bytes);
    if (!checked.error.isEmpty()) return checked.error;
    const QFileInfo target(path);
    if (target.exists() || target.isSymLink()) return QStringLiteral("迁移检查点路径已占用，未写入");
    QSaveFile output(path);
    output.setDirectWriteFallback(false);
    if (!output.open(QIODevice::WriteOnly) || output.write(bytes) != bytes.size() || !output.commit())
        return QStringLiteral("不能保存迁移检查点，源工程和工况未改动");
    return {};
}

Checkpoint read(const QString &path)
{
    QFile in(path);
    const QFileInfo info(path);
    if (info.isSymLink() || QFileInfo(info.absolutePath()).isSymLink() || !info.isFile() || !in.open(QIODevice::ReadOnly) || in.size() > maxBytes)
        return invalid(QStringLiteral("迁移检查点无法读取"));
    const auto bytes = in.read(maxBytes + 1);
    if (in.error() != QFileDevice::NoError) return invalid(QStringLiteral("迁移检查点无法完整读取"));
    return decode(bytes);
}

bool validToken(const QString &token)
{
    static const QRegularExpression re(QStringLiteral("\\A[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\\z"));
    return re.match(token).hasMatch();
}
}
