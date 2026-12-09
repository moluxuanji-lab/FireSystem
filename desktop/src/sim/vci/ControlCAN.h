// Own minimal compile/link fixture, NOT the vendor SDK or a claimed ABI test.
#pragma once
#include <stdint.h>
#include <QtCore/qglobal.h>
using BYTE=uint8_t;using DWORD=uint32_t;
struct VCI_INIT_CONFIG{DWORD AccCode,AccMask,Reserved;BYTE Filter,Timing0,Timing1,Mode;};
struct VCI_CAN_OBJ{DWORD ID,TimeStamp;BYTE TimeFlag,SendType,RemoteFlag,ExternFlag,DataLen,Data[8],Reserved[3];};
extern "C" {
Q_DECL_EXPORT DWORD VCI_OpenDevice(DWORD,DWORD,DWORD);
Q_DECL_EXPORT DWORD VCI_CloseDevice(DWORD,DWORD);
Q_DECL_EXPORT DWORD VCI_InitCAN(DWORD,DWORD,DWORD,VCI_INIT_CONFIG*);
Q_DECL_EXPORT DWORD VCI_StartCAN(DWORD,DWORD,DWORD);
Q_DECL_EXPORT DWORD VCI_ResetCAN(DWORD,DWORD,DWORD);
Q_DECL_EXPORT DWORD VCI_Receive(DWORD,DWORD,DWORD,VCI_CAN_OBJ*,DWORD,int);
Q_DECL_EXPORT DWORD VCI_Transmit(DWORD,DWORD,DWORD,VCI_CAN_OBJ*,DWORD);
}
