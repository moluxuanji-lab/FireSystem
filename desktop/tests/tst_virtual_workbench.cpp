#include "core/VirtualWorkbench.h"
#include "core/OfflineProject.h"
#include <QTest>
#include <QTemporaryDir>
#include <QFile>
#include <QUrl>
#include <QJsonDocument>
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
        const auto links=call("links");QVERIFY(ok(links));
        QVERIFY(!ok(call("install",{{"outcome","timeout"}})));QCOMPARE(call("links"),links);
        QVERIFY(!ok(call("install",{{"outcome","failure"}})));QCOMPARE(call("links"),links);
        QVERIFY(ok(call("restart-sim")));QVERIFY(ok(call("status")));
        QVERIFY(ok(call("disconnect")));QVERIFY(!b.snapshot()["connected"].toBool());QVERIFY(b.snapshot()["identity"].toMap().isEmpty());
    }
    void tools(){
        VirtualWorkbench b;auto call=[&](QString op,QVariantMap a={}){return b.perform(op,a,p);};
        QVERIFY(ok(call("start")));QVERIFY(ok(call("install")));
        QVariantMap frame{{"id",291},{"bitrate",250000},{"payload","01 aa"}};
        auto r=call("can",frame);QVERIFY(ok(r));QVERIFY(r["accepted"].toBool());QCOMPARE(r["payload"].toString(),"01AA");
        frame["extended"]=true;QVERIFY(!call("can",frame)["accepted"].toBool());frame["extended"]=false;
        frame["payload"]="0F AA 34 78 90 12 34 56 78";QVERIFY(!ok(call("can",frame)));frame["payload"]="00";
        frame["outcome"]="timeout";QVERIFY(!ok(call("can",frame)));frame["outcome"]="failure";QVERIFY(!ok(call("can",frame)));
        QVERIFY(ok(call("terminal",{{"line","id"}})));QVERIFY(!ok(call("terminal",{{"line","id;untrusted"}})));
        QVERIFY(!ok(call("terminal",{{"line","id"},{"outcome","timeout"}})));QVERIFY(!ok(call("terminal",{{"line","id"},{"outcome","failure"}})));
        auto first=call("program",{{"fixture",true}});QVERIFY(ok(first));QVERIFY(first["readbackSha256"].toString().size()==64);
        QTemporaryDir dir;QFile f(dir.filePath("offline.bin"));QVERIFY(f.open(QIODevice::WriteOnly));f.write("an alternate mock image");f.close();
        auto url=QUrl::fromLocalFile(f.fileName());QVERIFY(!ok(call("program",{{"file",url},{"outcome","timeout"}})));
        QVERIFY(!ok(call("program",{{"file",url},{"outcome","failure"}})));
        QCOMPARE(b.snapshot()["firmwareSha256"],first["readbackSha256"]);QVERIFY(ok(call("program",{{"file",url}})));
        QVERIFY(b.snapshot()["firmwareSha256"]!=first["readbackSha256"]);
        QVERIFY(!ok(call("program",{{"file",QUrl("https://example.invalid/a.bin")}})));
        for(int i=0;i<135;i++)QVERIFY(ok(call("terminal",{{"line","help"}})));
        const auto snap=b.snapshot();QCOMPARE(snap["events"].toList().size(),128);QVERIFY(snap["omitted"].toInt()>0);
        QVERIFY(snap["events"].toList().first().toMap()["recordedUtc"].toString().endsWith("Z"));
    }
};
QTEST_GUILESS_MAIN(WorkbenchTest)
#include "tst_virtual_workbench.moc"
