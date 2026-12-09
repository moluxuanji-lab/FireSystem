// Disk-backed nonvolatile *simulator* only. No board storage or GPIO. Receipts
// for full-project installs are withheld until the atomic file commit succeeds.
#include <QByteArray>
#include <QFile>
#include <QFileInfo>
#include <QSaveFile>
#include <cstdio>
#include <cstring>
extern "C" {
#include "sim_endpoint.h"
}
namespace{
fsc_station station,previous;
QString path;
QByteArray pending;
void stream(const char *s){puts(s);fflush(stdout);}
void collect(const char *s){pending.append(s);pending.append('\n');}
}
int main(int argc,char **argv){
    if(argc!=1&&(argc!=3||strcmp(argv[1],"--offline-state")||!QFileInfo(QString::fromLocal8Bit(argv[2])).isAbsolute()))return 2;
    if(argc==3)path=QString::fromLocal8Bit(argv[2]);fsc_init(&station);
    if(!path.isEmpty()&&QFileInfo::exists(path)){
        QFile f(path);if(!f.open(QIODevice::ReadOnly)||f.size()<1||f.size()>FSC_LIMIT)return 3;
        const auto b=f.readAll();if(fsc_apply(&station,(const uint8_t*)b.constData(),b.size(),FSC_APPLY)!=FSD_OK)return 4;
    }
    stream("READY FSSIM/1 backend=portable-memory physical=0 uid=unavailable");
    char line[FSC_LIMIT*2+48];for(;;){
        int c;unsigned at=0;bool overflow=false;
        while((c=getchar())!=EOF&&c!='\n'){if(c=='\r')continue;if(!c||at+1>=sizeof line)overflow=true;else line[at++]=(char)c;}
        if(c==EOF&&!at&&!overflow)break;line[at]=0;if(overflow){stream("ERR frame");continue;}
        const bool project=!strncmp(line,"project ",8);
        char *opt=project?strchr(line+8,' '):nullptr;
        const bool drop=opt&&!strcmp(opt," drop-sim-ack");
        if(drop)*opt=0;
        const bool install=project&&(!path.isEmpty()||drop);
        if(!install){if(!fs_sim_dispatch(&station,line,stream))break;continue;}
        previous=station;pending.clear();fs_sim_dispatch(&station,line,collect);
        if(pending.endsWith("OK\n")&&!path.isEmpty()){
            QSaveFile f(path);f.setDirectWriteFallback(false);
            if(!f.open(QIODevice::WriteOnly)||f.write((const char*)station.saved,station.saved_len)!=qint64(station.saved_len)||!f.commit()){
                station=previous;stream("ERR simulated-storage-commit");continue;}
        }
        if(drop&&pending.endsWith("OK\n"))return 0; // committed; intentionally no ACK
        fwrite(pending.constData(),1,pending.size(),stdout);fflush(stdout);
    }
    return 0;
}
