#include "VirtualWorkbench.h"
#include "MaintenanceAdapters.h"
#include "TransportClients.h"
#include <cstring>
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
#include <QtEndian>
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
// Simulated full-duplex device used by the identical NVT client as a TCP stream.
// It forwards only a fixed read-only request to the local virtual station.
class VirtualTerminalStream final:public QIODevice{
public:
    explicit VirtualTerminalStream(std::function<QByteArray(QByteArray)> answer):reply(std::move(answer)){open(ReadWrite|Unbuffered);}
    bool isSequential()const override{return true;}
    qint64 bytesAvailable()const override{return wire.size();}
    bool waitForReadyRead(int)override{return !wire.isEmpty();}
protected:
    qint64 readData(char *out,qint64 n)override{if(wire.isEmpty())return -1;const int k=int(qMin(qint64(17),qMin(n,qint64(wire.size()))));memcpy(out,wire.constData(),k);wire.remove(0,k);return k;}
    qint64 writeData(const char *raw,qint64 n)override{
        if(!answered){Maintenance::TelnetDecoder peer;QByteArray b(raw,n);if(!peer.feed(b)||!peer.complete())return -1;
            answered=true;wire=QByteArray::fromHex("fffb01")+reply(peer.text().trimmed());}
        return n;
    }
private:std::function<QByteArray(QByteArray)> reply;QByteArray wire;bool answered=false;
};
}
VirtualWorkbench::VirtualWorkbench(){
    Maintenance::VciOps ops;
    ops.inventory=[] {return QVariantList{QVariantMap{{"name","Virtual USBCAN-II"},{"type",4},{"index",0},{"channels",1}}};};
    ops.open=[this](unsigned,unsigned){return child.state()==QProcess::Running;};
    ops.close=[](unsigned,unsigned){return true;};
    ops.init=[](unsigned,unsigned,unsigned,quint8,quint8){return true;};
    ops.start=[](unsigned,unsigned,unsigned){return true;};ops.reset=ops.start;
    ops.receive=[this]{return exchange("can-last");};
    ops.transfer=[this](const Maintenance::ClassicCanFrame &f){
        auto r=exchange(QByteArray("can-frame ")+(f.extended?"ext ":"std ")+QByteArray::number(f.id)+" "+QByteArray::number(f.bitrate)+" "+(f.bytes.isEmpty()?QByteArray("-"):f.bytes.toHex()));
        if(r.value("ok").toBool())r["accepted"]=r.value("lines").toStringList().contains("FRAME accepted");return r;
    };
    can=std::make_unique<Maintenance::VciCanPort>(std::move(ops));
}
VirtualWorkbench::~VirtualWorkbench(){close();}
void VirtualWorkbench::close(){disconnectTransport();installState="none";lastAttemptId.clear();lastAttemptDigest.clear();pendingProject={};audit.clear();seq=0;drops=0;wall.invalidate();}
void VirtualWorkbench::disconnectTransport(){
    can->close();
    if(child.state()!=QProcess::NotRunning){
        child.write("end\n");child.closeWriteChannel();
        if(!child.waitForFinished(300)){child.kill();child.waitForFinished(300);}
    }
    identity.clear();imageStatus.clear();lastLinks.clear();appliedGraph={};targetProject.clear();targetName.clear();targetDigest.clear();firmware.clear();firmwareDigest.clear();
    if(factoryStage.isOpen())factoryStage.close();
}
void VirtualWorkbench::clearObserved(){
    imageStatus.clear();lastLinks.clear();appliedGraph={};targetName.clear();targetProject.clear();targetDigest.clear();
}
QVariantMap VirtualWorkbench::readActiveRecord(){
    auto receipt=exchange("links");if(!receipt["ok"].toBool())return receipt;
    const auto gen=values(receipt["lines"].toStringList().value(0))["generation"].toString();
    const auto frame=exchange("project-read");if(!frame["ok"].toBool())return frame;
    const auto lines=frame["lines"].toStringList();if(lines.size()<3||!lines[0].startsWith("IMAGE ")||lines.last()!="OK")return fail("malformed-project-readback");
    const auto meta=values(lines[0]);bool sizeOk=false;const auto size=meta["size"].toString().toUInt(&sizeOk);
    if(!sizeOk||size<4||size>8792||meta["generation"].toString()!=gen)return fail("inconsistent-project-readback");
    QByteArray blob;blob.reserve(size);static const QRegularExpression hex("^[0-9a-f]{2,192}\\z");
    for(int i=1;i<lines.size()-1;++i){const auto c=lines[i].split(' ');bool posOk=false;
        if(c.size()!=3||c[0]!="BYTES"||c[1].toInt(&posOk)!=blob.size()||!posOk||c[2].size()%2||!hex.match(c[2]).hasMatch())return fail("malformed-project-chunk");
        blob+=QByteArray::fromHex(c[2].toLatin1());if(blob.size()>int(size))return fail("oversized-project-readback");}
    if(blob.size()!=int(size))return fail("incomplete-project-readback");
    receipt["readbackSha256"]=digest(blob);receipt["readbackSize"]=size;return receipt;
}
bool VirtualWorkbench::readbackMatches(const QVariantMap &receipt,const QJsonObject &project,bool apply){
    if(!receipt["ok"].toBool()||project.isEmpty())return false;
    const auto image=compileSimulationProject(project);if(image.size()<4)return false;
    const auto valuesMap=values(receipt.value("lines").toStringList().value(0));
    bool a=false,b=false;auto crc=valuesMap["digest"].toString().toUInt(&a,16);auto generation=valuesMap["generation"].toString().toUInt(&b);
    if(receipt["readbackSha256"].toString()!=digest(image)||!a||!b||!generation||qFromLittleEndian<quint32>(image.constData()+image.size()-4)!=crc)return false;
    if(apply){lastLinks=receipt;targetProject=project["projectId"].toString();targetName=project["name"].toString();targetDigest=digest(image);
        appliedGraph=project["workflow"].toObject();if(appliedGraph["format"]!="firesystem.scan-graph")appliedGraph=WorkflowPreview::asGraph(appliedGraph);}
    return true;
}
QVariantMap VirtualWorkbench::reconcile(const QJsonObject &project){
    auto read=readActiveRecord();const bool pending=!pendingProject.isEmpty();
    if(!read["ok"].toBool()){
        if(read["error"]=="no-project"){clearObserved();if(pending){installState="observed-empty";pendingProject={};}}
        return read;
    }
    if(pending&&readbackMatches(read,pendingProject,true)){
        pendingProject={};installState="verified";read["reconciled"]=true;read["restored"]=true;
    }else{
        if(pending){installState="observed-different";pendingProject={};}
        if(readbackMatches(read,project,true)||readbackMatches(read,factoryProject,true)){if(!pending)installState="verified";read["restored"]=true;}
        else{clearObserved();lastLinks=read;read["unidentifiedActiveProject"]=true;}
    }
    return read;
}
QVariantMap VirtualWorkbench::snapshot() const{
    return {{"simulated",true},{"physical",false},{"factoryProjectName",factoryProject["name"].toString()},{"factoryProjectId",factoryProject["projectId"].toString()},{"installState",installState},{"attemptedProject",lastAttemptId},{"attemptedDigest",lastAttemptDigest},{"pendingReadback",!pendingProject.isEmpty()},{"connected",child.state()==QProcess::Running},{"canChannelOpen",can->running()&&child.state()==QProcess::Running},{"canRate",can->bitrate()},{"identity",identity},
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
            {"partialDetail",clipped||r["omittedLines"].toInt()>0},{"target",e["targetProject"].toString()},{"accepted",r.value("accepted",r.value("ok")).toBool()},{"verified",r.value("verified",r.value("ok")).toBool()},{"targetDigest",e["targetDigest"].toString()}};
        if(r.contains("attemptedProject")) {
            fields["attemptedProject"]=r["attemptedProject"].toString();
            fields["attemptedDigest"]=r["attemptedDigest"].toString();
            fields["outcome"]=r["outcome"].toString();
            if(r.contains("accepted")&&r["accepted"].isNull())fields.remove("accepted"); // unknown is not false
        }
        records.append(QJsonObject{{"timeMs",qint64(qMin<qint64>(e["elapsedMs"].toLongLong(),2147483647))},{"level",r["ok"].toBool()?"info":"error"},
            {"source","virtual-workbench"},{"event",e["operation"].toString()},{"detail",detail},{"fields",fields}});
    }
    return {{"format","firesystem.simulation-journal"},{"version",1},{"simulated",true},{"omittedRecords",qint64(drops)},{"partial",drops>0},{"records",records}};
}
QVariantMap VirtualWorkbench::observe(const QString &kind,const QVariantMap &r){
    if(!wall.isValid())wall.start();
    auto event=QVariantMap{{"sequence",qulonglong(++seq)},{"operation",kind},{"elapsedMs",wall.elapsed()},{"targetProject",targetProject},{"targetDigest",targetDigest},{"simulated",true},{"recordedUtc",QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs)},{"ok",r.value("ok")},{"details",r}};
    audit.append(event);if(audit.size()>128){audit.removeFirst();++drops;}return r;
}
QVariantMap VirtualWorkbench::exchange(const QByteArray &cmd){
    if(child.state()!=QProcess::Running)return fail("virtual-controller-offline");
    if(cmd.size()>18000||cmd.contains('\n')||cmd.contains('\r'))return fail("invalid-frame");
    const auto wrote=child.write(cmd+"\n");if(wrote!=cmd.size()+1){auto e=fail("virtual-write-failed");e["submitted"]=wrote>0;return e;}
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
    appliedGraph={};auto timeoutError=fail("virtual-response-timeout");timeoutError["submitted"]=true;return timeoutError;
}
QVariantMap VirtualWorkbench::perform(const QString &verb,const QVariantMap &arg,const QJsonObject &project){
    auto finish=[&](QVariantMap r){return observe(verb,r);};
    if(verb=="provision-factory"){
        if(child.state()!=QProcess::NotRunning||!pendingProject.isEmpty()||arg.value("approvedDigest").toString().isEmpty()||factoryProject.isEmpty())
            return finish(fail("factory-provisioning-unavailable"));
        return finish({{"ok",true},{"attemptedProject",factoryProject["projectId"].toString()},{"attemptedDigest",arg.value("approvedDigest")}});
    }
    if(verb=="start"){
        if(child.state()!=QProcess::NotRunning)return finish(fail("already-connected"));
        QString path=QDir(QCoreApplication::applicationDirPath()).filePath("FireSystemVirtualController");
#ifdef Q_OS_WIN
        path+=".exe";
#endif
        if(!QFileInfo(path).isExecutable())return finish(fail("bundled-virtual-controller-missing"));
        QStringList args;if(!storeDirectory.isEmpty())args={"--offline-state",QDir(storeDirectory).filePath("virtual-controller.fsc")};
        if(!factoryProject.isEmpty()){
            const auto bytes=compileSimulationProject(factoryProject);
            if(bytes.isEmpty()||!factoryStage.open()||!factoryStage.resize(0)||!factoryStage.seek(0)||
               factoryStage.write(bytes)!=bytes.size()||!factoryStage.flush()){
                factoryStage.close();return finish(fail("factory-profile-unavailable"));}
            const QString fixture=factoryStage.fileName();factoryStage.close();
            args<<"--factory"<<fixture;
        }
        child.start(path,args,QIODevice::ReadWrite);
        if(!child.waitForStarted(1500))return finish(fail("virtual-start-failed"));
        auto r=exchange("id");if(r.value("ok").toBool()){identity=values(r.value("lines").toStringList().value(0));identity["backend"]="portable-memory";identity["physical"]=false;}
        if(r.value("ok").toBool()&&(!storeDirectory.isEmpty()||!pendingProject.isEmpty())){
            const auto observed=reconcile(project);
            if(observed.value("restored").toBool()){r["restored"]=true;r["reconciled"]=observed.value("reconciled");}
            else if(observed["unidentifiedActiveProject"].toBool())r["unidentifiedActiveProject"]=true;
            else if(!pendingProject.isEmpty())r["readbackError"]=observed["error"];
        }
        return finish(r);
    }
    if(verb=="reconcile")return finish(reconcile(project));
    if(verb=="disconnect"){auto r=finish({{"ok",true}});disconnectTransport();return r;}
    if(child.state()!=QProcess::Running)return finish(fail("virtual-controller-offline"));
    const auto mode=arg.value("outcome","ok").toString();
    if(!QStringList{"ok","failure","timeout","missing","cancel","unplug","lost-readback","lost-ack"}.contains(mode))return finish(fail("unsupported-outcome"));
    if((mode=="lost-readback"||mode=="lost-ack")&&verb!="install"&&verb!="restore-defaults")return finish(fail("invalid-install-outcome"));
    if(mode=="missing")return finish(fail(verb=="program"?"jlink-provider-unavailable":verb.startsWith("can")?"zlg-driver-unavailable":"transport-provider-unavailable"));
    if(mode=="cancel")return finish(fail("operation-cancelled"));
    if(mode=="unplug"){auto r=finish(fail("simulated-device-disconnected"));disconnectTransport();return r;}
    if(verb=="can-list"||verb=="can-open"||verb=="can-close"){
        if(verb=="can-close"){can->close();return finish({{"ok",true}});}
        if(mode!="ok")return finish(fail(mode=="timeout"?"mock-transport-timeout":"mock-transport-failure"));
        if(verb=="can-list")return finish(can->enumerate());
        int slot=0,channel=0,bitrate=0;if(!number(arg.value("slot",0),0,255,&slot)||!number(arg.value("channel",0),0,15,&channel)||
           !number(arg.value("bitrate"),1,1000000,&bitrate))return finish(fail("invalid-can-configuration"));
        return finish(can->enable(slot,channel,bitrate));
    }
    if(verb=="install"||verb=="restore-defaults"){
        const bool restore=verb=="restore-defaults";
        if(restore&&(!arg.value("confirmed").toBool()||factoryProject.isEmpty()))
            return finish(fail("factory-profile-confirmation-required"));
        const auto desired=restore?factoryProject:project;
        if(!pendingProject.isEmpty())return finish(fail("reconcile-required-before-project-submit"));
        const auto image=compileSimulationProject(desired);if(image.isEmpty())return finish(fail("invalid-project"));
        lastAttemptId=desired["projectId"].toString();lastAttemptDigest=digest(image);
        auto r=exchange((restore?QByteArray("restore-defaults"):QByteArray("project ")+image.toHex())+(mode=="timeout"?" timeout":mode=="failure"?" interrupted":mode=="lost-ack"?" drop-sim-ack":""));
        r["attemptedProject"]=lastAttemptId;r["attemptedDigest"]=lastAttemptDigest;
        if(r.value("ok").toBool()){
            if(mode=="lost-readback"){child.write("end\n");child.waitForFinished(500);}
            const auto verify=readActiveRecord();
            if(!readbackMatches(verify,desired,true)){
                pendingProject=desired;clearObserved();if(child.state()!=QProcess::Running)identity.clear();
                installState="accepted-unverified";r={{"ok",false},{"error","project-accepted-readback-unconfirmed"},
                    {"accepted",true},{"verified",false},{"readbackError",verify.value("error")},
                    {"attemptedProject",lastAttemptId},{"attemptedDigest",lastAttemptDigest}};
            }else{
                installState="verified";imageStatus.clear();r["deviceReadbackSha256"]=verify["readbackSha256"];r["readbackSize"]=verify["readbackSize"];r["accepted"]=true;r["verified"]=true;
                r["generation"]=values(verify["lines"].toStringList().value(0))["generation"];
            }
        }else if(r["submitted"].toBool()){
            pendingProject=desired;clearObserved();installState="unknown";r["accepted"]=QVariant();r["verified"]=false;
            r["error"]="project-submit-outcome-unknown";
        }else{installState="rejected";r["accepted"]=false;r["verified"]=false;}
        r["outcome"]=installState;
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
        QString exe=QDir(QCoreApplication::applicationDirPath()).filePath("FireSystemVirtualProbe");
#ifdef Q_OS_WIN
        exe+=".exe";
#endif
        const QByteArray fault=mode=="timeout"?"timeout":mode=="failure"?"corrupt":"ok";
        auto r=Maintenance::programFixture(bytes,Maintenance::commanderClient(exe,mode=="timeout"?80:2000,fault));
        if(r.value("ok").toBool()){firmware=bytes;firmwareDigest=r.value("readbackSha256").toString();}
        return finish(r);
    }
    if(verb!="can-last"&&verb!="run"&&verb!="status"&&verb!="identity"&&verb!="links"&&verb!="restart-sim"&&verb!="sample"&&verb!="tick"&&
       verb!="serial-frame"&&verb!="serial"&&verb!="can"&&verb!="peer"&&verb!="terminal")return finish(fail("unsupported-operation"));
    if(mode!="ok")return finish(fail(mode=="timeout"?"mock-transport-timeout":"mock-transport-failure"));
    QByteArray command;
    if(verb=="can-last")return finish(can->read());
    if(verb=="status"||verb=="links"||verb=="restart-sim")command=verb.toLatin1();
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
        return finish(can->send({quint32(id),ext,quint32(rate),QByteArray::fromHex(payload.toLatin1())}));
    }else if(verb=="serial"||verb=="serial-frame"){int baud,bits,parity,stop;if(!number(arg.value("baud"),1,1000000,&baud)||!number(arg.value("bits"),5,9,&bits)||!number(arg.value("parity"),0,2,&parity)||!number(arg.value("stop"),1,2,&stop))return finish(fail("invalid-serial-frame"));
        command="serial-rx "+QByteArray::number(baud)+" "+QByteArray::number(bits)+" "+QByteArray::number(parity)+" "+QByteArray::number(stop);
        if(verb=="serial-frame"){int address;const QString hex=arg.value("payload").toString().simplified().remove(' ');
            static const QRegularExpression valid("^(?:[0-9A-Fa-f]{2}){1,32}\\z");
            if(!number(arg.value("address"),1,247,&address)||!valid.match(hex).hasMatch())return finish(fail("invalid-serial-payload"));
            command.replace("serial-rx","serial-frame");command+=" "+QByteArray::number(address)+" "+hex.toLatin1();}
    }else if(verb=="peer"){bool a=false,b=false;const auto local=QHostAddress(arg.value("local").toString()).toIPv4Address(&a),remote=QHostAddress(arg.value("peer").toString()).toIPv4Address(&b);
        if(!a||!b)return finish(fail("invalid-ip"));command="peer "+QByteArray::number(local)+" "+QByteArray::number(remote);
    }else {
        const auto line=arg.value("line").toString().trimmed();
        const auto request=Maintenance::readOnlyCommand(line);if(request.isEmpty())return finish(fail("unsupported-read-only-command"));
        VirtualTerminalStream io([&](const QByteArray &commandLine){
            QStringList lines;
            if(commandLine=="help")lines={"simulated Telnet; commands: id, status, links, caps, help, events","OK"};
            else if(commandLine=="events")lines={"audit entries="+QString::number(audit.size()),"OK"};
            else{auto r=exchange(commandLine);lines=r["lines"].toStringList();if(lines.isEmpty())lines={"ERR "+r["error"].toString()};}
            return Maintenance::nvtLines(lines);
        });
        return finish(Maintenance::queryTerminal(io,line,600));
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
