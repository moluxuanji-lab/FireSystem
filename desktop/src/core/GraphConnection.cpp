#include "GraphConnection.h"

#include "GraphPreview.h"

#include <QJsonArray>
#include <QStringList>

namespace FireSystem::GraphConnection {
namespace {
QJsonObject rejected(const QString &error, const QString &location = {})
{
    return {{"ok", false}, {"error", error}, {"location", location}};
}

int rowIndex(const QJsonArray &rows, const QString &id)
{
    if (id.isEmpty()) return -1;
    for (int i = 0; i < rows.size(); ++i)
        if (rows[i].toObject()["id"].toString() == id) return i;
    return -1;
}
} // namespace

QJsonObject inspect(const QJsonObject &graph, const QString &group, const QString &id)
{
    if (group != "nodes" && group != "actions") return rejected("unknown-target");
    const auto invalid = GraphPreview::error(graph);
    if (!invalid.isEmpty()) return rejected("invalid-graph", invalid);
    const auto rows = graph[group].toArray();
    const auto targetIndex = rowIndex(rows, id);
    if (targetIndex < 0) return rejected("unknown-target");
    const auto target = rows[targetIndex].toObject();
    const auto op = target["op"].toString();
    QStringList fields;
    if (group == "actions") fields = {"when"};
    else if (op == "and" || op == "or") fields = {"a", "b"};
    else if (op == "not" || op == "held") fields = {"a"};
    const auto conditions = graph["nodes"].toArray();
    // The existing compiler accepts only forward evaluation. For a condition,
    // all sources must precede the target. Actions read after all conditions.
    const int limit = group == "nodes" ? targetIndex : conditions.size();
    QJsonArray ports;
    for (const auto &field : fields) {
        const auto old = target[field].toString();
        QJsonArray sources;
        for (int i = 0; i < limit; ++i) {
            const auto src = conditions[i].toObject();
            if (src["id"].toString() != old)
                sources.append(QJsonObject{{"id", src["id"]}, {"op", src["op"]}});
        }
        ports.append(QJsonObject{{"field", field}, {"oldSource", old}, {"sources", sources}});
    }
    return {{"ok", true}, {"group", group}, {"targetId", id}, {"ports", ports}};
}

QJsonObject replace(const QJsonObject &graph, const QString &group, const QString &id,
                    const QString &field, const QString &expectedSource, const QString &source)
{
    const auto info = inspect(graph, group, id);
    if (!info["ok"].toBool()) return info;
    QJsonObject port;
    for (const auto &item : info["ports"].toArray()) {
        const auto candidate = item.toObject();
        if (candidate["field"].toString() == field) { port = candidate; break; }
    }
    if (port.isEmpty()) return rejected("unsupported-port");
    const auto old = port["oldSource"].toString();
    if (expectedSource != old) return rejected("stale-source");
    if (source == old) return rejected("no-change");
    const auto allowed = port["sources"].toArray();
    if (rowIndex(allowed, source) < 0) return rejected("unavailable-source");

    auto updated = graph;
    auto rows = updated[group].toArray();
    const auto index = rowIndex(rows, id);
    auto row = rows[index].toObject();
    row[field] = source;
    rows[index] = row;
    updated[group] = rows;
    const auto invalid = GraphPreview::error(updated);
    if (!invalid.isEmpty()) return rejected("invalid-replacement", invalid);
    return {{"ok", true}, {"group", group}, {"targetId", id}, {"field", field},
            {"oldSource", old}, {"newSource", source}, {"graph", updated}};
}
} // namespace FireSystem::GraphConnection
