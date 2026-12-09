#include "link.h"
#include <string.h>
static uint32_t get(const uint8_t *b){return (uint32_t)b[0]|(uint32_t)b[1]<<8|(uint32_t)b[2]<<16|(uint32_t)b[3]<<24;}
static void put(uint8_t *b,uint32_t v){for(unsigned i=0;i<4;++i)b[i]=(uint8_t)(v>>(i*8));}
static bool unicast(uint32_t v){const unsigned prefix=v>>24;return prefix&&prefix!=127&&prefix<224;}
static bool address(uint32_t ip,uint32_t mask){const uint32_t h=~mask;return mask&&!(h&(h+1))&&h>=3&&unicast(ip)&&(ip&h)&&(ip&h)!=h;}
bool fsc_valid(const fsc_config *c){
    if(!c||c->allowed>FSC_ALLOW||(c->can_rate!=125000&&c->can_rate!=250000&&c->can_rate!=500000&&c->can_rate!=1000000))return false;
    if(c->dhcp){if(c->ip||c->mask||c->gateway)return false;}
    else if(!address(c->ip,c->mask)||(c->gateway&&(!address(c->gateway,c->mask)||c->gateway==c->ip||((c->ip^c->gateway)&c->mask))))return false;
    for(unsigned i=0;i<c->allowed;++i){const uint32_t k=c->allow[i];if((k&0x7fffffffU)>((k&0x80000000U)?0x1fffffffU:0x7ffU))return false;
        for(unsigned j=0;j<i;++j)if(c->allow[j]==k)return false;}
    if(c->mapped>FSC_MAP)return false;
    for(unsigned i=0;i<c->mapped;++i){
        const fsc_binding *r=&c->bindings[i];
        const unsigned max=r->stream==3?32:8;
        if(!r->stream||r->stream>3||r->input>=FSP_INPUTS||r->codec>9||r->offset>=max||(r->codec==1&&r->offset+1U>=max))return false;
        if(r->stream==3){if(r->address<1||r->address>247)return false;}
        else if(!fsc_can(c,r->address,r->stream==2,c->can_rate))return false;
        for(unsigned j=0;j<i;++j)if(c->bindings[j].input==r->input)return false;
    }
    const uint32_t b=c->baud;return (b==1200||b==2400||b==4800||b==9600||b==19200||b==38400||b==57600||b==115200)&&
        (c->bits==7||c->bits==8)&&c->parity<=2&&(c->stop==1||c->stop==2);
}
size_t fsc_encode(const uint8_t *g,size_t gn,const fsc_config *c,uint8_t *o,size_t cap){
    if(!g||!gn||gn>FSP_IMAGE_LIMIT||!fsc_valid(c)||!o)return 0;
    const size_t n=36+gn+4*c->allowed+(c->mapped?1U+8U*c->mapped:0U);if(n>FSC_LIMIT||n>cap)return 0;
    memcpy(o,"FSC1",4);o[4]=c->mapped?2:1;o[5]=(uint8_t)gn;o[6]=(uint8_t)(gn>>8);memcpy(o+7,g,gn);size_t x=7+gn;
    o[x++]=c->dhcp;put(o+x,c->ip);x+=4;put(o+x,c->mask);x+=4;put(o+x,c->gateway);x+=4;put(o+x,c->can_rate);x+=4;o[x++]=c->allowed;
    for(unsigned i=0;i<c->allowed;++i){put(o+x,c->allow[i]);x+=4;}put(o+x,c->baud);x+=4;
    o[x++]=c->bits;o[x++]=c->parity;o[x++]=c->stop;
    if(c->mapped){o[x++]=c->mapped;for(unsigned i=0;i<c->mapped;++i){const fsc_binding *r=&c->bindings[i];o[x++]=r->stream;o[x++]=r->input;o[x++]=r->offset;o[x++]=r->codec;put(o+x,r->address);x+=4;}}
    put(o+x,fsp_crc32(o,x));return x+4;
}
void fsc_init(fsc_station *s){if(s)memset(s,0,sizeof *s);}
struct policy_adapter {fsc_deployment_policy allow;const fsc_config *links;const void *context;};
static bool apply_policy(const fsp_profile *g,const void *data){
    const struct policy_adapter *p=data;return p->allow(g,p->links,p->context);
}
fsd_result fsc_apply(fsc_station *s,const uint8_t *buf,size_t n,fsc_effect effect){
    return fsc_apply_for(s,buf,n,effect,NULL,NULL);
}
fsd_result fsc_apply_for(fsc_station *s,const uint8_t *buf,size_t n,fsc_effect effect,fsc_deployment_policy allow,const void *context){
    if(!s||!buf||n<37||n>FSC_LIMIT||memcmp(buf,"FSC1",4)||(buf[4]!=1&&buf[4]!=2)||get(buf+n-4)!=fsp_crc32(buf,n-4))return FSD_BAD_IMAGE;
    size_t gn=(size_t)buf[5]+((size_t)buf[6]<<8);if(!gn||gn>FSP_IMAGE_LIMIT||gn+36>n)return FSD_BAD_IMAGE;
    const size_t graph_at=7;size_t x=7+gn;fsc_config c={0};if(buf[x]>1)return FSD_BAD_IMAGE;c.dhcp=buf[x++]!=0;
    c.ip=get(buf+x);x+=4;c.mask=get(buf+x);x+=4;c.gateway=get(buf+x);x+=4;c.can_rate=get(buf+x);x+=4;c.allowed=buf[x++];
    if(c.allowed>FSC_ALLOW||36+gn+4*c.allowed>n)return FSD_BAD_IMAGE;
    for(unsigned i=0;i<c.allowed;++i){c.allow[i]=get(buf+x);x+=4;}
    c.baud=get(buf+x);x+=4;c.bits=buf[x++];c.parity=buf[x++];c.stop=buf[x++];
    if(buf[4]==2){
        if(x>=n-4)return FSD_BAD_IMAGE;
        c.mapped=buf[x++];if(!c.mapped||c.mapped>FSC_MAP||n-4-x!=8U*c.mapped)return FSD_BAD_IMAGE;
        for(unsigned i=0;i<c.mapped;++i){fsc_binding *r=&c.bindings[i];r->stream=buf[x++];r->input=buf[x++];r->offset=buf[x++];r->codec=buf[x++];r->address=get(buf+x);x+=4;}
    }
    if(x!=n-4||!fsc_valid(&c))return FSD_BAD_IMAGE;
    if(c.mapped){
        // Decode into the inactive bank, not a large MCU stack temporary. An
        // invalid cross-reference must never replace the active configuration.
        fsp_profile *g=&s->board.bank[s->board.slot^1U];
        if(!fsp_decode(g,buf+graph_at,gn))return FSD_BAD_IMAGE;
        for(unsigned i=0;i<c.mapped;++i){const fsc_binding *r=&c.bindings[i];
            if(r->input>=g->p.inputs||g->binary[r->input]!=(r->codec>=2))return FSD_BAD_IMAGE;}
    }
    if(effect==FSC_TIMEOUT)return FSD_TIMEOUT;
    if(effect==FSC_INTERRUPTED)return FSD_INTERRUPTED;
    if(effect!=FSC_APPLY)return FSD_BAD_IMAGE;
    const struct policy_adapter p={allow,&c,context};
    const fsd_result r=fsd_install_for(&s->board,buf+graph_at,gn,allow?apply_policy:NULL,&p);if(r!=FSD_OK)return r;
    s->links=c;s->commissioned=true;s->lease_valid=c.dhcp;s->received=false;s->digest=get(buf+n-4);memmove(s->saved,buf,n);s->saved_len=n;return FSD_OK;
}
bool fsc_can(const fsc_config *c,uint32_t id,bool ext,uint32_t rate){
    if(!c||rate!=c->can_rate||id>(ext?0x1fffffffU:0x7ffU))return false;
    const uint32_t k=id|(ext?0x80000000U:0);for(unsigned i=0;i<c->allowed;++i)if(c->allow[i]==k)return true;return false;
}
bool fsc_serial(const fsc_config *c,uint32_t b,unsigned bits,unsigned parity,unsigned stop){
    return c&&c->baud==b&&c->bits==bits&&c->parity==parity&&c->stop==stop;
}
bool fsc_peer(const fsc_config *c,uint32_t local,uint32_t peer){
    if(!c)return false;
    /* Fixed virtual DHCP server supplies a documentation-only lease, not a real assignment. */
    const uint32_t ip=c->dhcp?0xc0000202U:c->ip,mask=c->dhcp?0xffffff00U:c->mask;
    return ip==local&&ip!=peer&&address(peer,mask)&&!((ip^peer)&mask);
}

