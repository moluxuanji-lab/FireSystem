#include "ProjectHandoff.h"
#include "OfflineProject.h"
#include "ScenarioBook.h"
#include "WorkflowPreview.h"

#include <QCryptographicHash>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QSaveFile>
#include <QScopeGuard>
#include <QSet>
#include <QTemporaryFile>
#include <algorithm>

#ifdef Q_OS_WIN
#include <qt_windows.h>
#else
#include <unistd.h>
#endif

namespace FireSystem::ProjectHandoff {
namespace {
const QString format = QStringLiteral("firesystem.project-handoff");

bool keys(const QJsonObject &obj, std::initializer_list<const char *> fields)
{
    if (obj.size() != int(fields.size())) return false;
    for (const auto *key : fields) if (!obj.contains(key)) return false;
    return true;
}

QJsonObject byId(const QJsonArray &rows, const QJsonValue &id)
{
    for (const auto &v : rows) {
        const auto row = v.toObject();
        if (row.value("id") == id) return row;
    }
    return {};
}

QJsonObject fingerprint(const QJsonObject &project, const QJsonObject &scenarios)
{
    auto result = scope(project);
    result["scenariosSha256"] = ScenarioBook::digest(scenarios);
    return result;
}

Bundle bad(const QString &reason) { return {{}, {}, {}, reason}; }
} // namespace

QJsonObject scope(const QJsonObject &project)
{
    return {{"projectSha256", ScenarioBook::digest(project)},
            {"graphSha256", ScenarioBook::digest(project["workflow"].toObject())}};
}

QString checkScenarios(const QJsonObject &project, const QJsonObject &book)
{
    const auto reason = ScenarioBook::validate(book, project["projectId"].toString());
    if (!reason.isEmpty()) return reason;
    auto graph = project["workflow"].toObject();
    if (graph["format"] != "firesystem.scan-graph") graph = WorkflowPreview::asGraph(graph);
    const auto inputs = graph["inputs"].toArray(), outputs = graph["outputs"].toArray(), actions = graph["actions"].toArray();
    const int period = graph["scanMs"].toInt();
    int index = 0;
    for (const auto &value : book["cases"].toArray()) {
        ++index;
        const auto c = value.toObject();
        const auto location = [index](const QString &detail) {
            return QStringLiteral("工况 %1 无法交接：%2").arg(index).arg(detail);
        };
        const int end = c["endMs"].toInt();
        if (!period || end % period || end / period > 10000)
            return location(QStringLiteral("结束时间未对齐扫描周期或超出范围"));
        int previous = -1;
        QSet<QString> observed;
        for (const auto &entry : c["samples"].toArray()) {
            const auto s = entry.toObject();
            const auto id = s["input"];
            const auto in = byId(inputs, id);
            const int at = s["timeMs"].toInt();
            if (at != previous) observed.clear();
            if (at < previous || at > end || at % period || observed.contains(id.toString()))
                return location(QStringLiteral("输入时刻无效或同一通道重复"));
            if (in.isEmpty() || in["physical"] != s["physical"])
                return location(QStringLiteral("输入 %1 的物理映射与当前流程不一致").arg(id.toString()));
            if (in["kind"] == "digital" && !s["value"].isNull() && s["value"].toInt() != 0 && s["value"].toInt() != 1)
                return location(QStringLiteral("数字输入只能使用 0、1 或离线"));
            observed.insert(id.toString());
            previous = at;
        }
        if (c["expectations"].toArray().isEmpty()) return location(QStringLiteral("尚未设置预期"));
        for (const auto &entry : c["expectations"].toArray()) {
            const auto e = entry.toObject();
            if (e["kind"] == "output") {
                if (byId(outputs, e["subject"]).isEmpty()) return location(QStringLiteral("逻辑输出 %1 不存在").arg(e["subject"].toString()));
            } else {
                const auto action = byId(actions, e["subject"]);
                const int from = e["fromMs"].toInt(), to = e["toMs"].toInt();
                if (from > to || to > end) return location(QStringLiteral("预期事件窗口无效"));
                if ((action["op"] != "alarm" && action["op"] != "log") || action["code"] != e["code"])
                    return location(QStringLiteral("动作 %1 或事件代码已失效").arg(e["subject"].toString()));
            }
        }
    }
    return {};
}

QJsonObject encode(const QJsonObject &project, const QJsonObject &book)
{
    auto definitions = scope(project);
    definitions["projectId"] = project["projectId"];
    definitions["cases"] = book["cases"];
    return {{"format", format}, {"version", 1}, {"project", project}, {"scenarios", definitions},
            {"integrity", fingerprint(project, definitions)}};
}

Bundle decode(const QByteArray &bytes)
{
    if (bytes.isEmpty() || bytes.size() > maxBytes) return bad(QStringLiteral("交接包为空或超过 768 KiB"));
    QJsonParseError parse;
    const auto document = QJsonDocument::fromJson(bytes, &parse);
    const auto value = document.object();
    if (parse.error != QJsonParseError::NoError || !document.isObject())
        return bad(QStringLiteral("交接包损坏或不是完整 JSON"));
    if (value["format"] != format || value["version"].toInteger() != 1)
        return bad(QStringLiteral("不支持的工程交接包版本或类型"));
    if (!keys(value, {"format", "version", "project", "scenarios", "integrity"}))
        return bad(QStringLiteral("交接包字段不完整或包含其他类型的数据"));
    const auto project = value["project"].toObject(), definitions = value["scenarios"].toObject();
    const auto projectError = OfflineProject::error(project);
    if (!projectError.isEmpty()) return bad(projectError);
    if (!keys(definitions, {"projectId", "projectSha256", "graphSha256", "cases"}) || !definitions["cases"].isArray())
        return bad(QStringLiteral("工况定义不完整或包含历史记录"));
    const auto binding = scope(project);
    if (definitions["projectId"] != project["projectId"] || definitions["projectSha256"] != binding["projectSha256"]
        || definitions["graphSha256"] != binding["graphSha256"])
        return bad(QStringLiteral("工况与工程标识或流程版本不匹配"));
    if (!value["integrity"].isObject() || value["integrity"].toObject() != fingerprint(project, definitions))
        return bad(QStringLiteral("交接包摘要不匹配，文件可能已被改写"));
    auto book = ScenarioBook::blank(project["projectId"].toString());
    book["cases"] = definitions["cases"];
    book["scope"] = binding;
    const auto bookError = checkScenarios(project, book);
    if (!bookError.isEmpty()) return bad(bookError);
    return {project, book, QCryptographicHash::hash(bytes, QCryptographicHash::Sha256), {}};
}

Bundle read(const QString &path)
{
    QFile in(path);
    if (!QFileInfo(path).isFile() || !in.open(QIODevice::ReadOnly)) return bad(QStringLiteral("无法打开本地交接包"));
    if (in.size() > maxBytes) return bad(QStringLiteral("交接包超过 768 KiB"));
    const auto bytes = in.read(maxBytes + 1);
    if (in.error() != QFile::NoError) return bad(QStringLiteral("无法完整读取本地交接包"));
    return decode(bytes);
}

QString write(const QString &path, const QJsonObject &document)
{
    const auto bytes = QJsonDocument(document).toJson(QJsonDocument::Compact);
    const auto checked = decode(bytes);
    if (!checked.error.isEmpty()) return checked.error;
    QSaveFile file(path);
    file.setDirectWriteFallback(false);
    if (!file.open(QIODevice::WriteOnly) || file.write(bytes) != bytes.size() || !file.commit())
        return QStringLiteral("交接包保存失败，原文件未被覆盖");
    return {};
}
QJsonObject copyDocument(const Bundle &source, const QString &id, const QString &name, QString *error)
{
    error->clear();
    if (!source.error.isEmpty() || source.project.isEmpty() || source.fileSha256.size() != 32) {
        *error = QStringLiteral("请先检查完整的源交接包");
        return {};
    }
    if (source.project["projectId"] == id) {
        *error = QStringLiteral("新工程标识不能与源工程相同");
        return {};
    }
    if (std::any_of(name.cbegin(), name.cend(), [](QChar c) {
        return c.category() == QChar::Other_Control;
    })) {
        *error = QStringLiteral("工程名称不能包含换行或控制字符");
        return {};
    }
    auto project = source.project;
    project["projectId"] = id;
    project["name"] = name.trimmed();
    if (const auto reason = OfflineProject::error(project); !reason.isEmpty()) {
        *error = reason;
        return {};
    }
    // The cases have local case IDs, references to the unchanged workflow,
    // and operator-defined expectations. Only their enclosing owner changes.
    auto book = ScenarioBook::blank(id);
    book["cases"] = source.book["cases"];
    const auto document = encode(project, book);
    const auto check = decode(QJsonDocument(document).toJson(QJsonDocument::Compact));
    if (!check.error.isEmpty()) {
        *error = check.error;
        return {};
    }
    return document;
}

QString newDestination(const QString &path, QString *error)
{
    error->clear();
    if (path.isEmpty() || path.contains(QChar::Null) || !QDir::isAbsolutePath(path) ||
        QDir::cleanPath(path) != path || path.startsWith("//")) {
        *error = QStringLiteral("请选择普通本地目录中的新 .fshandoff 文件");
        return {};
    }
    const QFileInfo selected(path);
    const auto fileName = selected.fileName();
    if (fileName.size() <= 10 || !fileName.endsWith(".fshandoff", Qt::CaseInsensitive) ||
        fileName.contains(':') || fileName.contains(QChar::Null)) {
        *error = QStringLiteral("另存路径必须是新的 .fshandoff 文件名");
        return {};
    }
    const QFileInfo folder(selected.absolutePath());
    const auto canonical = folder.canonicalFilePath();
    if (!folder.isNativePath() || !folder.isDir() || folder.isSymLink() || folder.isJunction() || canonical.isEmpty()) {
        *error = QStringLiteral("目标目录不存在或是链接，请选择普通目录");
        return {};
    }
    const auto target = QDir(canonical).filePath(fileName);
    const QFileInfo targetInfo(target);
    if (targetInfo.exists() || targetInfo.isSymLink() || targetInfo.isJunction()) {
        *error = QStringLiteral("目标已存在，不能覆盖，请换一个新文件名");
        return {};
    }
    return target;
}

QString writeNew(const QString &canonicalPath, const QJsonObject &document,
                 const std::function<QString()> &beforePublish)
{
    QString reason;
    const auto path = newDestination(canonicalPath, &reason);
    if (path.isEmpty()) return reason;
    if (path != canonicalPath) return QStringLiteral("目标目录已变化，请重新选择");
    const auto bytes = QJsonDocument(document).toJson(QJsonDocument::Compact);
    const auto checked = decode(bytes);
    if (!checked.error.isEmpty()) return checked.error;

    QString stagingPath;
    const auto cleanupStage = qScopeGuard([&stagingPath] {
        if (!stagingPath.isEmpty()) QFile::remove(stagingPath);
    });
    {
        QTemporaryFile staged(QFileInfo(path).absolutePath() + "/.firesystem-copy-XXXXXX");
        if (!staged.open() || staged.write(bytes) != bytes.size() || !staged.flush())
            return QStringLiteral("不能写入目标目录，未创建交接包");
        const auto materialized = staged.fileName();
        if (materialized.isEmpty()) return QStringLiteral("目标文件系统不能安全创建交接包");
#ifndef Q_OS_WIN
        if (::fsync(staged.handle()) != 0) return QStringLiteral("不能安全写入新交接包；未覆盖任何文件");
#endif
        stagingPath = materialized;
        // QTemporaryFile::close() keeps its native handle; only ending the
        // writer's lifetime releases it before a Windows no-replace rename.
        staged.setAutoRemove(false);
    }
    if (beforePublish) {
        const auto denied = beforePublish();
        if (!denied.isEmpty()) return denied;
    }
    const auto finalPath = newDestination(path, &reason);
    if (finalPath.isEmpty()) return reason;
    if (finalPath != path) return QStringLiteral("目标目录已变化，请重新选择");

    // Publish fully written bytes in one no-clobber filesystem operation.
    // Do not use QFile::rename's copy fallback or QSaveFile's replacement.
#ifdef Q_OS_WIN
    const auto src = QDir::toNativeSeparators(stagingPath), dst = QDir::toNativeSeparators(path);
    const bool committed = MoveFileExW(reinterpret_cast<LPCWSTR>(src.utf16()),
                                       reinterpret_cast<LPCWSTR>(dst.utf16()), MOVEFILE_WRITE_THROUGH) != 0;
    if (committed) stagingPath.clear(); // Native move already removed the staging name.
    const auto moveError = committed ? ERROR_SUCCESS : GetLastError();
#else
    const bool committed = ::link(QFile::encodeName(stagingPath).constData(), QFile::encodeName(path).constData()) == 0;
#endif
    if (committed) return {};
    const QFileInfo collision(path);
    if (collision.exists() || collision.isSymLink())
        return QStringLiteral("目标已存在，不能覆盖，请换一个新文件名");
#ifdef Q_OS_WIN
    return QStringLiteral("不能安全写入新交接包；未覆盖任何文件（Windows 错误 %1）").arg(moveError);
#else
    return QStringLiteral("不能安全写入新交接包；未覆盖任何文件");
#endif
}
} // namespace FireSystem::ProjectHandoff
