// Isolated single-session test peer. Dynamic localhost port, no listeners on LAN,
// no device access, no arbitrary shell and explicit synthetic UID provenance.
#include <QTcpServer>
#include <QTcpSocket>
#include <QCoreApplication>
#include <QThread>
#include <cstdio>
int main(int n,char **v){QCoreApplication app(n,v);QTcpServer s;
 if(!s.listen(QHostAddress::LocalHost,0))return 2;
 printf("LOCAL %u\n",s.serverPort());fflush(stdout);
 if(!s.waitForNewConnection(3000))return 3;
 auto *peer=s.nextPendingConnection();if(!peer||!peer->peerAddress().isLoopback())return 4;
 if(!peer->bytesAvailable()&&!peer->waitForReadyRead(1500))return 5;
 const auto cmd=peer->readLine(96).trimmed();const QString fault=app.arguments().value(1);
 if(fault=="timeout"){QThread::msleep(750);return 0;}
 QByteArray reply;
 if(fault=="failure")reply="ERR injected-provider-failure";
 else if(cmd=="fs_identity")reply="ID backend=loopback-fixture uid=00112233aabbccdd uidSource=synthetic-for-practice";
 else if(cmd=="caps")reply="CAPS source=loopback-fixture readonly=1";
 else if(cmd=="status"||cmd=="links"||cmd=="events"||cmd=="help")reply="READONLY "+cmd+" source=loopback-fixture";
 else reply="ERR unsupported-read-only-command";
 peer->write(QByteArray::fromHex("fffb01")+reply+"\r\n"+(reply.startsWith("ERR ")?"":"OK\r\n"));peer->waitForBytesWritten(700);
 peer->disconnectFromHost();return 0;
}
