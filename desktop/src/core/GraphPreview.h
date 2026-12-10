#pragma once
#include <QByteArray>
#include <QJsonArray>
#include <QJsonObject>
#include <QString>
namespace FireSystem::GraphPreview {
QByteArray compileImage(const QJsonObject &graph);
QString error(const QJsonObject &graph);
QJsonObject replay(const QJsonObject &graph, const QJsonArray &changes, int endMs);
// Offline observation of one actual scan; not a complete replay or a verdict.
QJsonObject inspectScan(const QJsonObject &graph, const QJsonArray &changes, int endMs, int timeMs);
} // namespace FireSystem::GraphPreview
