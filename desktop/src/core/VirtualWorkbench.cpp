#include "VirtualWorkbench.h"
#include "ProjectImage.h"
#include <QCoreApplication>
#include <QCryptographicHash>
#include <QDir>
#include <QDateTime>
#include <QElapsedTimer>
#include <QFile>
#include <QFileInfo>
#include <QHostAddress>
#include <QRegularExpression>
#include <QUrl>
namespace FireSystem {
namespace {
QVariantMap fail(const QString &why){return {{"ok",false},{"error",why}};}
QString digest(const QByteArray &b){return QString::fromLatin1(QCryptographicHash::hash(b,QCryptographicHash::Sha256).toHex());}
bool number(const QVariant &v,int low,int high,int *n){
    bool ok=false;const double x=v.toDouble(&ok);if(!ok||x<low||x>high||x!=int(x))return false;*n=int(x);return true;
}
bool pin(const QString &s){static QRegularExpression rx("^[A-Za-z][A-Za-z0-9_.-]{0,39}\\z");return rx.match(s).hasMatch();}
QVariantMap values(const QString &line){
    QVariantMap data;const auto parts=line.split(' ',Qt::SkipEmptyParts);
    for(auto part:parts){const int i=part.indexOf('=');if(i>0)data.insert(part.left(i),part.sliced(i+1));}
    return data;
}
}
VirtualWorkbench::~VirtualWorkbench(){close();}
void VirtualWorkbench::close(){
    if(child.state()!=QProcess::NotRunning){
        child.write("end\n");child.closeWriteChannel();
        if(!child.waitForFinished(300)){child.kill();child.waitForFinished(300);}
    }
    identity.clear();imageStatus.clear();lastLinks.clear();targetProject.clear();firmware.clear();firmwareDigest.clear();audit.clear();seq=0;drops=0;
}
QVariantMap VirtualWorkbench::snapshot() const{
    return {{"simulated",true},{"physical",false},{"connected",child.state()==QProcess::Running},{"identity",identity},
        {"targetProject",targetProject},{"links",lastLinks},{"status",imageStatus},{"firmwareSha256",firmwareDigest},
        {"events",audit},{"omitted",qulonglong(drops)}};
}
QVariantMap VirtualWorkbench::observe(const QString &kind,const QVariantMap &r){
    auto event=QVariantMap{{"sequence",qulonglong(++seq)},{"operation",kind},{"simulated",true},{"recordedUtc",QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs)},{"ok",r.value("ok")},{"details",r}};
    audit.append(event);if(audit.size()>128){audit.removeFirst();++drops;}return r;
}
QVariantMap VirtualWorkbench::exchange(const QByteArray &cmd){
    if(child.state()!=QProcess::Running)return fail("virtual-controller-offline");
    if(cmd.size()>18000||cmd.contains('\n')||cmd.contains('\r'))return fail("invalid-frame");
    if(child.write(cmd+"\n")!=cmd.size()+1)return fail("virtual-write-failed");
    QElapsedTimer timeout;timeout.start();QStringList lines;
    while(timeout.elapsed()<600){
        while(child.canReadLine()){
            QString line=QString::fromUtf8(child.readLine(2048)).trimmed();
            if(line.isEmpty()||line.startsWith("READY "))continue;
            lines<<line;
            if(line.startsWith("ERR "))return {{"ok",false},{"error",line.mid(4)},{"lines",lines}};
            if(line=="OK"||line.startsWith("ID ")||line=="BYE")return {{"ok",true},{"lines",lines}};
            if(lines.size()>256)return fail("response-too-large");
        }
        child.waitForReadyRead(qMax(1,600-int(timeout.elapsed())));
    }
    // A timed-out stream cannot be reused without realigning response frames.
    child.kill();child.waitForFinished(200);identity.clear();imageStatus.clear();lastLinks.clear();targetProject.clear();
    return fail("virtual-response-timeout");
}
QVariantMap VirtualWorkbench::perform(const QString &verb,const QVariantMap &arg,const QJsonObject &project){
    auto finish=[&](QVariantMap r){return observe(verb,r);};
    if(verb=="start"){
        if(child.state()!=QProcess::NotRunning)return finish(fail("already-connected"));
        QString path=QDir(QCoreApplication::applicationDirPath()).filePath("FireSystemVirtualController");
#ifdef Q_OS_WIN
        path+=".exe";
#endif
        if(!QFileInfo(path).isExecutable())return finish(fail("bundled-virtual-controller-missing"));
        child.start(path,QStringList{},QIODevice::ReadWrite);
        if(!child.waitForStarted(1500))return finish(fail("virtual-start-failed"));
        auto r=exchange("id");if(r.value("ok").toBool()){identity=values(r.value("lines").toStringList().value(0));identity["backend"]="portable-memory";identity["physical"]=false;}
        return finish(r);
    }
    if(verb=="disconnect"){close();return {{"ok",true}};}
    if(child.state()!=QProcess::Running)return finish(fail("virtual-controller-offline"));
    const auto mode=arg.value("outcome","ok").toString();
    if(!QStringList{"ok","failure","timeout"}.contains(mode))return finish(fail("unsupported-outcome"));
    if(verb=="install"){
        const auto image=compileSimulationProject(project);if(image.isEmpty())return finish(fail("invalid-project"));
        auto r=exchange("project "+image.toHex()+(mode=="timeout"?" timeout":mode=="failure"?" interrupted":""));
        if(r.value("ok").toBool()){targetProject=project["projectId"].toString();imageStatus.clear();lastLinks=exchange("links");}
        return finish(r);
    }
    if(verb=="program"){
        /* Fake probe deliberately binds no SEGGER SDK. SHA/readback is computed
         * from staged bytes, and only verified bytes become the virtual image. */
        QByteArray bytes;
        if(arg.value("fixture").toBool())bytes=QByteArray::fromHex("465353494d010203040506070809");
        else{
            const QUrl url=arg.value("file").toUrl();const QString path=QDir::fromNativeSeparators(url.toLocalFile());
            if(!url.isLocalFile()||!url.host().isEmpty()||!QDir::isAbsolutePath(path)||path.startsWith("//")||!QFileInfo(path).isFile()||QFileInfo(path).suffix().compare("bin",Qt::CaseInsensitive)!=0)return finish(fail("local-bin-required"));
            QFile f(path);if(!f.open(QIODevice::ReadOnly)||f.size()<=0||f.size()>4*1024*1024)return finish(fail("invalid-image-size"));bytes=f.read(4*1024*1024+1);
            if(f.error()!=QFile::NoError||bytes.isEmpty()||bytes.size()>4*1024*1024)return finish(fail("image-read-failed"));
        }
        const auto requested=digest(bytes);if(mode=="timeout")return finish(fail("mock-probe-timeout"));
        QByteArray staged=bytes;if(mode=="failure")staged[0]=char(staged[0]^1);
        if(digest(staged)!=requested)return finish(fail("mock-verify-failed"));
        firmware=staged;firmwareDigest=requested;return finish({{"ok",true},{"backend","simulated-jlink"},{"bytes",bytes.size()},{"readbackSha256",digest(firmware)}});
    }
    if(verb!="status"&&verb!="identity"&&verb!="links"&&verb!="restart-sim"&&verb!="sample"&&verb!="tick"&&
       verb!="serial"&&verb!="can"&&verb!="peer"&&verb!="terminal")return finish(fail("unsupported-operation"));
    if(mode!="ok")return finish(fail(mode=="timeout"?"mock-transport-timeout":"mock-transport-failure"));
    QByteArray command;
    if(verb=="status"||verb=="links"||verb=="restart-sim")command=verb.toLatin1();
    else if(verb=="identity")command="id";
    else if(verb=="sample"){
        const QString input=arg.value("physical").toString();int v;
        if(!pin(input))return finish(fail("invalid-physical-input"));
        if(arg.value("offline").toBool())command="offline "+input.toLatin1();
        else{if(!number(arg.value("value"),-1000000,1000000,&v))return finish(fail("invalid-sample"));command="sample "+input.toLatin1()+" "+QByteArray::number(v);}
    }else if(verb=="tick"){int t;if(!number(arg.value("timeMs"),0,2147483647,&t))return finish(fail("invalid-time"));command="tick "+QByteArray::number(t);}
    else if(verb=="can"){int id,rate;bool ext=arg.value("extended").toBool();if(!number(arg.value("id"),0,ext?0x1fffffff:0x7ff,&id)||!number(arg.value("bitrate"),1,1000000,&rate))return finish(fail("invalid-can-frame"));
        const QString payload=arg.value("payload").toString().simplified().remove(' ');
        static const QRegularExpression bytes("^(?:[0-9A-Fa-f]{2}){0,8}\\z");if(!bytes.match(payload).hasMatch())return finish(fail("invalid-classic-can-data"));
        command=QByteArray("can-rx ")+(ext?"ext ":"std ")+QByteArray::number(id)+" "+QByteArray::number(rate);
    }else if(verb=="serial"){int baud,bits,parity,stop;if(!number(arg.value("baud"),1,1000000,&baud)||!number(arg.value("bits"),5,9,&bits)||!number(arg.value("parity"),0,2,&parity)||!number(arg.value("stop"),1,2,&stop))return finish(fail("invalid-serial-frame"));
        command="serial-rx "+QByteArray::number(baud)+" "+QByteArray::number(bits)+" "+QByteArray::number(parity)+" "+QByteArray::number(stop);
    }else if(verb=="peer"){bool a=false,b=false;const auto local=QHostAddress(arg.value("local").toString()).toIPv4Address(&a),remote=QHostAddress(arg.value("peer").toString()).toIPv4Address(&b);
        if(!a||!b)return finish(fail("invalid-ip"));command="peer "+QByteArray::number(local)+" "+QByteArray::number(remote);
    }else {
        const auto line=arg.value("line").toString().trimmed();
        if(line=="help")return finish({{"ok",true},{"lines",QStringList{"simulated Telnet; commands: id, status, links, caps, help, events"}}});
        if(line=="events")return finish({{"ok",true},{"lines",QStringList{"audit entries="+QString::number(audit.size())}}});
        if(!QStringList{"id","status","links","caps"}.contains(line))return finish(fail("unsupported-read-only-command"));
        command=line.toLatin1();
    }
    auto r=exchange(command);
    if(verb=="can"&&r.value("ok").toBool()){r["accepted"]=r.value("lines").toStringList().contains("FRAME accepted");r["id"]=arg.value("id");r["extended"]=arg.value("extended",false);r["bitrate"]=arg.value("bitrate");r["payload"]=arg.value("payload").toString().simplified().remove(' ').toUpper();r["adapter"]="virtual-zlg";}
    if(r.value("ok").toBool()){
        if(command=="status"){
            QVariantList rows; for(const QString &line:r.value("lines").toStringList()){
                const auto parts=line.split(' ');if(parts.size()<2)continue;
                if(parts[0]=="STATUS"){r["summary"]=values(line);continue;}
                if(parts[0]!="INPUT"&&parts[0]!="OUTPUT"&&parts[0]!="FLAG")continue;
                QVariantMap row=values(line);row["type"]=parts[0];row["index"]=parts[1].toInt();
                row["known"]=!parts.contains("unknown");rows.append(row);
            }r["rows"]=rows;imageStatus=r;
        }
        else if(command=="links")lastLinks=r;
        else if(command=="restart-sim")imageStatus.clear();
    }
    return finish(r);
}
}
