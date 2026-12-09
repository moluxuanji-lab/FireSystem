#include "RegisteredTools.h"
#include "TransportClients.h"
#include "ProvisionedToolchain.h"
#include "../integrations/ZlgControlCan.h"
#include <QCoreApplication>
#include <QCryptographicHash>
#include <QDateTime>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QProcess>
#include <QRegularExpression>
#include <QUrl>
#include <cmath>
namespace FireSystem::Maintenance {VciOps bindFixtureUsbCanII(const QString&,unsigned);}
namespace FireSystem {
namespace{
QVariantMap fail(const QString &s){return {{"ok",false},{"error",s}};}
QString packaged(QString base,bool library=false){
#ifdef Q_OS_WIN
 base+=library?".dll":".exe";
#elif defined(Q_OS_MACOS)
 if(library)base="lib"+base+".dylib";
#else
 if(library)base="lib"+base+".so";
#endif
 return QDir(QCoreApplication::applicationDirPath()).absoluteFilePath(base);
}
bool executable(const QString &s){return !s.isEmpty()&&QFileInfo(s).isAbsolute()&&QFileInfo(s).isExecutable();}
quint32 flashNumber(const char *s){bool ok=false;auto value=QString::fromLatin1(s).toUInt(&ok,0);return ok?value:0;}
bool canProgram(){return Maintenance::validF407Region(flashNumber(FSTOOL_FLASH_FIRST),flashNumber(FSTOOL_FLASH_BYTES))&&executable(QString::fromLatin1(FSTOOL_COMMANDER))&&QRegularExpression("^[0-9]{4,16}$").match(FSTOOL_PROBE_SERIAL).hasMatch()&&QRegularExpression("^[0-9a-fA-F]{64}$").match(FSTOOL_APPROVED_SHA).hasMatch();}
bool canVci(){
#ifdef FIRESYSTEM_REGISTERED_VCI_COMPILED
 return QFileInfo(QString::fromLatin1(FSTOOL_ZLG_LIBRARY)).isAbsolute()&&QFileInfo::exists(QString::fromLatin1(FSTOOL_ZLG_LIBRARY));
#else
 return false;
#endif
}
bool canTerminal(){QHostAddress a(QString::fromLatin1(FSTOOL_TELNET_IP));const auto ip=a.toIPv4Address();const bool maintenanceLan=(ip>>24)==10||(ip>>20)==0xac1||(ip>>16)==0xc0a8;return a.protocol()==QAbstractSocket::IPv4Protocol&&maintenanceLan&&(ip&255)!=0&&(ip&255)!=255;}
QByteArray approvedBytes(const QVariantMap &a,bool fixture){
 if(fixture&&a.value("fixture").toBool())return QByteArray("isolated-registered-probe-fixture");
 const QUrl url=a.value("file").toUrl();if(!url.isLocalFile()||!url.host().isEmpty())return {};
 const QString path=QDir::fromNativeSeparators(url.toLocalFile());QFileInfo info(path);
 if(!info.isAbsolute()||path.startsWith("//")||!info.isFile()||info.isSymLink()||info.suffix().compare("bin",Qt::CaseInsensitive)||info.size()<1||info.size()>1024*1024)return {};
 QFile file(info.absoluteFilePath());if(!file.open(QIODevice::ReadOnly))return {};return file.read(1024*1024+1);
}
QVariantMap runLoopback(const QString &cmd,const QString &effect){
 if(Maintenance::readOnlyCommand(cmd).isEmpty())return fail("unsupported-read-only-command");
 QProcess peer;peer.start(packaged("FireSystemVirtualTerminalPeer"),{effect});if(!peer.waitForStarted(1500))return fail("local-peer-unavailable");
 if(!peer.canReadLine()&&!peer.waitForReadyRead(1000)){peer.kill();peer.waitForFinished();return fail("local-peer-not-ready");}
 auto m=QRegularExpression("^LOCAL ([1-9][0-9]{0,4})$").match(QString::fromLatin1(peer.readLine(32)).trimmed());
 QVariantMap result=fail("invalid-local-peer-endpoint");const int port=m.hasMatch()?m.captured(1).toInt():0;
 if(port>0&&port<=65535)result=Maintenance::queryTcpTerminal(QHostAddress::LocalHost,quint16(port),cmd,effect=="timeout"?150:1000,true);
 if(!peer.waitForFinished(250)){peer.kill();peer.waitForFinished(300);}return result;
}
}
RegisteredTools::RegisteredTools()=default;
void RegisteredTools::reset(){can.reset();route="virtual";last.clear();history.clear();identity.clear();}
QVariantMap RegisteredTools::state()const{return {{"route",route},{"probeAvailable",canProgram()},{"zlgAvailable",canVci()},{"terminalAvailable",canTerminal()},
 {"canOpen",can&&can->running()},{"last",last},{"history",history},{"identity",identity}};}
QVariantMap RegisteredTools::finish(const QString& op,QVariantMap r){
 r["provider"]=route;r["simulated"]=route!="registered";r["operation"]=op;r["utc"]=QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs);
 last=r;history.append(r);if(history.size()>64)history.removeFirst();return r;
}
QVariantMap RegisteredTools::select(const QString &id){
 if(id!="virtual"&&id!="lab"&&id!="registered")return finish("select",fail("unregistered-provider-id"));
 can.reset();identity.clear();route=id;return finish("select",{{"ok",true}});
}
QVariantMap RegisteredTools::run(const QString &op,const QVariantMap &a){
 auto done=[&](QVariantMap r){return finish(op,r);};
 if(route=="virtual")return done(fail("select-an-adapter-provider"));
 // No editable destination or dependency path, regardless of profile content.
 for(const auto *key:{"host","port","program","sdk","path","address","script","serialNumber","device","route"})if(a.contains(key))return done(fail("destination-is-provisioned"));
 const bool lab=route=="lab";const QString effect=a.value("outcome","ok").toString();
 if(effect!="ok"&&(!lab||!QStringList{"failure","timeout","missing","cancel","unplug"}.contains(effect)))return done(fail("invalid-provider-test-mode"));
 if(effect=="missing"||effect=="cancel"||effect=="unplug"){if(effect=="unplug")can.reset();return done(fail("provider-"+effect));}
 if(op=="terminal"){
  const QString line=a.value("line").toString();if(!lab&&!canTerminal())return done(fail("terminal-endpoint-not-provisioned"));
  auto r=lab?runLoopback(line,effect):Maintenance::queryTcpTerminal(QHostAddress(QString::fromLatin1(FSTOOL_TELNET_IP)),FSTOOL_TELNET_PORT,line,1200,true);
  if(line=="id"){identity.clear();if(r["ok"].toBool()){
    const auto rows=r["lines"].toStringList();
    for(const auto &row:rows)if(row.startsWith("ID ")){
        const auto m=QRegularExpression("(?:^| )uid=([0-9A-Fa-f]{2,64})(?: |$)").match(row);
        const bool valid=m.hasMatch()&&!(m.captured(1).size()%2);
        identity={{"value",valid?m.captured(1).toLower():QString()},{"known",valid},
          {"source",lab?"synthetic-loopback-fixture":"reported-by-registered-endpoint"},{"provider",route},
          {"sampleUtc",QDateTime::currentDateTimeUtc().toString(Qt::ISODateWithMs)}};break;
    }
  }}
  return done(r);
 }
 if(op=="program"){
  if(!lab&&!canProgram())return done(fail("probe-serial-image-and-commander-not-provisioned"));
  const QByteArray b=approvedBytes(a,lab);if(b.isEmpty()||b.size()>1024*1024)return done(fail("select-approved-local-image"));
  if(!lab&&QCryptographicHash::hash(b,QCryptographicHash::Sha256).toHex()!=QByteArray(FSTOOL_APPROVED_SHA).toLower())return done(fail("image-not-in-commissioned-target"));
  auto exec=Maintenance::commanderClient(lab?packaged("FireSystemVirtualProbe"):QString::fromLatin1(FSTOOL_COMMANDER),lab?(effect=="timeout"?80:2000):30000,
        lab?QByteArray(effect=="timeout"?"timeout":effect=="failure"?"corrupt":"ok"):QByteArray{});
  auto r=Maintenance::programRegion(b,lab?0x08000000u:flashNumber(FSTOOL_FLASH_FIRST),lab?0x100000u:flashNumber(FSTOOL_FLASH_BYTES),[&](const Maintenance::ProbePlan &input){auto plan=input;if(!lab){plan.commanderArguments.prepend(QString::fromLatin1(FSTOOL_PROBE_SERIAL));plan.commanderArguments.prepend("-SelectEmuBySN");}return exec(plan);});
  r["backend"]=lab?"isolated-commander-process":"registered-segger-commander";return done(r);
 }
 if(!op.startsWith("can"))return done(fail("unsupported-provider-tool"));
 if(!lab&&!canVci())return done(fail("zlg-classic-sdk-not-provisioned"));
 if(effect!="ok")return done(fail("adapter-"+effect));
 if(!can){Maintenance::VciOps ops;
   if(lab)ops=Maintenance::bindFixtureUsbCanII(packaged("FireSystemVirtualUsbcan",true),7);
#ifdef FIRESYSTEM_REGISTERED_VCI_COMPILED
   else ops=Maintenance::bindClassicUsbCanII(QString::fromLatin1(FSTOOL_ZLG_LIBRARY),0);
#endif
   can=std::make_unique<Maintenance::VciCanPort>(std::move(ops));}
 if(op=="can-list")return done(can->enumerate());
 if(op=="can-open")return done(can->enable(0,0,a.value("bitrate").toUInt()));
 if(op=="can-close"){can->close();return done({{"ok",true}});}
 if(op=="can-last")return done(can->read());
 if(op=="can"){
  bool valid=false;const double id=a.value("id").toDouble(&valid);const bool ext=a.value("extended").toBool();const QString payload=a["payload"].toString().simplified().remove(' ');
  if(!valid||!std::isfinite(id)||id<0||id>(ext?0x1fffffff:0x7ff)||id!=std::floor(id)||!QRegularExpression("^(?:[0-9A-Fa-f]{2}){0,8}\\z").match(payload).hasMatch())return done(fail("invalid-classic-can-data"));
  return done(can->send({quint32(id),ext,a["bitrate"].toUInt(),QByteArray::fromHex(payload.toLatin1())}));
 }
 return done(fail("unsupported-provider-tool"));
}
}
