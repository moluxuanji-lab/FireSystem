#pragma once
#include "core/VciCanPort.h"
namespace FireSystem::Maintenance {
// Explicitly provisioned Windows SDK and descriptor, never automatically selected.
VciOps bindClassicUsbCanII(const QString &absoluteSdkPath,unsigned approvedIndex);
}
