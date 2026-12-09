#include "MaintenanceAdapters.h"
#include <QCryptographicHash>
namespace FireSystem::Maintenance {
namespace{
QVariantMap err(const char *e){return {{"ok",false},{"error",QString::fromLatin1(e)}};}
QString sha(const QByteArray &b){return QString::fromLatin1(QCryptographicHash::hash(b,QCryptographicHash::Sha256).toHex());}
}
QVariantMap programFixture(const QByteArray &bytes,const ProbeRun &run){
    // Device choice and allowed range come from a fixed *mock* board capability,
    // not from an imported user profile. A staged file would always use the
    // fixed basename "image.bin" (no interpolation of paths or user commands).
    if(bytes.isEmpty()||bytes.size()>1024*1024||!run)return err("image-outside-probe-capability");
    ProbePlan plan{{"-Device","STM32F407VG","-If","SWD","-Speed","1000","-AutoConnect","1","-ExitOnError","1","-CommandFile","session.jlink"},
        {},bytes};
    const QByteArray size="0x"+QByteArray::number(bytes.size(),16);
    plan.commanderScript="h\nloadfile image.bin 0x08000000\nverifybin image.bin 0x08000000\nsavebin readback.bin 0x08000000 "+size+"\nexit\n";
    // The application does not register a native runner. A mocked target with
    // this capacity is not evidence of an actual chip, programmed board or UID.
    const ProbeReceipt r=run(plan);
    if(!r.finished)return err("mock-probe-timeout");
    if(r.exitCode!=0)return err("probe-command-failed");
    if(r.readback!=bytes)return err("mock-verify-failed");
    return {{"ok",true},{"backend","simulated-jlink"},{"bytes",bytes.size()},{"readbackSha256",sha(r.readback)}};
}
QVariantMap receiveWith(const ClassicCanFrame &f,const CanInject &receive){
    if(!receive||f.id>(f.extended?0x1fffffffU:0x7ffU)||!f.bitrate||f.bitrate>1000000||f.bytes.size()>8)return err("invalid-classic-can-data");
    auto r=receive(f);if(r.value("ok").toBool()){
        r["id"]=f.id;r["extended"]=f.extended;r["bitrate"]=f.bitrate;r["payload"]=QString::fromLatin1(f.bytes.toHex().toUpper());if(!r.contains("adapter"))r["adapter"]="classic-can";}
    return r;
}
bool TelnetDecoder::feed(const QByteArray &chunk){
    constexpr uchar IAC=255,DO=253,DONT=254,WILL=251,WONT=252,SB=250,SE=240;
    if(failed||chunk.size()>65536-budget){failed=true;return false;}budget+=chunk.size();
    for(const uchar b:chunk){
        switch(state){
        case Normal:if(b==IAC)state=Command;else if(b=='\r')state=CR;else output+=char(b);break;
        case CR:if(b=='\n')output+='\n';else if(b==0)output+='\r';else{failed=true;return false;}state=Normal;break;
        case Command:
            if(b==IAC){output+=char(IAC);state=Normal;}
            else if(b==DO||b==DONT||b==WILL||b==WONT){optionVerb=b;state=Option;}
            else if(b==SB)state=Sub;else state=Normal;break;
        case Option:if(optionVerb==DO||optionVerb==WILL){reply+=char(IAC);reply+=char(optionVerb==DO?WONT:DONT);reply+=char(b);}state=Normal;break;
        case Sub:if(b==IAC)state=SubIac;break;
        case SubIac:state=b==SE?Normal:Sub;break;
        }
    }
    return true;
}
bool TelnetDecoder::complete()const{return !failed&&state==Normal;}
QByteArray nvtLines(const QStringList &lines){
    QByteArray out;for(const auto &s:lines){const auto b=s.toUtf8();for(char v:b){if(v==char(255))out+=v;if(v=='\r')out.append("\r\0",2);else if(v=='\n')out+="\r\n";else out+=v;}out+="\r\n";}return out;
}
QByteArray readOnlyCommand(const QString &line){
    static const QStringList permitted={"id","status","links","caps","help","events"};
    return permitted.contains(line)?line.toLatin1()+"\r\n":QByteArray{};
}
}
