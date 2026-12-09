#include "../../src/sim/vci/ControlCAN.h"
#include <QByteArray>
static bool open=false,active=false,initialized=false,ready=false;static VCI_CAN_OBJ received{};
static bool address(DWORD t,DWORD i){return t==4&&i==7;}
extern "C" DWORD VCI_OpenDevice(DWORD t,DWORD i,DWORD unused){if(open||!address(t,i)||unused)return 0;open=true;return 1;}
extern "C" DWORD VCI_CloseDevice(DWORD t,DWORD i){if(!open||!address(t,i))return 0;open=active=initialized=ready=false;return 1;}
extern "C" DWORD VCI_InitCAN(DWORD t,DWORD i,DWORD ch,VCI_INIT_CONFIG*c){if(!open||!address(t,i)||ch!=0||!c||c->Timing0!=1||c->Timing1!=0x1c||c->AccMask!=0xffffffffu)return 0;initialized=true;return 1;}
extern "C" DWORD VCI_StartCAN(DWORD t,DWORD i,DWORD ch){if(!open||!address(t,i)||ch||!initialized)return 0;active=true;return 1;}
extern "C" DWORD VCI_ResetCAN(DWORD t,DWORD i,DWORD ch){if(!active||!address(t,i)||ch)return 0;active=false;return 1;}
extern "C" DWORD VCI_Transmit(DWORD t,DWORD i,DWORD ch,VCI_CAN_OBJ*f,DWORD n){
    if(!active||!address(t,i)||ch||!f||n!=1||f->DataLen>8)return 0;
    received=*f;received.ID^=1; // separate fixture peer replies; no TX/loopback echo
    if(received.DataLen)received.Data[0]^=0xff;ready=true;return 1;
}
extern "C" DWORD VCI_Receive(DWORD t,DWORD i,DWORD ch,VCI_CAN_OBJ*f,DWORD n,int waitMs){
    if(!active||!address(t,i)||ch||!f||n!=1||waitMs!=10)return 0xffffffffu;
    if(!ready)return 0;*f=received;ready=false;return 1;
}
