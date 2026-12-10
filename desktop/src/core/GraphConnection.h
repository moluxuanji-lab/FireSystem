#pragma once

#include <QJsonObject>
#include <QString>

namespace FireSystem::GraphConnection {

// Desktop-only requests. Stable group and ID designate a row; field designates
// one officially supported condition port. Nothing here applies or saves a graph.
QJsonObject inspect(const QJsonObject &graph, const QString &group, const QString &id);
QJsonObject replace(const QJsonObject &graph, const QString &group, const QString &id,
                    const QString &field, const QString &expectedSource, const QString &source);

} // namespace FireSystem::GraphConnection
