#include "sim_endpoint.h"
#include <stdio.h>
#include <string.h>
#include <stdint.h>
#include <limits.h>
extern bool fs_board_uid(char *out,size_t cap);
static uint8_t encoded[FSC_LIMIT]; /* single native_sim session */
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
    static const char *const msg[]={"OK","ERR image","ERR no-profile","ERR input","ERR time","ERR duplicate","ERR active","ERR graph-conflict","ERR empty","ERR capability","ERR timeout","ERR interrupted"};
    emit((unsigned)r<sizeof msg/sizeof *msg?msg[r]:"ERR state");
}
/* The simulated station owns scan timing and decisions. One bounded run can
 * proceed autonomously after a single command while the desktop is absent. */
static fsd_result advance(fsd_device *d,uint32_t now,bool stamp,fs_sim_emit out){
    uint32_t stale=0;fsp_events events;char buf[110];
    fsd_result r=fsd_advance(d,now,&events,&stale);
        if(stamp&&events.count){snprintf(buf,sizeof buf,"SCAN time=%lu",(unsigned long)now);out(buf);}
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
                snprintf(buf,sizeof buf,"%s code=%s",action->op==FSP_ALARM?"ALARM":"CUSTOM",g->annotation[j]);out(buf);
                if(action->op==FSP_CUSTOM_LOG){
                    if(g->note[j][0]){snprintf(buf,sizeof buf,"NOTE %s",g->note[j]);out(buf);}
                    if(g->capture[j]){unsigned ix=g->capture[j]-1;const fsp_input sample=d->samples[ix];
                        if(sample.valid)snprintf(buf,sizeof buf,"CONTEXT pin=%s value=%ld",g->input_pin[ix],(long)sample.value);
                        else {snprintf(buf,sizeof buf,"CONTEXT pin=%s unknown",g->input_pin[ix]);}
                        out(buf);}
                }}
        }
        if(r==FSD_GRAPH)out("AUDIT conflict new-actions=rejected expirations=committed");
    return r;
}
bool fs_sim_dispatch(fsc_station *station,char *line,fs_sim_emit out){
    return fs_sim_dispatch_factory(station,line,out,(fs_sim_factory){0});
}
bool fs_sim_dispatch_factory(fsc_station *station,char *line,fs_sim_emit out,fs_sim_factory factory){
    fsd_device *d=&station->board;char *w[7]={0};unsigned n=0;char *p=line;char buf[110];
    while(*p){while(*p==' ')++p;if(!*p)break;if(n==7){out("ERR syntax");return true;}w[n++]=p;while(*p&&*p!=' ')++p;if(*p)*p++=0;}
    if(!n){out("ERR syntax");return true;}
    if(!strcmp(w[0],"end")&&n==1){out("BYE");return false;}
    if(!strcmp(w[0],"id")&&n==1){char uid[65];fs_board_uid(uid,sizeof uid);snprintf(buf,sizeof buf,"ID FSSIM/1 chip=simulated uid=%s io=memory",uid);out(buf);return true;}
    if(!strcmp(w[0],"caps")&&n==1){out("CAPS virtual-board/1 analog=AI1..32,CAN.A1..16 digital=DI1..32,CAN.D1..16 DO1..8=60000ms DO9..16=10000ms");out("OK");return true;}
    if(!strcmp(w[0],"restore-defaults")&&(n==1||n==2)){
        if(!station->commissioned){out("ERR no-project");return true;}
        if(!factory.bytes||!factory.size){out("ERR no-approved-factory-profile");return true;}
        fsc_effect e=FSC_APPLY;
        if(n==2){
            if(!strcmp(w[1],"timeout"))e=FSC_TIMEOUT;
            else if(!strcmp(w[1],"interrupted"))e=FSC_INTERRUPTED;
            else{out("ERR syntax");return true;}
        }
        const fsd_result r=fsc_apply(station,factory.bytes,factory.size,e);
        if(r==FSD_OK){snprintf(buf,sizeof buf,"AUDIT factory-restored generation=%lu",(unsigned long)d->generation);out(buf);}
        result(r,out);return true;
    }
    if(!strcmp(w[0],"links")&&n==1){
        if(!station->commissioned){out("ERR no-project");return true;}
        const fsc_config *c=&station->links;snprintf(buf,sizeof buf,"LINK generation=%lu digest=%08lx mode=%s ip=%08lx mask=%08lx gateway=%08lx",
            (unsigned long)d->generation,(unsigned long)station->digest,c->dhcp?"dhcp":"static",(unsigned long)c->ip,(unsigned long)c->mask,(unsigned long)c->gateway);out(buf);
        if(c->dhcp)out(station->lease_valid?"LEASE bound":"LEASE lost");
        snprintf(buf,sizeof buf,"CAN bitrate=%lu allow=%u",(unsigned long)c->can_rate,c->allowed);out(buf);
        for(unsigned i=0;i<c->allowed;++i){snprintf(buf,sizeof buf,"FILTER %s id=%lu",c->allow[i]&0x80000000U?"ext":"std",(unsigned long)(c->allow[i]&0x7fffffffU));out(buf);}
        snprintf(buf,sizeof buf,"RS485 baud=%lu bits=%u parity=%u stop=%u",(unsigned long)c->baud,c->bits,c->parity,c->stop);out(buf);out("OK");return true;
    }
    if(!strcmp(w[0],"project-read")&&n==1){
        if(!station->commissioned){out("ERR no-project");return true;}
        static const char hex[]="0123456789abcdef";
        snprintf(buf,sizeof buf,"IMAGE size=%u generation=%lu",(unsigned)station->saved_len,(unsigned long)d->generation);out(buf);
        char chunk[256];
        for(size_t pos=0;pos<station->saved_len;pos+=96){
            size_t k=station->saved_len-pos;if(k>96)k=96;
            int used=snprintf(chunk,sizeof chunk,"BYTES %u ",(unsigned)pos);
            for(size_t j=0;j<k;++j){uint8_t b=station->saved[pos+j];chunk[used++]=hex[b>>4];chunk[used++]=hex[b&15];}
            chunk[used]=0;out(chunk);
        }
        out("OK");return true;
    }
    if(!strcmp(w[0],"restart-sim")&&n==1){
        if(!station->commissioned){out("ERR no-project");return true;}
        fsd_result r=fsd_restart(d);if(r==FSD_OK){station->received=false;station->lease_valid=station->links.dhcp;}result(r,out);return true;
    }
    if(!strcmp(w[0],"can-frame")&&n==5){
        uint32_t id,rate;const bool ext=!strcmp(w[1],"ext");const char *data=w[4];
        if(!station->commissioned){out("ERR no-project");return true;}
        const size_t length=!strcmp(data,"-")?0:strlen(data);
        if((!ext&&strcmp(w[1],"std"))||!number(w[2],ext?0x1fffffffU:0x7ffU,&id)||!number(w[3],1000000,&rate)||
           length%2||length>16){out("ERR syntax");return true;}
        uint8_t bytes[8]={0};for(size_t i=0;i<length/2;++i){
            const int a=nibble(data[2*i]),b=nibble(data[2*i+1]);if(a<0||b<0){out("ERR data");return true;}bytes[i]=(uint8_t)(16*a+b);}
        if(!fsc_can(&station->links,id,ext,rate)){out("FRAME filtered");out("OK");return true;}
        unsigned mapped=0;fsd_result decoded=fsc_decode_frame(station,ext?2:1,id,bytes,length/2,&mapped);
        if(decoded!=FSD_OK){result(decoded,out);return true;}
        if(mapped){snprintf(buf,sizeof buf,"MAPPED inputs=%u",mapped);out(buf);}
        station->received=true;station->frame_id=id;station->frame_ext=ext;station->frame_len=(uint8_t)(length/2);
        memcpy(station->frame_data,bytes,sizeof bytes);out("FRAME accepted");out("OK");return true;
    }
    if(!strcmp(w[0],"can-last")&&n==1){
        if(!station->received){out("ERR no-frame");return true;}
        static const char digits[]="0123456789ABCDEF";char bytes[17]={0};
        for(unsigned i=0;i<station->frame_len;++i){bytes[2*i]=digits[station->frame_data[i]>>4];bytes[2*i+1]=digits[station->frame_data[i]&15];}
        snprintf(buf,sizeof buf,"CAN-LAST format=%s id=%lu length=%u payload=%s",station->frame_ext?"ext":"std",
            (unsigned long)station->frame_id,station->frame_len,station->frame_len?bytes:"-");out(buf);out("OK");return true;
    }
    if(!strcmp(w[0],"can-rx")&&n==4){
        uint32_t id,rate;const bool ext=!strcmp(w[1],"ext");
        if(!station->commissioned){out("ERR no-project");return true;}
        if((!ext&&strcmp(w[1],"std"))||!number(w[2],0x1fffffffU,&id)||!number(w[3],1000000,&rate)){out("ERR syntax");return true;}
        out(fsc_can(&station->links,id,ext,rate)?"FRAME accepted":"FRAME filtered");out("OK");return true;
    }
    if(!strcmp(w[0],"serial-rx")&&n==5){
        uint32_t rate,bits,parity,stop;
        if(!station->commissioned){out("ERR no-project");return true;}
        if(!number(w[1],1000000,&rate)||!number(w[2],9,&bits)||!number(w[3],2,&parity)||!number(w[4],2,&stop)){out("ERR syntax");return true;}
        out(fsc_serial(&station->links,rate,bits,parity,stop)?"SERIAL accepted":"SERIAL framing-mismatch");out("OK");return true;
    }
    if(!strcmp(w[0],"serial-frame")&&n==7){
        uint32_t rate,bits,parity,stop,address;
        if(!station->commissioned){out("ERR no-project");return true;}
        if(!number(w[1],1000000,&rate)||!number(w[2],9,&bits)||!number(w[3],2,&parity)||!number(w[4],2,&stop)||
           !number(w[5],247,&address)||!address){out("ERR syntax");return true;}
        if(!fsc_serial(&station->links,rate,bits,parity,stop)){out("SERIAL framing-mismatch");out("OK");return true;}
        const size_t len=strlen(w[6]);uint8_t payload[32];if(!len||(len&1)||len>2*sizeof payload){out("ERR data");return true;}
        for(size_t i=0;i<len/2;++i){int a=nibble(w[6][2*i]),b=nibble(w[6][2*i+1]);if(a<0||b<0){out("ERR data");return true;}payload[i]=(uint8_t)(a*16+b);}
        unsigned mapped=0;const fsd_result decoded=fsc_decode_frame(station,3,address,payload,len/2,&mapped);
        if(decoded!=FSD_OK){result(decoded,out);return true;}snprintf(buf,sizeof buf,"MAPPED inputs=%u",mapped);out(buf);out("SERIAL received");out("OK");return true;
    }
    if(!strcmp(w[0],"dhcp")&&n==2){
        if(!station->commissioned||!station->links.dhcp){out("ERR not-dhcp");return true;}
        if(!strcmp(w[1],"lose"))station->lease_valid=false;else if(!strcmp(w[1],"renew"))station->lease_valid=true;
        else{out("ERR lease-event");return true;}out(station->lease_valid?"LEASE bound":"LEASE lost");out("OK");return true;
    }
    if(!strcmp(w[0],"peer")&&n==3){
        uint32_t local,peer;if(!station->commissioned){out("ERR no-project");return true;}
        if(!number(w[1],UINT32_MAX,&local)||!number(w[2],UINT32_MAX,&peer)){out("ERR syntax");return true;}
        out((!station->links.dhcp||station->lease_valid)&&fsc_peer(&station->links,local,peer)?"PEER reachable":"PEER unreachable");out("OK");return true;
    }
    const bool project=!strcmp(w[0],"project");
    if((!strcmp(w[0],"install")&&n==2)||(project&&(n==2||n==3))){
        size_t k=strlen(w[1]);if(!k||k%2||k/2>sizeof encoded){out("ERR image");return true;}
        for(size_t i=0;i<k/2;++i){int a=nibble(w[1][2*i]),b=nibble(w[1][2*i+1]);if(a<0||b<0){out("ERR image");return true;}encoded[i]=(uint8_t)(16*a+b);}
        fsc_effect why=FSC_APPLY;
        if(n==3){if(!strcmp(w[2],"timeout"))why=FSC_TIMEOUT;else if(!strcmp(w[2],"interrupted"))why=FSC_INTERRUPTED;else{out("ERR syntax");return true;}}
        const fsd_result r=project?fsc_apply(station,encoded,k/2,why):fsd_install(d,encoded,k/2);
        if(!project&&r==FSD_OK){station->commissioned=false;station->saved_len=0;station->digest=0;}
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
    if(!strcmp(w[0],"run")&&n==2){
        uint32_t count=0;if(!number(w[1],2000,&count)||!count){out("ERR count");return true;}
        const fsp_profile *g=fsd_active(d);if(!g){out("ERR no-profile");return true;}
        for(uint32_t i=0;i<count;++i){
            uint32_t now=d->state.initialized?d->state.last_ms+g->scan_ms:0;
            const fsd_result r=advance(d,now,true,out);
            if(r!=FSD_OK){result(r,out);return true;}
        }
        snprintf(buf,sizeof buf,"RUN scans=%lu time=%lu",(unsigned long)count,(unsigned long)d->state.last_ms);out(buf);out("OK");return true;
    }
    if(!strcmp(w[0],"tick")&&n==2){
        uint32_t now=0;if(!number(w[1],UINT32_MAX,&now)){out("ERR time");return true;}
        result(advance(d,now,false,out),out);return true;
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
