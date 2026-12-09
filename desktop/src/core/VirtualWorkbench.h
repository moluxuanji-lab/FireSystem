#pragma once
#include "VciCanPort.h"
#include <QByteArray>
#include <QJsonObject>
#include <QElapsedTimer>
#include <QProcess>
#include <QTemporaryFile>
#include <QVariantMap>
#include <QVariantList>
namespace FireSystem {
/* Each instance owns its own offline process. Its path is from the installed
 * application directory, never from project data or an editable command. */
class VirtualWorkbench {
public:
    VirtualWorkbench();
    ~VirtualWorkbench();
    QVariantMap perform(const QString &verb,const QVariantMap &args,const QJsonObject &project);
    QVariantMap snapshot() const;
    QJsonObject journal() const;
    void close();
    void setFactoryProject(const QJsonObject &p){factoryProject=p;}
    void setOfflineStore(const QString &directory){storeDirectory=directory;}
private:
    void disconnectTransport();
    QString storeDirectory,installState="none",lastAttemptId,lastAttemptDigest;
    QJsonObject pendingProject,factoryProject;
    QTemporaryFile factoryStage;
    void clearObserved();
    QVariantMap readActiveRecord();
    bool readbackMatches(const QVariantMap&,const QJsonObject&,bool apply);
    QVariantMap reconcile(const QJsonObject& project);
    QVariantMap exchange(const QByteArray &cmd);
    QVariantMap observe(const QString &kind,const QVariantMap &result);
    std::unique_ptr<Maintenance::VciCanPort> can;
    QProcess child;
    QVariantList audit;
    QElapsedTimer wall;
    QJsonObject appliedGraph;
    QVariantMap imageStatus,identity,lastLinks;
    QString targetProject,targetName,targetDigest,firmwareDigest;
    QByteArray firmware;
    quint64 seq=0,drops=0;
};
}
