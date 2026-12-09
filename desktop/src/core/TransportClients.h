#pragma once
#include "MaintenanceAdapters.h"
#include <QIODevice>
#include <QHostAddress>
namespace FireSystem::Maintenance {
// Trusted local installation path is supplied by the operator/packager, never
// taken from a project file. The normal simulator registers no native runner.
ProbeRun commanderClient(const QString &absoluteExecutable, int timeoutMs=30000,const QByteArray &offlineFault={});

// A bounded, read-only Telnet transaction. No shell, subnet scan, implicit
// rediscovery, retry, write verb, or credential handling. A socketpair, local
// stream or TCP device can use the identical NVT protocol adapter.
QVariantMap queryTerminal(QIODevice &stream,const QString &command,int timeoutMs);
QVariantMap queryTcpTerminal(const QHostAddress &numericHost,quint16 port,const QString &command,int timeoutMs,bool zephyrIdentity=false);
}
