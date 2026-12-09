#include "TransportClients.h"
#include <QElapsedTimer>
#include <QFile>
#include <QFileInfo>
#include <QProcess>
#include <QProcessEnvironment>
#include <QTcpSocket>
#include <QTemporaryDir>
namespace FireSystem::Maintenance {
namespace {
bool writeFile(const QString &p,const QByteArray &bytes){
    QFile f(p);return f.open(QIODevice::WriteOnly|QIODevice::NewOnly)&&f.write(bytes)==bytes.size()&&f.flush();
}
QVariantMap failure(const char *e){return {{"ok",false},{"error",QString::fromLatin1(e)}};}
}
ProbeRun commanderClient(const QString &exe,int timeoutMs,const QByteArray &offlineFault){
    return [exe,timeoutMs,offlineFault](const ProbePlan &plan)->ProbeReceipt{
        ProbeReceipt receipt;QFileInfo bin(exe);
        if(!bin.isAbsolute()||!bin.isFile()||!bin.isExecutable()||timeoutMs<1||timeoutMs>60000){
            receipt.finished=true;return receipt;
        }
        QTemporaryDir stage;if(!stage.isValid()||!writeFile(stage.filePath("image.bin"),plan.requestedBytes)||
           !writeFile(stage.filePath("session.jlink"),plan.commanderScript)){receipt.finished=true;return receipt;}
        QProcess proc;
        if(!offlineFault.isEmpty()){auto env=QProcessEnvironment::systemEnvironment();env.insert("FIRESYSTEM_TEST_PROBE_FAULT",QString::fromLatin1(offlineFault));proc.setProcessEnvironment(env);}
        proc.setWorkingDirectory(stage.path());proc.setProgram(bin.canonicalFilePath());
        proc.setArguments(plan.commanderArguments);proc.setStandardInputFile(QProcess::nullDevice());
        proc.setStandardOutputFile(QProcess::nullDevice());proc.setStandardErrorFile(QProcess::nullDevice());
        QElapsedTimer elapsed;elapsed.start();proc.start();
        if(!proc.waitForStarted(timeoutMs)){receipt.finished=proc.error()!=QProcess::Timedout;return receipt;}
        if(!proc.waitForFinished(qMax(0,timeoutMs-int(elapsed.elapsed())))){proc.kill();proc.waitForFinished(1000);return receipt;}
        receipt.finished=true;if(proc.exitStatus()!=QProcess::NormalExit)return receipt;
        receipt.exitCode=proc.exitCode();if(receipt.exitCode!=0)return receipt;
        QFileInfo info(stage.filePath("readback.bin"));
        if(!info.isFile()||info.isSymLink()||info.size()!=plan.requestedBytes.size())return receipt;
        QFile f(info.filePath());if(f.open(QIODevice::ReadOnly))receipt.readback=f.read(plan.requestedBytes.size()+1);
        return receipt;
    };
}
static QVariantMap queryImpl(QIODevice &io,const QString &cmd,int ms,bool zephyrIdentity){
    const QByteArray request=(zephyrIdentity&&cmd=="id")?QByteArray("fs_identity\r\n"):readOnlyCommand(cmd);
    if(request.isEmpty()||ms<1||ms>10000)return failure("unsupported-read-only-command");
    if(!io.isReadable()||!io.isWritable()||io.write(request)!=request.size())return failure("terminal-offline");
    QElapsedTimer elapsed;elapsed.start();TelnetDecoder decoder;qsizetype replied=0;
    while(elapsed.elapsed()<ms){
        if(!io.bytesAvailable()&&!io.waitForReadyRead(qMax(1,ms-int(elapsed.elapsed()))))return failure("terminal-timeout-or-eof");
        const QByteArray bytes=io.read(4096);if(bytes.isEmpty())return failure("terminal-eof");
        if(!decoder.feed(bytes))return failure("terminal-invalid-nvt");
        const auto rejects=decoder.replies().mid(replied);
        if(!rejects.isEmpty()&&io.write(rejects)!=rejects.size())return failure("terminal-write-failed");
        replied+=rejects.size();
        if(!decoder.complete())continue;
        const auto txt=decoder.text();
        // The generic protocol is line-addressed: id has its own terminating
        // response; other read-only queries end in OK/ERR or this prompt.
        const auto list=QString::fromUtf8(txt).split('\n',Qt::SkipEmptyParts);
        if(list.isEmpty())continue;
        const QString last=list.last();
        if(txt.endsWith('\n')&&(last=="OK"||last.startsWith("ERR ")||(cmd=="id"&&last.startsWith("ID ")))||txt.endsWith("> ")){
            return {{"ok",!last.startsWith("ERR ")},{"lines",list},{"error",last.startsWith("ERR ")?last:QString()},{"adapter","telnet-nvt"},{"negotiationReplyHex",QString::fromLatin1(decoder.replies().toHex())}};
        }
    }
    return failure("terminal-timeout");
}
QVariantMap queryTerminal(QIODevice &io,const QString &cmd,int ms){return queryImpl(io,cmd,ms,false);}
QVariantMap queryTcpTerminal(const QHostAddress &host,quint16 port,const QString &cmd,int ms,bool zephyrIdentity){
    if(host.isNull()||host.isMulticast()||host==QHostAddress::Any||host==QHostAddress::AnyIPv4||host==QHostAddress::AnyIPv6||
       host==QHostAddress::Broadcast||!port||ms<1||ms>10000||readOnlyCommand(cmd).isEmpty())return failure("invalid-terminal-endpoint");
    QTcpSocket s;s.connectToHost(host,port);if(!s.waitForConnected(ms))return failure("terminal-connect-failed");
    auto result=queryImpl(s,cmd,ms,zephyrIdentity);s.abort();return result;
}
}
