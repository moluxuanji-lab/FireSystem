#pragma once

#include <QJsonArray>
#include <QJsonObject>
#include <QString>

namespace FireSystem::WorkflowPreview {
// A local project draft and replay; neither format represents a device protocol.
QJsonObject asGraph(const QJsonObject &draft);
bool validDraft(const QJsonObject &draft);
QJsonObject replay(const QJsonObject &draft, const QJsonArray &samples);
} // namespace FireSystem::WorkflowPreview
