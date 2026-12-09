#include "core/VirtualWorkbench.h"
#include "core/OfflineProject.h"
#include "core/ProjectImage.h"
#include <QCryptographicHash>
#include <QTest>
#include <QTemporaryDir>
#include <QFile>
#include <QUrl>
#include <QJsonDocument>
#include <QJsonArray>
using namespace FireSystem;
class WorkbenchTest : public QObject{
    Q_OBJECT
    QJsonObject p=OfflineProject::defaults();
    static bool ok(const QVariantMap &m){return m.value("ok").toBool();}
private slots:
    void session(){
        VirtualWorkbench b;auto call=[&](QString op,QVariantMap a={}){return b.perform(op,a,p);};
        QVERIFY(!ok(call("status")));QVERIFY(ok(call("start")));QVERIFY(!ok(call("start")));
        auto identity=b.snapshot()["identity"].toMap();QCOMPARE(identity["uid"].toString(),"unavailable");QVERIFY(!identity["physical"].toBool());
        QVERIFY(!ok(call("status")));QVERIFY(ok(call("install")));QCOMPARE(b.snapshot()["targetProject"].toString(),"demo-a");
        auto status=call("status");QVERIFY(ok(status));QVERIFY(!status["rows"].toList().isEmpty());QVERIFY(!status["rows"].toList().first().toMap()["known"].toBool());
        const auto run=call("run",{{"scans",1001}});QVERIFY(ok(run));QVERIFY(run["lines"].toStringList().contains("RUN scans=1001 time=1000"));
        const auto links=call("links");QVERIFY(ok(links));
        QVERIFY(!ok(call("install",{{"outcome","timeout"}})));QCOMPARE(call("links"),links);
        QVERIFY(!ok(call("install",{{"outcome","failure"}})));QCOMPARE(call("links"),links);
        QVERIFY(ok(call("restart-sim")));QVERIFY(ok(call("status")));
        QVERIFY(ok(call("disconnect")));QVERIFY(!b.snapshot()["connected"].toBool());QVERIFY(b.snapshot()["identity"].toMap().isEmpty());
    }
    void simulatedNonvolatileAcrossProcesses(){
        QTemporaryDir dir;QVERIFY(dir.isValid());
        QString hash;
        { VirtualWorkbench b;b.setOfflineStore(dir.path());QVERIFY(ok(b.perform("start",{},p)));QVERIFY(ok(b.perform("install",{},p)));
          hash=b.snapshot()["targetDigest"].toString();QVERIFY(ok(b.perform("disconnect",{},p)));
          const auto records=b.journal()["records"].toArray();QVERIFY(records.size()>=3); }
        { VirtualWorkbench b;b.setOfflineStore(dir.path());const auto r=b.perform("start",{},p);QVERIFY(ok(r));QVERIFY(r["restored"].toBool());
          QCOMPARE(b.snapshot()["targetDigest"].toString(),hash);QVERIFY(ok(b.perform("status",{},p))); }
        QFile file(dir.filePath("virtual-controller.fsc"));QVERIFY(file.open(QIODevice::WriteOnly|QIODevice::Truncate));file.write("truncated");file.close();
        { VirtualWorkbench b;b.setOfflineStore(dir.path());const auto r=b.perform("start",{},p);QVERIFY(!ok(r));QVERIFY(b.snapshot()["targetDigest"].toString().isEmpty()); }
    }
    void ackWithoutReadbackIsNotSuccess(){
        VirtualWorkbench b;auto call=[&](QString op,QVariantMap a={}){return b.perform(op,a,p);};
        QVERIFY(ok(call("start")));const auto accepted=call("install");QVERIFY(accepted["verified"].toBool());QCOMPARE(accepted["deviceReadbackSha256"].toString(),accepted["attemptedDigest"].toString());QVERIFY(accepted["readbackSize"].toInt()>32);
        const auto lost=call("install",{{"outcome","lost-readback"}});
        QVERIFY(!ok(lost));QVERIFY(lost["accepted"].toBool());QVERIFY(!lost["verified"].toBool());
        const auto failed=b.journal()["records"].toArray().last().toObject()["fields"].toObject();
        QCOMPARE(failed["attemptedProject"].toString(),QString("demo-a"));QCOMPARE(failed["attemptedDigest"].toString().size(),64);
        QVERIFY(failed["accepted"].toBool());QVERIFY(!failed["verified"].toBool());QVERIFY(failed["target"].toString().isEmpty());
        const auto snap=b.snapshot();QVERIFY(!snap["connected"].toBool());QVERIFY(snap["targetDigest"].toString().isEmpty());
        QVERIFY(snap["inputMap"].toList().isEmpty());QVERIFY(ok(call("start")));QVERIFY(ok(call("install")));
    }
    void firstAckDroppedAfterDiskCommit(){
        QTemporaryDir dir;VirtualWorkbench b;b.setOfflineStore(dir.path());
        auto call=[&](QString op,QVariantMap args={}){return b.perform(op,args,p);};
        QVERIFY(ok(call("start")));const auto lost=call("install",{{"outcome","lost-ack"}});
        QVERIFY(!ok(lost));QVERIFY(lost["accepted"].isNull());QVERIFY(!lost["verified"].toBool());QCOMPARE(lost["outcome"].toString(),QString("unknown"));
        QVERIFY(b.snapshot()["pendingReadback"].toBool());QVERIFY(b.snapshot()["targetProject"].toString().isEmpty());
        const auto audit=b.journal()["records"].toArray().last().toObject()["fields"].toObject();QVERIFY(!audit.contains("accepted"));QCOMPARE(audit["attemptedProject"].toString(),QString("demo-a"));
        const auto re=call("start");QVERIFY(re["reconciled"].toBool());QVERIFY(!b.snapshot()["pendingReadback"].toBool());
        QCOMPARE(b.snapshot()["targetProject"].toString(),QString("demo-a"));QCOMPARE(b.snapshot()["installState"].toString(),QString("verified"));
        QCOMPARE(b.snapshot()["targetDigest"].toString(),lost["attemptedDigest"].toString());
    }
    void explicitFactoryRestore(){
        QTemporaryDir dir;QVERIFY(dir.isValid());
        auto defaults=p;defaults["projectId"]="factory-fixture";defaults["name"]="Immutable fixture";
        auto serial=defaults["rs485"].toObject();serial["baud"]=115200;defaults["rs485"]=serial;
        const auto wire=compileSimulationProject(defaults),old=compileSimulationProject(p);
        QVERIFY(!wire.isEmpty()&&wire!=old);
        const auto hash=QString::fromLatin1(QCryptographicHash::hash(wire,QCryptographicHash::Sha256).toHex());
        {
            VirtualWorkbench b;b.setOfflineStore(dir.path());b.setFactoryProject(defaults);
            auto op=[&](QString n,QVariantMap arg={}){return b.perform(n,arg,p);};
            QVERIFY(ok(op("start")));QVERIFY(ok(op("install")));QVERIFY(!ok(op("restore-defaults")));
            const auto prev=b.snapshot()["targetDigest"];QVERIFY(prev.toString()!=hash);
            QVERIFY(!ok(op("restore-defaults",{{"confirmed",true},{"outcome","failure"}})));QCOMPARE(b.snapshot()["targetDigest"],prev);
            auto lost=op("restore-defaults",{{"confirmed",true},{"outcome","lost-readback"}});
            QVERIFY(!ok(lost));QVERIFY(lost["accepted"].toBool());QVERIFY(!lost["verified"].toBool());
            QVERIFY(op("start")["reconciled"].toBool());QCOMPARE(b.snapshot()["targetDigest"].toString(),hash);
            QVERIFY(ok(op("install")));
            const auto r=op("restore-defaults",{{"confirmed",true}});
            QVERIFY(ok(r));QVERIFY(r["verified"].toBool());QCOMPARE(r["generation"].toString(),"4");QCOMPARE(r["deviceReadbackSha256"].toString(),hash);
        }
        {
            VirtualWorkbench b;b.setOfflineStore(dir.path());b.setFactoryProject(defaults);
            QVERIFY(ok(b.perform("start",{},p)));
            QCOMPARE(b.snapshot()["targetDigest"].toString(),hash);
            QVERIFY(b.perform("links",{},p)["lines"].toStringList().first().contains("generation=4"));
        }
    }
    void tools(){
        VirtualWorkbench b;auto call=[&](QString op,QVariantMap a={}){return b.perform(op,a,p);};
        QVERIFY(ok(call("start")));QVERIFY(ok(call("install")));
        QVariantMap frame{{"id",291},{"bitrate",250000},{"payload","01 aa"}};
        QVERIFY(!ok(call("can",frame)));QCOMPARE(call("can-list")["devices"].toList().size(),1);
        QVERIFY(!ok(call("can-open",{{"channel",2},{"bitrate",250000}})));
        QVERIFY(ok(call("can-open",{{"bitrate",250000}})));
        QVERIFY(!ok(call("can-open",{{"bitrate",250000}})));
        auto r=call("can",frame);QVERIFY(ok(r));QVERIFY(r["accepted"].toBool());QCOMPARE(r["payload"].toString(),"01AA");
        const auto last=call("can-last");QVERIFY(ok(last));QVERIFY(last["lines"].toStringList().join(" ").contains("length=2 payload=01AA"));
        frame["extended"]=true;QVERIFY(!call("can",frame)["accepted"].toBool());frame["extended"]=false;QCOMPARE(call("can-last"),last);
        frame["payload"]="0F AA 34 78 90 12 34 56 78";QVERIFY(!ok(call("can",frame)));frame["payload"]="00";
        frame["outcome"]="timeout";QVERIFY(!ok(call("can",frame)));frame["outcome"]="failure";QVERIFY(!ok(call("can",frame)));
        QVERIFY(ok(call("can-close")));QVERIFY(!ok(call("can-last")));QVERIFY(ok(call("can-open",{{"bitrate",250000}})));
        QVERIFY(ok(call("terminal",{{"line","id"}})));QVERIFY(!ok(call("terminal",{{"line","id;untrusted"}})));
        QVERIFY(!ok(call("terminal",{{"line","id"},{"outcome","timeout"}})));QVERIFY(!ok(call("terminal",{{"line","id"},{"outcome","failure"}})));
        auto first=call("program",{{"fixture",true}});QVERIFY(ok(first));QVERIFY(first["readbackSha256"].toString().size()==64);
        QTemporaryDir dir;QFile f(dir.filePath("offline.bin"));QVERIFY(f.open(QIODevice::WriteOnly));f.write("an alternate mock image");f.close();
        auto url=QUrl::fromLocalFile(f.fileName());QVERIFY(!ok(call("program",{{"file",url},{"outcome","timeout"}})));
        QVERIFY(!ok(call("program",{{"file",url},{"outcome","failure"}})));
        QCOMPARE(b.snapshot()["firmwareSha256"],first["readbackSha256"]);QVERIFY(ok(call("program",{{"file",url}})));
        QVERIFY(b.snapshot()["firmwareSha256"]!=first["readbackSha256"]);
        QVERIFY(!ok(call("program",{{"file",QUrl("https://example.invalid/a.bin")}})));
        const auto saved=b.snapshot()["firmwareSha256"];for(const auto &m:{"missing","cancel"}){
            QVERIFY(!ok(call("program",{{"fixture",true},{"outcome",m}})));QCOMPARE(b.snapshot()["firmwareSha256"],saved);}
        QVERIFY(!ok(call("can",{{"outcome","missing"}})));QVERIFY(!ok(call("terminal",{{"line","id"},{"outcome","cancel"}})));
        for(int i=0;i<135;i++)QVERIFY(ok(call("terminal",{{"line","help"}})));
        const auto snap=b.snapshot();QCOMPARE(snap["events"].toList().size(),128);QVERIFY(snap["omitted"].toInt()>0);
        QVERIFY(snap["events"].toList().first().toMap()["recordedUtc"].toString().endsWith("Z"));
        QVERIFY(!ok(call("terminal",{{"line","id"},{"outcome","unplug"}})));QVERIFY(!b.snapshot()["connected"].toBool());
        QVERIFY(ok(call("start")));QVERIFY(b.snapshot()["targetProject"].toString().isEmpty());QVERIFY(!ok(call("status")));
    }
};
QTEST_GUILESS_MAIN(WorkbenchTest)
#include "tst_virtual_workbench.moc"
