#include "sim_endpoint.h"
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include <limits.h>
static uint8_t encoded[FSP_IMAGE_LIMIT]; /* single native_sim session */
static int nibble(char c){if(c>='0'&&c<='9')return c-'0';if(c>='a'&&c<='f')return c-'a'+10;if(c>='A'&&c<='F')return c-'A'+10;return -1;}
static bool number(const char *s,uint32_t lim,uint32_t *n){
    if(!s||!*s)return false;
    uint32_t v=0;
    do{if(*s<'0'||*s>'9')return false;const unsigned x=(unsigned)(*s-'0');if(x>lim||v>(lim-x)/10)return false;v=v*10+x;}while(*++s);
    *n=v;return true;
}
static bool value(const char *s,int32_t *out){
    if(!s)return false;
    bool neg=*s=='-';uint32_t v=0;if(!number(neg?s+1:s,1000000,&v))return false;
    *out=neg?-(int32_t)v:(int32_t)v;return true;
}
static void result(fsd_result r,fs_sim_emit emit){
    static const char *const msg[]={"OK","ERR image","ERR no-profile","ERR input","ERR time","ERR duplicate","ERR active","ERR graph-conflict","ERR empty","ERR capability"};
    emit((unsigned)r<sizeof msg/sizeof *msg?msg[r]:"ERR state");
}
bool fs_sim_dispatch(fsd_device *d,char *line,fs_sim_emit out){
    char *w[3]={0};unsigned n=0;char *p=line;char buf[110];
    while(*p){while(*p==' ')++p;if(!*p)break;if(n==3){out("ERR syntax");return true;}w[n++]=p;while(*p&&*p!=' ')++p;if(*p)*p++=0;}
    if(!n){out("ERR syntax");return true;}
    if(!strcmp(w[0],"end")&&n==1){out("BYE");return false;}
    if(!strcmp(w[0],"id")&&n==1){out("ID FSSIM/1 chip=simulated uid=unavailable io=memory commands=install,sample,offline,tick,status");return true;}
    if(!strcmp(w[0],"caps")&&n==1){out("CAPS virtual-board/1 analog=AI1..32,CAN.A1..16 digital=DI1..32,CAN.D1..16 DO1..8=60000ms DO9..16=10000ms");out("OK");return true;}
    if(!strcmp(w[0],"install")&&n==2){
        size_t k=strlen(w[1]);if(!k||k%2||k/2>sizeof encoded){out("ERR image");return true;}
        for(size_t i=0;i<k/2;++i){int a=nibble(w[1][2*i]),b=nibble(w[1][2*i+1]);if(a<0||b<0){out("ERR image");return true;}encoded[i]=(uint8_t)(16*a+b);}
        const fsd_result r=fsd_install(d,encoded,k/2);
        if(r==FSD_OK){snprintf(buf,sizeof buf,"AUDIT profile-loaded generation=%lu",(unsigned long)d->generation);out(buf);}result(r,out);return true;
    }
    if(!strcmp(w[0],"sample")||!strcmp(w[0],"offline")){
        const bool valid=!strcmp(w[0],"sample");uint32_t idx=0;int32_t v=0;
        if(n!=(valid?3U:2U)||(valid&&!value(w[2],&v))){out("ERR syntax");return true;}
        if(!number(w[1],FSP_INPUTS-1,&idx)){
            const int mapped=fsd_find_input(d,w[1]);if(mapped<0){out("ERR unmapped");return true;}idx=(unsigned)mapped;
        }
        result(fsd_sample(d,idx,valid,v),out);return true;
    }
    if(!strcmp(w[0],"tick")&&n==2){
        uint32_t now=0,stale=0;fsp_events events;if(!number(w[1],UINT32_MAX,&now)){out("ERR time");return true;}
        fsd_result r=fsd_advance(d,now,&events,&stale);
        if((r==FSD_OK||r==FSD_GRAPH)&&d->scan_gap)out("AUDIT scan-gap prior-samples=unknown continuous-windows=reset");
        for(unsigned i=0;i<FSP_INPUTS;++i)if(stale&(UINT32_C(1)<<i)){snprintf(buf,sizeof buf,"AUDIT stale time=%lu input=%u",(unsigned long)now,i);out(buf);}
        for(unsigned i=0;i<events.count;++i){
            snprintf(buf,sizeof buf,"AUDIT %s time=%lu index=%u",events.data[i].expired?"expired":"action",
                 (unsigned long)now,(unsigned)events.data[i].index);out(buf);
        }
        const fsp_profile *g=fsd_active(d);
        for(unsigned i=0;g&&i<events.count;++i){
            const unsigned j=events.data[i].index;
            if(events.data[i].expired){snprintf(buf,sizeof buf,"OUTPUT-END physical=%s",g->output_pin[j]);out(buf);continue;}
            const fsp_action *action=&g->p.act[j];
            if(action->op==FSP_PULSE){snprintf(buf,sizeof buf,"OUTPUT-START physical=%s durationMs=%lu",g->output_pin[action->target],(unsigned long)action->duration_ms);out(buf);}
            else if(action->op==FSP_STOP){snprintf(buf,sizeof buf,"OUTPUT-STOP physical=%s",g->output_pin[action->target]);out(buf);}
            else if(action->op==FSP_ALARM||action->op==FSP_CUSTOM_LOG){
                snprintf(buf,sizeof buf,"%s code=%s",action->op==FSP_ALARM?"ALARM":"CUSTOM",g->annotation[j]);out(buf);}
        }
        if(r==FSD_GRAPH)out("AUDIT conflict new-actions=rejected expirations=committed");
        result(r,out);return true;
    }
    if(!strcmp(w[0],"status")&&n==1){
        const fsp_profile *g=fsd_active(d);if(!g){result(FSD_NO_PROFILE,out);return true;}
        snprintf(buf,sizeof buf,"STATUS generation=%lu time=%lu scanMs=%u",(unsigned long)d->generation,(unsigned long)d->state.last_ms,g->scan_ms);out(buf);
        for(unsigned i=0;i<g->p.inputs;++i){if(d->samples[i].valid)snprintf(buf,sizeof buf,"INPUT %u value=%ld",i,(long)d->samples[i].value);
            else snprintf(buf,sizeof buf,"INPUT %u unknown",i);
            out(buf);}
        for(unsigned i=0;i<g->p.outputs;++i){snprintf(buf,sizeof buf,"OUTPUT %u command=%u",i,(unsigned)d->state.outputs[i]);out(buf);}
        for(unsigned i=0;i<g->p.flags;++i){snprintf(buf,sizeof buf,"FLAG %u value=%u",i,(unsigned)d->state.flags[i]);out(buf);}
        out("OK");return true;
    }
    out("ERR unsupported");return true;
}
