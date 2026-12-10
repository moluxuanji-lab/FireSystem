#pragma once

#include <QJsonObject>
#include <QString>

namespace FireSystem::ScenarioBook {
constexpr int maxCases = 16;
constexpr int maxSamples = 160;
constexpr int maxExpectations = 24;
constexpr int maxFileBytes = 512 * 1024;

QString digest(const QJsonObject &object);
QJsonObject blank(const QString &projectId);
QString validate(const QJsonObject &document, const QString &projectId);
QJsonObject evaluate(const QJsonObject &project, const QJsonObject &graph, const QJsonObject &scenario);
QJsonObject inspectScan(const QJsonObject &project, const QJsonObject &graph, const QJsonObject &scenario, int timeMs);
QJsonObject load(const QString &path, const QString &projectId);
QString save(const QString &path, const QJsonObject &document, const QString &projectId);
}
