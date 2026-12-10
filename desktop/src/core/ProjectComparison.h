#pragma once

#include "ProjectHandoff.h"

#include <QVariantList>

namespace FireSystem::ProjectComparison {
// Both operands have passed the existing handoff reader. This compares saved
// definitions, not runtime behavior, device compatibility, or package trust.
QVariantList groups(const ProjectHandoff::Bundle &left, const ProjectHandoff::Bundle &right);
}
