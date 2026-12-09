#include "identity.h"
#include <string.h>
bool fs_uid_format(fs_read_uid_fn read_uid,char *out,size_t cap)
{
    static const char hex[]="0123456789abcdef";
    uint8_t raw[32]={0};
    if(!out||!cap)return false;
    out[0]=0;
    const int n=read_uid?read_uid(raw,sizeof raw):0;
    if(n<=0||(size_t)n>sizeof raw||2U*(size_t)n+1>cap){
        if(cap>=sizeof("unavailable"))memcpy(out,"unavailable",sizeof("unavailable"));
        return false;
    }
    for(size_t i=0;i<(size_t)n;++i){out[2*i]=hex[raw[i]>>4];out[2*i+1]=hex[raw[i]&15];}
    out[2*n]=0;return true;
}
