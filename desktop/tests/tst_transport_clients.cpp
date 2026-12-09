#include "core/TransportClients.h"
#include <QtTest>
#include <cstring>
using namespace FireSystem::Maintenance;
class Peer final: public QIODevice{
public:
    QList<QByteArray> chunks;QByteArray writes;
    explicit Peer(QList<QByteArray> c):chunks(c){open(ReadWrite|Unbuffered);}
    bool isSequential()const override{return true;}
    qint64 bytesAvailable()const override{return chunks.isEmpty()?0:chunks.first().size();}
    bool waitForReadyRead(int) override{return !chunks.isEmpty();}
protected:
    qint64 readData(char* b,qint64 n)override{if(chunks.isEmpty())return -1;auto &s=chunks.first();int len=qMin(n,qint64(s.size()));memcpy(b,s.constData(),len);s.remove(0,len);if(s.isEmpty())chunks.removeFirst();return len;}
    qint64 writeData(const char*b,qint64 n)override{writes.append(b,n);return n;}
};
class Clients:public QObject{
    Q_OBJECT
private slots:
    void nvtAdapter(){
        Peer peer({QByteArray::fromHex("fffb01")+"STATUS foo\r","\nOK\r","\n"});
        auto r=queryTerminal(peer,"status",250);QVERIFY(r["ok"].toBool());
        QCOMPARE(peer.writes,QByteArray("status\r\n")+QByteArray::fromHex("fffe01"));
        Peer closed({});QVERIFY(!queryTerminal(closed,"status",25)["ok"].toBool());
        Peer invalid({});QVERIFY(!queryTerminal(invalid,"unknown",25)["ok"].toBool());QVERIFY(invalid.writes.isEmpty());
        Peer error({"ERR unavailable\r\n"});QVERIFY(!queryTerminal(error,"status",25)["ok"].toBool());
        QVERIFY(!queryTcpTerminal(QHostAddress{},23,"status",30)["ok"].toBool()); // rejects before any socket
    }
    void commanderProcessBoundary(){
        const QString exe=qEnvironmentVariable("FIRESYSTEM_FAKE_COMMANDER");
        QVERIFY(!exe.isEmpty());const QByteArray bytes("synthetic image");
        auto r=programFixture(bytes,commanderClient(exe,2000));QVERIFY2(r["ok"].toBool(),qPrintable(r["error"].toString()));
        auto fail=[&](const char* mode,int t){qputenv("FIRESYSTEM_TEST_PROBE_FAULT",mode);auto value=programFixture(bytes,commanderClient(exe,t));qunsetenv("FIRESYSTEM_TEST_PROBE_FAULT");return value;};
        QCOMPARE(fail("corrupt",1000)["error"].toString(),"mock-verify-failed");QVERIFY(!fail("exit",1000)["ok"].toBool());QVERIFY(!fail("timeout",60)["ok"].toBool());
        QVERIFY(!programFixture(bytes,commanderClient("relative.exe"))["ok"].toBool());
    }
};
QTEST_GUILESS_MAIN(Clients)
#include "tst_transport_clients.moc"
