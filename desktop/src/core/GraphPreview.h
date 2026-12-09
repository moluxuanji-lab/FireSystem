#pragma once
#include <QByteArray>
#include <QJsonArray>
#include <QJsonObject>
#include <QString>
namespace FireSystem::GraphPreview {
QByteArray compileImage(const QJsonObject &graph);
QString error(const QJsonObject &graph);
QJsonObject replay(const QJsonObject &graph, const QJsonArray &changes, int endMs);
} // namespace FireSystem::GraphPreview
