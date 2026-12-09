// Atomic store for only a local virtual controller. No field-board access.
#include <QByteArray>
#include <QFile>
#include <QFileInfo>
#include <QSaveFile>
#include <QtEndian>
#include <cstdio>
#include <cstring>
extern "C" {
#include "sim_endpoint.h"
}
namespace {
fsc_station station,previous;
QString path,factoryPath;
QByteArray pending,factoryBytes;
void stream(const char *s){puts(s);fflush(stdout);}
void collect(const char *s){pending.append(s);pending.append('\n');}
QByteArray readPayload(const QString &file,qsizetype cap){
    QFile f(file);if(!f.open(QIODevice::ReadOnly)||f.size()<1||f.size()>cap)return {};
    auto data=f.read(cap+1);return data.size()<=cap&&f.error()==QFile::NoError?data:QByteArray{};
}
bool readStore(){
    if(path.isEmpty()||!QFileInfo::exists(path))return true;
    auto bytes=readPayload(path,FSC_LIMIT+12);
    if(bytes.isEmpty())return false;
    quint32 rev=1; // legacy offline state was only the FSC payload
    if(bytes.startsWith("FSS2")){
        if(bytes.size()<13)return false;
        rev=qFromLittleEndian<quint32>(bytes.constData()+4);
        const auto crc=qFromLittleEndian<quint32>(bytes.constData()+bytes.size()-4);
        if(!rev||crc!=fsp_crc32((const uint8_t*)bytes.constData(),bytes.size()-4))return false;
        bytes=bytes.mid(8,bytes.size()-12);
    }
    if(fsc_apply(&station,(const uint8_t*)bytes.constData(),bytes.size(),FSC_APPLY)!=FSD_OK)return false;
    station.board.generation=rev;return true;
}
bool persistStore(){
    QByteArray bytes(8,0);std::memcpy(bytes.data(),"FSS2",4);
    qToLittleEndian<quint32>(station.board.generation,bytes.data()+4);
    bytes.append((const char*)station.saved,station.saved_len);
    const auto crc=fsp_crc32((const uint8_t*)bytes.constData(),bytes.size());
    bytes.append(QByteArray(4,0));qToLittleEndian<quint32>(crc,bytes.data()+bytes.size()-4);
    QSaveFile file(path);file.setDirectWriteFallback(false);
    return file.open(QIODevice::WriteOnly)&&file.write(bytes)==bytes.size()&&file.commit();
}
}
int main(int argc,char **argv){
    if(argc<1||argc>5||argc%2==0)return 2;
    for(int i=1;i<argc;i+=2){
        auto *target=!strcmp(argv[i],"--offline-state")?&path:!strcmp(argv[i],"--factory")?&factoryPath:nullptr;
        const QString name=QString::fromLocal8Bit(argv[i+1]);
        if(!target||!target->isEmpty()||!QFileInfo(name).isAbsolute())return 2;
        *target=name;
    }
    fsc_init(&station);if(!readStore())return 3;
    if(!factoryPath.isEmpty()){
        factoryBytes=readPayload(factoryPath,FSC_LIMIT);
        if(fsc_apply(&previous,(const uint8_t*)factoryBytes.constData(),factoryBytes.size(),FSC_APPLY)!=FSD_OK)return 4;
    }
    const fs_sim_factory factory{(const uint8_t*)factoryBytes.constData(),size_t(factoryBytes.size())};
    stream("READY FSSIM/1 backend=portable-memory physical=0 uid=unavailable");
    char line[FSC_LIMIT*2+48];for(;;){
        int c;unsigned at=0;bool overflow=false;
        while((c=getchar())!=EOF&&c!='\n'){if(c=='\r')continue;if(!c||at+1>=sizeof line)overflow=true;else line[at++]=(char)c;}
        if(c==EOF&&!at&&!overflow)break;line[at]=0;if(overflow){stream("ERR frame");continue;}
        const bool project=!strncmp(line,"project ",8),restore=!strcmp(line,"restore-defaults")||!strncmp(line,"restore-defaults ",17);
        char *opt=project?strchr(line+8,' '):restore?strchr(line,' '):nullptr;
        const bool drop=opt&&!strcmp(opt," drop-sim-ack");if(drop)*opt=0;
        if(!(project||restore)||(path.isEmpty()&&!drop)){if(!fs_sim_dispatch_factory(&station,line,stream,factory))break;continue;}
        previous=station;pending.clear();fs_sim_dispatch_factory(&station,line,collect,factory);
        if(pending.endsWith("OK\n")&&!path.isEmpty()&&!persistStore()){
            station=previous;stream("ERR simulated-storage-commit");continue;
        }
        if(drop&&pending.endsWith("OK\n"))return 0;
        fwrite(pending.constData(),1,pending.size(),stdout);fflush(stdout);
    }
    return 0;
}
