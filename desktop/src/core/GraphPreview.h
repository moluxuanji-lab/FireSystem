#pragma once
#include <QJsonArray>
#include <QJsonObject>
#include <QString>
namespace FireSystem::GraphPreview {
QString error(const QJsonObject &graph);
QJsonObject replay(const QJsonObject &graph, const QJsonArray &changes, int endMs);
} // namespace FireSystem::GraphPreview
