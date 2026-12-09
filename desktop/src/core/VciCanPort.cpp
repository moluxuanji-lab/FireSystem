#include "VciCanPort.h"
namespace FireSystem::Maintenance {
namespace {
QVariantMap err(QString s){return {{"ok",false},{"error",s}};}
}
QVariantMap VciCanPort::enumerate()const{
    if(!ops.inventory||!ops.open||!ops.close||!ops.init||!ops.start||!ops.reset||!ops.transfer||!ops.receive)
        return err("zlg-driver-unavailable");
    const auto devices=ops.inventory();return {{"ok",true},{"devices",devices},{"lines",QStringList{QString("Classic VCI: %1 registered device(s)").arg(devices.size())}}};
}
void VciCanPort::close(){
    if(active)ops.reset(type,index,ch);
    if(opened)ops.close(type,index);
    active=false;opened=false;rate=0;
}
QVariantMap VciCanPort::enable(unsigned slot,unsigned channel,unsigned requested){
    if(active)return err("zlg-channel-already-open");
    const auto catalog=enumerate();if(!catalog["ok"].toBool())return catalog;
    const auto list=catalog["devices"].toList();if(slot>=unsigned(list.size()))return err("zlg-device-not-found");
    const auto d=list[int(slot)].toMap();if(channel>=d["channels"].toUInt()||d["type"].toUInt()!=4)return err("zlg-channel-unavailable");
    quint8 t0=0,t1=0x1c;switch(requested){case 125000:t0=3;break;case 250000:t0=1;break;case 500000:break;case 1000000:t1=0x14;break;default:return err("zlg-rate-unsupported");}
    type=d["type"].toUInt();index=d["index"].toUInt();ch=channel;
    if(!ops.open(type,index))return err("zlg-open-failed");
    opened=true;if(!ops.init(type,index,ch,t0,t1)||!ops.start(type,index,ch)){close();return err("zlg-channel-start-failed");}
    rate=requested;active=true;return {{"ok",true},{"lines",QStringList{QString("CAN%1 OPEN %2 bit/s").arg(ch).arg(rate)}}};
}
QVariantMap VciCanPort::send(const ClassicCanFrame &f){
    if(!active)return err("zlg-channel-closed");if(f.bitrate!=rate)return err("zlg-channel-rate-mismatch");
    return receiveWith(f,ops.transfer);
}
QVariantMap VciCanPort::read(){return active?ops.receive():err("zlg-channel-closed");}
}
