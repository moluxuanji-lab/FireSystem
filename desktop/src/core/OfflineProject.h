#pragma once

#include <QJsonObject>

namespace FireSystem::OfflineProject {
QJsonObject defaults();
QString error(const QJsonObject &project);
bool allowsCan(const QJsonObject &project, int id, bool extended);
} // namespace FireSystem::OfflineProject
