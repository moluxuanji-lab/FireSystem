#pragma once

#include <QString>
#include <QVariantMap>

namespace FireSystem::SimulationJournal {

// Read only a bounded, versioned simulation artifact. This format is NOT a
// device protocol. Result keys: { ok, records } or { ok, error, row? }.
// The UI owns the loaded snapshot; there is no cross-session cache.
QVariantMap read(const QString &path);

} // namespace FireSystem::SimulationJournal
