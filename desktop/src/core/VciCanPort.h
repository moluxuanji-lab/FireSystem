#pragma once
#include "MaintenanceAdapters.h"
#include <memory>
namespace FireSystem::Maintenance {
// Device/capability inventory is provided by a trusted driver. The classic VCI
// API does not provide a universal plug-and-play enumerator; do not discover by
// opening every index. GUI supplies a registered simulated descriptor.
struct VciDevice {QString name;unsigned type=4,index=0,channels=2;};
struct VciOps{
    std::function<QVariantList()> inventory;
    std::function<bool(unsigned,unsigned)> open,close;
    std::function<bool(unsigned,unsigned,unsigned,quint8,quint8)> init;
    std::function<bool(unsigned,unsigned,unsigned)> start,reset;
    CanInject transfer;
    std::function<QVariantMap()> receive;
};
class VciCanPort {
public:
    explicit VciCanPort(VciOps ops):ops(std::move(ops)){}
    ~VciCanPort(){close();}
    VciCanPort(const VciCanPort&)=delete;
    VciCanPort& operator=(const VciCanPort&)=delete;
    QVariantMap enumerate()const;
    QVariantMap enable(unsigned slot,unsigned channel,unsigned bitrate);
    QVariantMap send(const ClassicCanFrame &f);
    QVariantMap read();
    void close();
    bool running()const{return active;}
    unsigned bitrate()const{return rate;}
private:
    VciOps ops;unsigned type=0,index=0,ch=0,rate=0;bool opened=false,active=false;
};
}
