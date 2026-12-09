#include "core/MaintenanceAdapters.h"
#include <QtTest>
using namespace FireSystem::Maintenance;
class AdapterTests:public QObject{
    Q_OBJECT
private slots:
    void telnetFragments(){
        TelnetDecoder d;QVERIFY(d.feed(QByteArray::fromHex("ff")));QVERIFY(!d.complete());
        QVERIFY(d.feed(QByteArray::fromHex("fb01fffd03fffc04fffe05fff118")));QVERIFY(d.complete());
        QCOMPARE(d.replies(),QByteArray::fromHex("fffe01fffc03"));
        TelnetDecoder n;QVERIFY(n.feed(QByteArray::fromHex("fffa1f1234fff0ffff410d")));QVERIFY(!n.complete());
        QVERIFY(n.feed(QByteArray::fromHex("00420d0a")));QVERIFY(n.complete());
        QCOMPARE(n.text(),QByteArray::fromHex("ff410d420a"));QCOMPARE(readOnlyCommand("status"),QByteArray("status\r\n"));QVERIFY(readOnlyCommand("status;other").isEmpty());
        TelnetDecoder bad;QVERIFY(!bad.feed(QByteArray("hello\rBAD")));QVERIFY(!bad.complete());
        TelnetDecoder bound;QVERIFY(!bound.feed(QByteArray(65537,'a')));
    }
    void probeContract(){
        QByteArray image("sample");int n=0;
        auto run=[&](const ProbePlan &p){++n;QVERIFY(p.commanderArguments.contains("-ExitOnError"));};
        auto verify=[&](const ProbePlan &p){run(p);return p.commanderScript.contains("verifybin image.bin 0x08000000")&&p.commanderScript.contains("savebin readback.bin");};
        auto r=programFixture(image,[&](const ProbePlan &p){if(!verify(p))return ProbeReceipt{};return ProbeReceipt{true,0,p.requestedBytes};});
        QVERIFY(r["ok"].toBool());QCOMPARE(n,1);
        QVERIFY(!programFixture(image,[](const ProbePlan &){return ProbeReceipt{true,1,{}};})["ok"].toBool());
        QVERIFY(!programFixture(QByteArray(1024*1024+1,'x'),{})["ok"].toBool());
    }
};
QTEST_GUILESS_MAIN(AdapterTests)
#include "tst_maintenance_adapters.moc"
