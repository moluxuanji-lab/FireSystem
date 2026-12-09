// Optional application provider built against the operator's licensed classic
// ControlCAN SDK. No library load or hardware discovery occurs on startup.
#if !defined(FIRESYSTEM_VCI_FIXTURE)
#include <windows.h>
#endif
#include <ControlCAN.h>
#include "ZlgControlCan.h"
#include <QLibrary>
#include <QFileInfo>
#include <cstring>
namespace FireSystem::Maintenance {
VciOps bindClassicUsbCanII(const QString &absoluteSdkPath,unsigned approvedIndex){
    if(!QFileInfo(absoluteSdkPath).isAbsolute()||!QFileInfo(absoluteSdkPath).isFile())return {};
    auto lib=std::make_shared<QLibrary>(absoluteSdkPath);
    if(!lib->load())return {};
#define VCI_FN(name) auto name=reinterpret_cast<decltype(&::name)>(lib->resolve(#name));if(!name)return {};
    VCI_FN(VCI_OpenDevice) VCI_FN(VCI_CloseDevice) VCI_FN(VCI_InitCAN) VCI_FN(VCI_StartCAN) VCI_FN(VCI_ResetCAN) VCI_FN(VCI_Receive) VCI_FN(VCI_Transmit)
#undef VCI_FN
    struct Session{unsigned type=4,index=0,channel=0;};auto s=std::make_shared<Session>();s->index=approvedIndex;
    VciOps v;
    v.inventory=[approvedIndex]{return QVariantList{QVariantMap{{"type",4u},{"index",approvedIndex},{"channels",2u},{"name","Configured USBCAN-II (presence not yet tested)"}}};};
    v.open=[=](unsigned t,unsigned i){(void)lib;return VCI_OpenDevice(t,i,0)==1;};
    v.close=[=](unsigned t,unsigned i){(void)lib;return VCI_CloseDevice(t,i)==1;};
    v.init=[=](unsigned t,unsigned i,unsigned c,quint8 t0,quint8 t1){(void)lib;VCI_INIT_CONFIG cfg{};cfg.AccMask=0xffffffffu;cfg.Filter=1;cfg.Timing0=t0;cfg.Timing1=t1;
        s->type=t;s->index=i;s->channel=c;return VCI_InitCAN(t,i,c,&cfg)==1;};
    v.start=[=](unsigned t,unsigned i,unsigned c){(void)lib;return VCI_StartCAN(t,i,c)==1;};
    v.reset=[=](unsigned t,unsigned i,unsigned c){(void)lib;return VCI_ResetCAN(t,i,c)==1;};
    v.transfer=[=](const ClassicCanFrame &frame){(void)lib;VCI_CAN_OBJ out{};out.ID=frame.id;out.ExternFlag=frame.extended;out.DataLen=static_cast<BYTE>(frame.bytes.size());
        if(out.DataLen)std::memcpy(out.Data,frame.bytes.constData(),out.DataLen);
        const bool sent=VCI_Transmit(s->type,s->index,s->channel,&out,1)==1;
        return QVariantMap{{"ok",sent},{"driverQueued",sent},{"error",sent?"":"zlg-transmit-failed"}};};
    v.receive=[=]{(void)lib;VCI_CAN_OBJ in{};auto n=VCI_Receive(s->type,s->index,s->channel,&in,1,10);
        if(n!=1||in.DataLen>8)return QVariantMap{{"ok",false},{"error",n==0?"zlg-no-frame":"zlg-receive-failed"}};
        return QVariantMap{{"ok",true},{"extended",bool(in.ExternFlag)},{"remote",bool(in.RemoteFlag)},{"id",quint32(in.ID)},
            {"payload",QString::fromLatin1(QByteArray(reinterpret_cast<const char*>(in.Data),in.DataLen).toHex())}};};
    return v;
}
}
