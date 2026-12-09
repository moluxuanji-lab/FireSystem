#include "core/RegisteredTools.h"
#include "core/MaintenanceAdapters.h"
#include <QTest>
using namespace FireSystem;
class Routed:public QObject{
 Q_OBJECT
private slots:
 void wholeSectorsBoundThePlan(){
 using namespace Maintenance;QVERIFY(validF407Region(0x08020000,0xc0000));QVERIFY(!validF407Region(0x08021000,0x20000));QVERIFY(!validF407Region(0x08020000,8));QVERIFY(!validF407Region(0x08020000,0xffffffff));QVERIFY(!validF407Region(0x08010000,0x4000));
 int calls=0; auto stub=[&](const ProbePlan &p){++calls;QVERIFY(p.commanderScript.count("0x08020000")==3);};
 auto fake=[&](const ProbePlan &p){stub(p);return ProbeReceipt{true,0,p.requestedBytes};};
 QVERIFY(programRegion(QByteArray(64,'x'),0x08020000,0x20000,fake)["ok"].toBool());QVERIFY(!programRegion(QByteArray(0x20001,'x'),0x08020000,0x20000,fake)["ok"].toBool());QCOMPARE(calls,1);
 }
 void providedClients(){
 RegisteredTools r;QVERIFY(r.select("lab")["ok"].toBool());
 auto call=[&](QString v,QVariantMap a={}){return r.run(v,a);};
 auto id=call("terminal",{{"line","id"}});QVERIFY2(id["ok"].toBool(),qPrintable(id["error"].toString()));
 QVERIFY(id["lines"].toStringList().join(' ').contains("uidSource=synthetic"));QCOMPARE(id["provider"].toString(),"lab");
 QVERIFY(!call("terminal",{{"line","id"},{"host","192.0.2.123"}})["ok"].toBool());QVERIFY(!call("terminal",{{"line","arbitrary"}})["ok"].toBool());
 for(const auto *f:{"timeout","failure"})QVERIFY(!call("terminal",{{"line","status"},{"outcome",f}})["ok"].toBool());
 auto prog=call("program",{{"fixture",true}});QVERIFY(prog["ok"].toBool());QCOMPARE(prog["readbackSha256"].toString().size(),64);
 QVERIFY(!call("program",{{"fixture",true},{"outcome","failure"}})["ok"].toBool());
 QVERIFY(call("can-list")["ok"].toBool());QVERIFY(call("can-open",{{"bitrate",250000}})["ok"].toBool());
 QVERIFY(call("can",{{"id",0x123},{"bitrate",250000},{"payload","01aa"}})["ok"].toBool());
 auto rx=call("can-last");QVERIFY(rx["ok"].toBool());QCOMPARE(rx["id"].toUInt(),0x122u);QCOMPARE(rx["payload"].toString(),"feaa");
 QVERIFY(r.select("registered")["ok"].toBool());QVERIFY(!r.state()["canOpen"].toBool());
 // Default package is not provisioned for a physical target: do not issue any
 // command if that assumption doesn't hold in a third-party test installation.
 if(!r.state()["probeAvailable"].toBool())QCOMPARE(call("program")["error"].toString(),"probe-serial-image-and-commander-not-provisioned");
 if(!r.state()["zlgAvailable"].toBool())QCOMPARE(call("can-list")["error"].toString(),"zlg-classic-sdk-not-provisioned");
 if(!r.state()["terminalAvailable"].toBool())QCOMPARE(call("terminal",{{"line","id"}})["error"].toString(),"terminal-endpoint-not-provisioned");
 QVERIFY(!r.select("../../unregistered")["ok"].toBool());QVERIFY(!r.state()["history"].toList().isEmpty());r.reset();QVERIFY(r.state()["history"].toList().isEmpty());
 }
};
QTEST_GUILESS_MAIN(Routed)
#include "tst_registered_tools.moc"
