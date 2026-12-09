#include "core/VciCanPort.h"
#include <QtTest>
#include "../integrations/ZlgControlCan.h"
using namespace FireSystem::Maintenance;
class Binding:public QObject{
    Q_OBJECT
private slots:
    void apiAndCleanup(){
        VciCanPort missing(bindClassicUsbCanII("missing",7));QVERIFY(!missing.enumerate()["ok"].toBool());
        VciCanPort ch(bindClassicUsbCanII(qEnvironmentVariable("FIRESYSTEM_FAKE_VCI"),7));
        QCOMPARE(ch.enumerate()["devices"].toList().size(),1);QVERIFY(!ch.enable(0,0,500000)["ok"].toBool()); // init failure releases opened handle
        QVERIFY(ch.enable(0,0,250000)["ok"].toBool());QVERIFY(!ch.read()["ok"].toBool());
        const auto tx=ch.send({0x1a2b3c,true,250000,QByteArray::fromHex("0500")});QVERIFY(tx["driverQueued"].toBool());
        const auto rx=ch.read();QVERIFY(rx["ok"].toBool());QVERIFY(rx["extended"].toBool());
        QCOMPARE(rx["id"].toUInt(),0x1a2b3du);QCOMPARE(rx["payload"].toString(),"fa00");QVERIFY(!ch.read()["ok"].toBool());
        ch.close();QVERIFY(!ch.read()["ok"].toBool());QVERIFY(ch.enable(0,0,250000)["ok"].toBool());ch.close();
    }
};
QTEST_GUILESS_MAIN(Binding)
#include "tst_vci_binding.moc"
