#include "VirtualWorkbench.h"
#include "MaintenanceAdapters.h"
#include "ProjectImage.h"
#include "WorkflowPreview.h"
#include <QJsonArray>
#include <QJsonDocument>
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
    identity.clear();imageStatus.clear();lastLinks.clear();appliedGraph={};targetProject.clear();targetName.clear();targetDigest.clear();wall.invalidate();firmware.clear();firmwareDigest.clear();audit.clear();seq=0;drops=0;
}
QVariantMap VirtualWorkbench::snapshot() const{
    return {{"simulated",true},{"physical",false},{"connected",child.state()==QProcess::Running},{"identity",identity},
        {"targetProject",targetProject},{"targetName",targetName},{"targetDigest",targetDigest},{"inputMap",appliedGraph["inputs"].toArray().toVariantList()},{"links",lastLinks},{"status",imageStatus},{"firmwareSha256",firmwareDigest},
        {"events",audit},{"omitted",qulonglong(drops)}};
}
QJsonObject VirtualWorkbench::journal() const {
    QJsonArray records;
    for(const QVariant &v:audit){
        const auto e=v.toMap(),r=e["details"].toMap();const QStringList raw=r["lines"].toStringList();
        QString detail=raw.isEmpty()?r["error"].toString():raw.join(QChar(' '));if(detail.isEmpty())detail=e["operation"].toString();
        // Keep the viewer contract bounded. Complete raw replies remain in the session.
        const bool clipped=detail.size()>800;detail=detail.left(800);
        QJsonObject fields{{"sequence",qint64(e["sequence"].toLongLong())},{"recordedUtc",e["recordedUtc"].toString()},
            {"partialDetail",clipped||r["omittedLines"].toInt()>0},{"target",e["targetProject"].toString()},{"accepted",r["ok"].toBool()}};
        records.append(QJsonObject{{"timeMs",qint64(qMin<qint64>(e["elapsedMs"].toLongLong(),2147483647))},{"level",r["ok"].toBool()?"info":"error"},
            {"source","virtual-workbench"},{"event",e["operation"].toString()},{"detail",detail},{"fields",fields}});
    }
    return {{"format","firesystem.simulation-journal"},{"version",1},{"simulated",true},{"omittedRecords",qint64(drops)},{"partial",drops>0},{"records",records}};
}
QVariantMap VirtualWorkbench::observe(const QString &kind,const QVariantMap &r){
    if(!wall.isValid())wall.start();
    auto event=QVariantMap{{"sequence",qulonglong(++seq)},{"operation",kind},{"elapsedMs",wall.elapsed()},{"targetProject",targetProject},{"simulated",true},{"recordedUtc",QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs)},{"ok",r.value("ok")},{"details",r}};
    audit.append(event);if(audit.size()>128){audit.removeFirst();++drops;}return r;
}
QVariantMap VirtualWorkbench::exchange(const QByteArray &cmd){
    if(child.state()!=QProcess::Running)return fail("virtual-controller-offline");
    if(cmd.size()>18000||cmd.contains('\n')||cmd.contains('\r'))return fail("invalid-frame");
    if(child.write(cmd+"\n")!=cmd.size()+1)return fail("virtual-write-failed");
    QElapsedTimer timeout;timeout.start();QStringList lines;unsigned omitted=0;
    while(timeout.elapsed()<600){
        while(child.canReadLine()){
            QString line=QString::fromUtf8(child.readLine(2048)).trimmed();
            if(line.isEmpty()||line.startsWith("READY "))continue;
            const bool bad=line.startsWith("ERR "),done=bad||line=="OK"||line.startsWith("ID ")||line=="BYE";
            if(lines.size()<255||done)lines<<line;else ++omitted;
            if(done){QVariantMap reply{{"ok",!bad},{"lines",lines},{"omittedLines",omitted}};if(bad)reply["error"]=line.mid(4);return reply;}
        }
        child.waitForReadyRead(qMax(1,600-int(timeout.elapsed())));
    }
    // A timed-out stream cannot be reused without realigning response frames.
    child.kill();child.waitForFinished(200);identity.clear();imageStatus.clear();lastLinks.clear();targetProject.clear();targetName.clear();targetDigest.clear();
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
    if(!QStringList{"ok","failure","timeout","missing","cancel","unplug"}.contains(mode))return finish(fail("unsupported-outcome"));
    if(mode=="missing")return finish(fail(verb=="program"?"jlink-provider-unavailable":verb=="can"?"zlg-driver-unavailable":"transport-provider-unavailable"));
    if(mode=="cancel")return finish(fail("operation-cancelled"));
    if(mode=="unplug"){close();return finish(fail("simulated-device-disconnected"));}
    if(verb=="install"){
        const auto image=compileSimulationProject(project);if(image.isEmpty())return finish(fail("invalid-project"));
        auto r=exchange("project "+image.toHex()+(mode=="timeout"?" timeout":mode=="failure"?" interrupted":""));
        if(r.value("ok").toBool()){targetProject=project["projectId"].toString();targetName=project["name"].toString();targetDigest=digest(image);appliedGraph=project["workflow"].toObject();if(appliedGraph["format"]!="firesystem.scan-graph")appliedGraph=WorkflowPreview::asGraph(appliedGraph);imageStatus.clear();lastLinks=exchange("links");}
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
            QFile f(path);if(!f.open(QIODevice::ReadOnly)||f.size()<=0||f.size()>1024*1024)return finish(fail("invalid-image-size"));bytes=f.read(1024*1024+1);
            if(f.error()!=QFile::NoError||bytes.isEmpty()||bytes.size()>1024*1024)return finish(fail("image-read-failed"));
        }
        auto r=Maintenance::programFixture(bytes,[&](const Maintenance::ProbePlan &plan){
            Maintenance::ProbeReceipt receipt;if(mode=="timeout")return receipt;
            receipt.finished=true;receipt.exitCode=0;receipt.readback=plan.requestedBytes;
            if(mode=="failure")receipt.readback[0]=char(receipt.readback[0]^1);return receipt;
        });
        if(r.value("ok").toBool()){firmware=bytes;firmwareDigest=r.value("readbackSha256").toString();}
        return finish(r);
    }
    if(verb!="can-last"&&verb!="run"&&verb!="status"&&verb!="identity"&&verb!="links"&&verb!="restart-sim"&&verb!="sample"&&verb!="tick"&&
       verb!="serial"&&verb!="can"&&verb!="peer"&&verb!="terminal")return finish(fail("unsupported-operation"));
    if(mode!="ok")return finish(fail(mode=="timeout"?"mock-transport-timeout":"mock-transport-failure"));
    QByteArray command;
    if(verb=="can-last"||verb=="status"||verb=="links"||verb=="restart-sim")command=verb.toLatin1();
    else if(verb=="identity")command="id";
    else if(verb=="run"){int count=0;if(!number(arg.value("scans"),1,2000,&count))return finish(fail("invalid-scan-count"));command="run "+QByteArray::number(count);}
    else if(verb=="sample"){
        const QString input=arg.value("physical").toString();int v;
        if(!pin(input))return finish(fail("invalid-physical-input"));
        if(arg.value("offline").toBool())command="offline "+input.toLatin1();
        else{if(!number(arg.value("value"),-1000000,1000000,&v))return finish(fail("invalid-sample"));command="sample "+input.toLatin1()+" "+QByteArray::number(v);}
    }else if(verb=="tick"){int t;if(!number(arg.value("timeMs"),0,2147483647,&t))return finish(fail("invalid-time"));command="tick "+QByteArray::number(t);}
    else if(verb=="can"){int id,rate;bool ext=arg.value("extended").toBool();if(!number(arg.value("id"),0,ext?0x1fffffff:0x7ff,&id)||!number(arg.value("bitrate"),1,1000000,&rate))return finish(fail("invalid-can-frame"));
        const QString payload=arg.value("payload").toString().simplified().remove(' ');
        static const QRegularExpression bytes("^(?:[0-9A-Fa-f]{2}){0,8}\\z");if(!bytes.match(payload).hasMatch())return finish(fail("invalid-classic-can-data"));
        return finish(Maintenance::receiveWith({quint32(id),ext,quint32(rate),QByteArray::fromHex(payload.toLatin1())},[&](const Maintenance::ClassicCanFrame &f){
            auto r=exchange(QByteArray("can-frame ")+(f.extended?"ext ":"std ")+QByteArray::number(f.id)+" "+QByteArray::number(f.bitrate)+" "+(f.bytes.isEmpty()?QByteArray("-"):f.bytes.toHex()));
            if(r.value("ok").toBool())r["accepted"]=r.value("lines").toStringList().contains("FRAME accepted");return r;
        }));
    }else if(verb=="serial"){int baud,bits,parity,stop;if(!number(arg.value("baud"),1,1000000,&baud)||!number(arg.value("bits"),5,9,&bits)||!number(arg.value("parity"),0,2,&parity)||!number(arg.value("stop"),1,2,&stop))return finish(fail("invalid-serial-frame"));
        command="serial-rx "+QByteArray::number(baud)+" "+QByteArray::number(bits)+" "+QByteArray::number(parity)+" "+QByteArray::number(stop);
    }else if(verb=="peer"){bool a=false,b=false;const auto local=QHostAddress(arg.value("local").toString()).toIPv4Address(&a),remote=QHostAddress(arg.value("peer").toString()).toIPv4Address(&b);
        if(!a||!b)return finish(fail("invalid-ip"));command="peer "+QByteArray::number(local)+" "+QByteArray::number(remote);
    }else {
        const auto line=arg.value("line").toString().trimmed();
        const auto request=Maintenance::readOnlyCommand(line);if(request.isEmpty())return finish(fail("unsupported-read-only-command"));
        // In-memory NVT peer consumes encoded CRLF. It cannot address arbitrary
        // hosts or pass arbitrary text to an OS shell/command runner.
        Maintenance::TelnetDecoder peer;if(!peer.feed(request)||!peer.complete())return finish(fail("mock-terminal-encoding"));
        const auto commandLine=peer.text().trimmed();QVariantMap response;
        if(commandLine=="help")response={{"ok",true},{"lines",QStringList{"simulated Telnet; commands: id, status, links, caps, help, events"}}};
        else if(commandLine=="events")response={{"ok",true},{"lines",QStringList{"audit entries="+QString::number(audit.size())}}};
        else response=exchange(commandLine);
        if(!response.value("ok").toBool())return finish(response);
        Maintenance::TelnetDecoder decoder;
        const QByteArray wire=QByteArray::fromHex("fffb01")+Maintenance::nvtLines(response["lines"].toStringList());
        // exercise fragmented stream boundaries, not a predecoded text shortcut
        for(int i=0;i<wire.size();i+=17)if(!decoder.feed(wire.mid(i,17)))return finish(fail("mock-terminal-encoding"));
        if(!decoder.complete())return finish(fail("mock-terminal-incomplete"));
        response["lines"]=QString::fromUtf8(decoder.text()).split('\n',Qt::SkipEmptyParts);response["adapter"]="virtual-telnet-nvt";
        response["negotiationReplyHex"]=QString::fromLatin1(decoder.replies().toHex());return finish(response);
    }
    auto r=exchange(command);

    if(r.value("ok").toBool()){
        if(command=="status"){
            QVariantList rows; for(const QString &line:r.value("lines").toStringList()){
                const auto parts=line.split(' ');if(parts.size()<2)continue;
                if(parts[0]=="STATUS"){r["summary"]=values(line);continue;}
                if(parts[0]!="INPUT"&&parts[0]!="OUTPUT"&&parts[0]!="FLAG")continue;
                QVariantMap row=values(line);row["type"]=parts[0];row["index"]=parts[1].toInt();
                row["known"]=!parts.contains("unknown");
                const auto defs=appliedGraph[parts[0]=="INPUT"?"inputs":parts[0]=="OUTPUT"?"outputs":"flags"].toArray();
                const int ix=parts[1].toInt();if(ix>=0&&ix<defs.size()){auto d=defs.at(ix).toObject();row["logical"]=d["id"].toString();row["physical"]=d["physical"].toString();}
                rows.append(row);
            }r["rows"]=rows;r["capturedUtc"]=QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs);imageStatus=r;
        }
        else if(command=="links")lastLinks=r;
        else if(command=="restart-sim")imageStatus.clear();
    }
    return finish(r);
}
}
