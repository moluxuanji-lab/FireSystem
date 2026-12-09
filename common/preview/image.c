#include "image.h"
#include <string.h>
#include <limits.h>

uint32_t fsp_crc32(const uint8_t *p,size_t n){
    uint32_t v=UINT32_MAX;
    for(size_t i=0;i<n;++i){v^=p[i];for(unsigned j=0;j<8;++j)v=(v>>1)^((v&1U)?0xedb88320U:0);}
    return ~v;
}
static uint32_t read32(const uint8_t *b){return (uint32_t)b[0]|(uint32_t)b[1]<<8|(uint32_t)b[2]<<16|(uint32_t)b[3]<<24;}
static void put32(uint8_t *b,uint32_t v){for(unsigned k=0;k<4;++k)b[k]=(uint8_t)(v>>(8*k));}
static size_t wire_size(const fsp_program *p){return 16U+5U*p->inputs+4U*p->outputs+p->flags+7U*p->nodes+7U*p->actions;}
static size_t sym_len(const char *s){
    for(size_t i=0;i<=FSP_SYMBOL_LEN;++i)if(!s[i])return i;
    return FSP_SYMBOL_LEN+1;
}
static bool ascii_alpha(char c){return (c>='a'&&c<='z')||(c>='A'&&c<='Z');}
static bool symbol(const char *s){
    size_t n=sym_len(s);if(!n||n>FSP_SYMBOL_LEN||!ascii_alpha(*s))return false;
    for(size_t i=1;i<n;++i){char c=s[i];if(!ascii_alpha(c)&&!(c>='0'&&c<='9')&&c!='_'&&c!='.'&&c!='-')return false;}
    return true;
}
static void add_sym(uint8_t *b,size_t *o,const char *s){
    const size_t n=sym_len(s);b[(*o)++]=(uint8_t)n;memcpy(b+*o,s,n);*o+=n;
}
static bool take_sym(char *s,const uint8_t *b,size_t *o,size_t end){
    if(*o>=end)return false;
    const size_t n=b[(*o)++];if(n>FSP_SYMBOL_LEN||n>end-*o||memchr(b+*o,0,n))return false;
    memcpy(s,b+*o,n);s[n]=0;*o+=n;return true;
}
// Bounded plain UTF-8 annotation: no control bytes, invalid, surrogate, or
// overlong encodings. Never executed or used to drive a rule.
static bool valid_note(const char *s){
    size_t len=sym_len(s);if(len>FSP_SYMBOL_LEN)return false;
    for(size_t i=0;i<len;){
        unsigned b=(unsigned char)s[i++];if(b<0x80){if(b<0x20||b==0x7f)return false;continue;}
        unsigned need=b>=0xc2&&b<=0xdf?1:b>=0xe0&&b<=0xef?2:b>=0xf0&&b<=0xf4?3:0;
        if(!need||need>len-i)return false;
        unsigned second=(unsigned char)s[i];
        if((b==0xe0&&second<0xa0)||(b==0xed&&second>=0xa0)||(b==0xf0&&second<0x90)||(b==0xf4&&second>=0x90))return false;
        while(need--){unsigned c=(unsigned char)s[i++];if((c&0xc0)!=0x80)return false;}
    }return true;
}
static bool profile_ok(const fsp_profile *g){
    if(!g||!fsp_valid(&g->p)||g->scan_ms<1||g->scan_ms>1000)return false;
    for(unsigned i=0;i<g->p.inputs;++i)if(!g->ttl[i]||g->ttl[i]>FSP_MAX_DURATION_MS)return false;
    for(unsigned i=0;i<g->p.inputs;++i){
        if(!symbol(g->input_pin[i]))return false;
        for(unsigned k=0;k<i;++k)if(!strcmp(g->input_pin[k],g->input_pin[i]))return false;
    }
    for(unsigned i=0;i<g->p.outputs;++i){
        if(!symbol(g->output_pin[i]))return false;
        for(unsigned k=0;k<i;++k)if(!strcmp(g->output_pin[k],g->output_pin[i]))return false;
        for(unsigned k=0;k<g->p.inputs;++k)if(!strcmp(g->input_pin[k],g->output_pin[i]))return false;
    }
    for(unsigned i=0;i<g->p.actions;++i){
        const unsigned op=g->p.act[i].op;const char *s=g->annotation[i];
        if(g->capture[i]>g->p.inputs||!valid_note(g->note[i])||((g->capture[i]||*g->note[i])&&op!=FSP_CUSTOM_LOG))return false;
        if(op==FSP_ALARM||op==FSP_CUSTOM_LOG){
            if(!symbol(s)||(op==FSP_CUSTOM_LOG?(strncmp(s,"USER.",5)||!s[5]):!strncmp(s,"USER.",5)))return false;
        }else if(*s)return false;
    }
    for(unsigned i=0;i<g->p.nodes;++i){
        const fsp_node *n=&g->p.expr[i];
        if((n->op==FSP_GE||n->op==FSP_EQ) && (n->argument < -1000000||n->argument>1000000||
             (g->binary[n->a]&&(n->argument<0||n->argument>1))))return false;
    }
    return true;
}
size_t fsp_encode(const fsp_profile *g,uint8_t *b,size_t cap) {
    if(!b||!profile_ok(g))return 0;
    const fsp_program *p=&g->p;size_t n=wire_size(p);
    for(unsigned i=0;i<p->inputs;++i)n+=sym_len(g->input_pin[i])+1;
    for(unsigned i=0;i<p->outputs;++i)n+=sym_len(g->output_pin[i])+1;
    for(unsigned i=0;i<p->actions;++i)n+=sym_len(g->annotation[i])+1;
    bool meta=false;for(unsigned i=0;i<p->actions;++i)if(g->capture[i]||*g->note[i])meta=true;
    if(meta)for(unsigned i=0;i<p->actions;++i)n+=2U+sym_len(g->note[i]);
    if(n>cap||n>FSP_IMAGE_LIMIT)return 0;
    memcpy(b,"FSG1",4);b[4]=meta?3:2;b[5]=(uint8_t)g->scan_ms;b[6]=(uint8_t)(g->scan_ms>>8);
    b[7]=p->inputs;b[8]=p->outputs;b[9]=p->flags;b[10]=p->nodes;b[11]=p->actions;
    size_t off=12;
    for(unsigned i=0;i<p->inputs;++i){b[off++]=g->binary[i];put32(b+off,g->ttl[i]);off+=4;}
    for(unsigned i=0;i<p->outputs;++i){put32(b+off,p->max_pulse_ms[i]);off+=4;}
    for(unsigned i=0;i<p->flags;++i)b[off++]=p->initial_flags[i];
    for(unsigned i=0;i<p->nodes;++i){const fsp_node *x=&p->expr[i];b[off++]=x->op;b[off++]=x->a;b[off++]=x->b;put32(b+off,(uint32_t)x->argument);off+=4;}
    for(unsigned i=0;i<p->actions;++i){const fsp_action *x=&p->act[i];b[off++]=x->op;b[off++]=x->when;b[off++]=x->target;put32(b+off,x->duration_ms);off+=4;}
    for(unsigned i=0;i<p->inputs;++i)add_sym(b,&off,g->input_pin[i]);
    for(unsigned i=0;i<p->outputs;++i)add_sym(b,&off,g->output_pin[i]);
    for(unsigned i=0;i<p->actions;++i)add_sym(b,&off,g->annotation[i]);
    if(meta)for(unsigned i=0;i<p->actions;++i){b[off++]=g->capture[i];add_sym(b,&off,g->note[i]);}
    put32(b+off,fsp_crc32(b,off));return n;
}
bool fsp_decode(fsp_profile *g,const uint8_t *b,size_t size){
    if(!g||!b||size<16||size>FSP_IMAGE_LIMIT||memcmp(b,"FSG1",4)||(b[4]!=2&&b[4]!=3)||
       fsp_crc32(b,size-4)!=read32(b+size-4))return false;
    memset(g,0,sizeof *g);fsp_program *p=&g->p;
    g->scan_ms=(uint16_t)((uint16_t)b[5]|(uint16_t)b[6]<<8);
    p->inputs=b[7];p->outputs=b[8];p->flags=b[9];p->nodes=b[10];p->actions=b[11];
    if(p->inputs>FSP_INPUTS||p->outputs>FSP_OUTPUTS||p->flags>FSP_FLAGS||p->nodes>FSP_NODES||
       p->actions>FSP_ACTIONS||wire_size(p)>size)return false;
    size_t off=12;
    for(unsigned i=0;i<p->inputs;++i){if(b[off]>1)return false;g->binary[i]=b[off++]!=0;g->ttl[i]=read32(b+off);off+=4;}
    for(unsigned i=0;i<p->outputs;++i){p->max_pulse_ms[i]=read32(b+off);off+=4;}
    for(unsigned i=0;i<p->flags;++i){if(b[off]>1)return false;p->initial_flags[i]=b[off++]!=0;}
    for(unsigned i=0;i<p->nodes;++i){fsp_node *x=&p->expr[i];x->op=b[off++];x->a=b[off++];x->b=b[off++];
        uint32_t v=read32(b+off);x->argument=v<=INT32_MAX?(int32_t)v:-1-(int32_t)(UINT32_MAX-v);off+=4;}
    for(unsigned i=0;i<p->actions;++i){fsp_action *x=&p->act[i];x->op=b[off++];x->when=b[off++];x->target=b[off++];x->duration_ms=read32(b+off);off+=4;}
    const size_t end=size-4;
    for(unsigned i=0;i<p->inputs;++i)if(!take_sym(g->input_pin[i],b,&off,end))return false;
    for(unsigned i=0;i<p->outputs;++i)if(!take_sym(g->output_pin[i],b,&off,end))return false;
    for(unsigned i=0;i<p->actions;++i)if(!take_sym(g->annotation[i],b,&off,end))return false;
    if(b[4]==3)for(unsigned i=0;i<p->actions;++i){if(off>=end)return false;g->capture[i]=b[off++];if(!take_sym(g->note[i],b,&off,end))return false;}
    return off==end&&profile_ok(g);
}
void fsd_init(fsd_device *d){if(d) memset(d,0,sizeof *d);}
const fsp_profile *fsd_active(const fsd_device *d){return d&&d->loaded?&d->bank[d->slot]:0;}
static unsigned channel(const char *s,const char *prefix,unsigned maximum) {
    const size_t n=strlen(prefix);if(strncmp(s,prefix,n)||s[n]<'1'||s[n]>'9')return 0;
    unsigned value=0;for(const char *v=s+n;*v;++v){if(*v<'0'||*v>'9')return 0;value=value*10+(unsigned)(*v-'0');if(value>maximum)return 0;}return value;
}
bool fsd_profile_supported(const fsp_profile *g) {
    if(!g||!profile_ok(g))return false;
    for(unsigned i=0;i<g->p.inputs;++i){
        const char *pin=g->input_pin[i];
        if(g->binary[i]){
            if(!channel(pin,"DI",32)&&!channel(pin,"CAN.D",16))return false;
        }else if(!channel(pin,"AI",32)&&!channel(pin,"CAN.A",16))return false;
    }
    for(unsigned i=0;i<g->p.outputs;++i){const unsigned pin=channel(g->output_pin[i],"DO",16);
        const unsigned limit=pin<=8?60000:10000;
        if(!pin||g->p.max_pulse_ms[i]>limit)return false;}
    return true;
}
int fsd_find_input(const fsd_device *d,const char *physical){
    const fsp_profile *g=fsd_active(d);if(!g||!physical)return -1;
    for(unsigned i=0;i<g->p.inputs;++i)if(!strcmp(g->input_pin[i],physical))return (int)i;
    return -1;
}
fsd_result fsd_restart(fsd_device *d){
    const fsp_profile *p=fsd_active(d);if(!p)return FSD_NO_PROFILE;
    for(unsigned i=0;i<FSP_OUTPUTS;++i)if(d->state.outputs[i])return FSD_BUSY;
    if(fsp_reset(&p->p,&d->state)!=FSP_OK)return FSD_BAD_IMAGE;
    memset(d->samples,0,sizeof d->samples);memset(d->stamps,0,sizeof d->stamps);
    memset(d->staged,0,sizeof d->staged);memset(d->pending,0,sizeof d->pending);
    d->elapsed_ms=0;d->scan_gap=false;return FSD_OK;
}
fsd_result fsd_install(fsd_device *d,const uint8_t *b,size_t n){
    return fsd_install_for(d,b,n,NULL,NULL);
}
fsd_result fsd_install_for(fsd_device *d,const uint8_t *b,size_t n,fsd_profile_policy allow,const void *context){
    if(!d)return FSD_BAD_IMAGE;
    if(d->loaded){for(unsigned i=0;i<FSP_OUTPUTS;++i)if(d->state.outputs[i])return FSD_BUSY;}
    const unsigned slot=d->slot^1U;fsp_profile *p=&d->bank[slot];
    if(!fsp_decode(p,b,n))return FSD_BAD_IMAGE;
    if(!(allow?allow(p,context):fsd_profile_supported(p)))return FSD_CAPABILITY;
    if(d->generation==UINT32_MAX)return FSD_BUSY;
    if(fsp_reset(&p->p,&d->state)!=FSP_OK)return FSD_BAD_IMAGE;
    memset(d->samples,0,sizeof d->samples);memset(d->staged,0,sizeof d->staged);memset(d->stamps,0,sizeof d->stamps);
    d->slot=(uint8_t)slot;d->loaded=true;d->elapsed_ms=0;d->scan_gap=false;++d->generation;return FSD_OK;
}
fsd_result fsd_sample(fsd_device *d,unsigned n,bool valid,int32_t value){
    const fsp_profile *g=fsd_active(d);if(!g)return FSD_NO_PROFILE;
    if(n>=g->p.inputs || (valid&&(value< -1000000||value>1000000||(g->binary[n]&&(value<0||value>1)))))return FSD_INPUT;
    if(d->staged[n])return FSD_DUPLICATE;
    d->pending[n]=(fsp_input){valid,valid?value:0};d->staged[n]=true;return FSD_OK;
}
fsd_result fsd_advance(fsd_device *d,uint32_t now,fsp_events *events,uint32_t *stale){
    if(events)events->count=0;
    if(stale)*stale=0;
    const fsp_profile *g=fsd_active(d);if(!g)return FSD_NO_PROFILE;
    const uint32_t delta=now-d->state.last_ms;
    if(!events||!stale||(!d->state.initialized && now!=0)||
       (d->state.initialized&&(!delta||delta>INT32_MAX||delta%g->scan_ms)))return FSD_TIME;
    const bool gap=d->state.initialized&&delta>g->scan_ms;
    if(gap){memset(d->state.hold,0,sizeof d->state.hold);memset(d->state.values,-1,sizeof d->state.values);}
    fsp_input samples[FSP_INPUTS];uint32_t times[FSP_INPUTS],expired=0;memcpy(samples,d->samples,sizeof samples);memcpy(times,d->stamps,sizeof times);
    for(unsigned i=0;i<g->p.inputs;++i){
        if(gap&&!d->staged[i]&&samples[i].valid){samples[i]=(fsp_input){false,0};expired|=UINT32_C(1)<<i;}
        if(d->staged[i]){samples[i]=d->pending[i];times[i]=now;}
        if(samples[i].valid&&now-times[i]>=g->ttl[i]){samples[i]=(fsp_input){false,0};expired|=UINT32_C(1)<<i;}
    }
    const fsp_result result=fsp_scan(&g->p,&d->state,samples,now,events);
    if(result!=FSP_OK && result!=FSP_CONFLICT)return FSD_GRAPH;
    d->elapsed_ms+=delta;d->scan_gap=gap;
    memcpy(d->samples,samples,sizeof samples);memcpy(d->stamps,times,sizeof times);memset(d->staged,0,sizeof d->staged);*stale=expired;return result==FSP_OK?FSD_OK:FSD_GRAPH;
}
