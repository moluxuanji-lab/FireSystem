#pragma once

#include "ProjectHandoff.h"

namespace FireSystem::HandoffReplay {

// Both arguments were decoded and verified under HandoffReview's read lease.
// The right scenario book is intentionally not consulted.
QJsonObject run(const ProjectHandoff::Bundle &baseline, const ProjectHandoff::Bundle &candidate,
                const QString &leftScenarioId);

} // namespace FireSystem::HandoffReplay
