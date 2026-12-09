#pragma once
#include <QByteArray>
#include <QJsonObject>
#include <QProcess>
#include <QVariantMap>
#include <QVariantList>
namespace FireSystem {
/* Each instance owns its own offline process. Its path is from the installed
 * application directory, never from project data or an editable command. */
class VirtualWorkbench {
public:
    VirtualWorkbench()=default;
    ~VirtualWorkbench();
    QVariantMap perform(const QString &verb,const QVariantMap &args,const QJsonObject &project);
    QVariantMap snapshot() const;
    void close();
private:
    QVariantMap exchange(const QByteArray &cmd);
    QVariantMap observe(const QString &kind,const QVariantMap &result);
    QProcess child;
    QVariantList audit;
    QVariantMap imageStatus,identity,lastLinks;
    QString targetProject,firmwareDigest;
    QByteArray firmware;
    quint64 seq=0,drops=0;
};
}
