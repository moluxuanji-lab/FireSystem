#include "SimulationJournal.h"

#include <QFile>
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>

namespace FireSystem::SimulationJournal {
namespace {
constexpr int maxBytes = 256 * 1024;
constexpr int maxRecords = 256;
QVariantMap fail(const QString &reason, int row = 0)
{
    return {{"ok", false}, {"error", reason}, {"row", row}};
}

bool validText(const QJsonValue &field, int limit)
{
    return field.isString() && !field.toString().trimmed().isEmpty()
        && field.toString().size() <= limit;
}
} // namespace

QVariantMap read(const QString &path)
{
    QFile file(path);
    if (!QFileInfo(path).isFile() || !file.open(QIODevice::ReadOnly)) {
        return fail(QStringLiteral("无法读取文件，请重新选择本地文件。"));
    }
    if (file.size() > maxBytes) return fail(QStringLiteral("日志文件超过 256 KiB"));
    const QByteArray bytes = file.read(maxBytes + 1);
    if (file.error() != QFileDevice::NoError)
        return fail(QStringLiteral("无法读取文件，请重新选择本地文件。"));
    if (bytes.size() > maxBytes) return fail(QStringLiteral("日志文件超过 256 KiB"));

    QJsonParseError error;
    const auto doc = QJsonDocument::fromJson(bytes, &error);
    if (error.error != QJsonParseError::NoError || !doc.isObject())
        return fail(QStringLiteral("文件不是有效的 JSON"));
    const auto obj = doc.object();
    if (obj["format"].toString() != QLatin1String("firesystem.simulation-journal")
        || obj["version"].toDouble(-1) != 1.0 || !obj["simulated"].toBool(false)
        || !obj["records"].isArray()) {
        return fail(QStringLiteral("不是受支持的离线模拟日志"));
    }
    const auto records = obj["records"].toArray();
    if (records.size() > maxRecords) return fail(QStringLiteral("最多支持 256 条记录"));

    QVariantList result;
    result.reserve(records.size());
    qint64 prev = 0;
    for (const auto &item : records) {
        const auto rec = item.toObject();
        const auto ms = rec["timeMs"].toInteger(-1);
        const auto level = rec["level"].toString();
        if (ms < prev || ms > 2147483647
            || (level != "info" && level != "warning" && level != "error")
            || !validText(rec["source"], 64) || !validText(rec["event"], 120)
            || !validText(rec["detail"], 1024)) {
            return fail(QStringLiteral("日志记录无效"), int(result.size()) + 1);
        }
        prev = ms;
        QVariantMap entry{{"timeMs", ms}, {"level", level}, {"source", rec["source"].toString()},
                                  {"event", rec["event"].toString()}, {"detail", rec["detail"].toString()}};
        // Optional scalar fields retain queryable metadata; never interpret it as code.
        if (rec.contains("fields")) {
            if (!rec["fields"].isObject() || rec["fields"].toObject().size() > 12)
                return fail(QStringLiteral("日志记录无效"), int(result.size()) + 1);
            const auto fields = rec["fields"].toObject();
            for (auto it = fields.begin(); it != fields.end(); ++it) {
                const auto v = it.value();
                if (it.key().trimmed().isEmpty() || it.key().size() > 48
                    || !(v.isBool() || v.isDouble() || (v.isString() && v.toString().size() <= 96)))
                    return fail(QStringLiteral("日志记录无效"), int(result.size()) + 1);
            }
            entry.insert("fields", fields.toVariantMap());
        }
        result.append(entry);
    }
    return {{"ok", true}, {"records", result},{"partial",obj["partial"].toBool()},{"omittedRecords",obj["omittedRecords"].toInt(0)}};
}
} // namespace FireSystem::SimulationJournal
