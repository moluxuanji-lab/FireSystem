#pragma once
#include "VciCanPort.h"
#include <QVariantMap>
namespace FireSystem {
// Separate from simulated controller state. Profile files cannot supply host,
// executable, script, SDK location, physical channel, or production image hash.
class RegisteredTools{
public:
    RegisteredTools();
    QVariantMap state() const;
    QVariantMap select(const QString &id);
    QVariantMap run(const QString &verb,const QVariantMap &args);
    void reset();
private:
    QString route="virtual";std::unique_ptr<Maintenance::VciCanPort> can;
    QVariantMap last,identity;QVariantList history;
    QVariantMap finish(const QString&,QVariantMap);
};
}