fsd_result fsc_decode_frame(fsc_station *s,unsigned stream,uint32_t address,const uint8_t *data,size_t n,unsigned *count){
    if(count)*count=0;
    if(!s||!s->commissioned||!count||!data||stream<1||stream>3||n>(stream==3?32U:8U))return FSD_INPUT;
    const fsc_config *config=&s->links;
    int32_t decoded[FSC_MAP];bool matched[FSC_MAP]={0};
    for(unsigned i=0;i<config->mapped;++i){
        const fsc_binding *b=&config->bindings[i];if(b->stream!=stream||b->address!=address)continue;
        if(b->offset>=n||(b->codec==1&&b->offset+1U>=n))return FSD_INPUT;
        if(s->board.staged[b->input])return FSD_DUPLICATE;
        const unsigned first=data[b->offset];
        if(b->codec==0)decoded[i]=(int32_t)first;
        else if(b->codec==1){const unsigned v=first|((unsigned)data[b->offset+1]<<8);decoded[i]=v<=32767?(int32_t)v:(int32_t)v-65536;}
        else decoded[i]=(int32_t)((first>>(b->codec-2))&1U);
        matched[i]=true;
    }
    for(unsigned i=0;i<config->mapped;++i)if(matched[i]){
        const unsigned idx=config->bindings[i].input;
        s->board.pending[idx]=(fsp_input){true,decoded[i]};s->board.staged[idx]=true;++*count;
    }
    return FSD_OK;
}
