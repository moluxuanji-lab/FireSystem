#include "scan.h"
#include <string.h>

bool fsp_valid(const fsp_program *p)
{
    if (!p || p->inputs>FSP_INPUTS || p->outputs>FSP_OUTPUTS || p->flags>FSP_FLAGS ||
        !p->nodes || p->nodes>FSP_NODES || !p->actions || p->actions>FSP_ACTIONS) return false;
    for (unsigned i=0;i<p->outputs;++i)
        if (!p->max_pulse_ms[i] || p->max_pulse_ms[i]>FSP_MAX_DURATION_MS) return false;
    for (unsigned i=0;i<p->nodes;++i) {
        const fsp_node *n=&p->expr[i];
        switch(n->op) {
        case FSP_GE: case FSP_EQ: case FSP_VALID: if (n->a>=p->inputs) return false; break;
        case FSP_FLAG: if (n->a>=p->flags) return false; break;
        case FSP_OUTPUT: if (n->a>=p->outputs) return false; break;
        case FSP_OUTPUT_AGE: if(n->a>=p->outputs || n->argument<=0 || (uint32_t)n->argument>=p->max_pulse_ms[n->a])return false; break;
        case FSP_AND: case FSP_OR: if(n->a>=i||n->b>=i)return false; break;
        case FSP_NOT: if(n->a>=i)return false; break;
        case FSP_HELD: if(n->a>=i||n->argument<=0||n->argument>FSP_MAX_DURATION_MS)return false; break;
        default:return false;
        }
    }
    for(unsigned i=0;i<p->actions;++i) {
        const fsp_action *a=&p->act[i]; if(a->when>=p->nodes)return false;
        switch(a->op) {
        case FSP_ALARM: case FSP_CUSTOM_LOG: break;
        case FSP_STOP: if(a->target>=p->outputs)return false; break;
        case FSP_PULSE: if(a->target>=p->outputs||!a->duration_ms||a->duration_ms>p->max_pulse_ms[a->target])return false; break;
        case FSP_FLAG_SET: case FSP_FLAG_CLEAR: if(a->target>=p->flags)return false; break;
        default:return false;
        }
    }
    return true;
}
fsp_result fsp_reset(const fsp_program *p, fsp_state *s)
{
    if(!s||!fsp_valid(p))return FSP_INVALID_PROGRAM;
    memset(s,0,sizeof *s); memcpy(s->flags,p->initial_flags,sizeof s->flags);
    memset(s->values,-1,sizeof s->values); return FSP_OK;
}
static int8_t both(int8_t a,int8_t b){return a==0||b==0?0:(a<0||b<0?-1:1);}
static int8_t either(int8_t a,int8_t b){return a==1||b==1?1:(a<0||b<0?-1:0);}
fsp_result fsp_scan(const fsp_program *p,fsp_state *s,const fsp_input *in,uint32_t now,fsp_events *events)
{
    if(events)events->count=0;
    if(!s||!in||!events||!fsp_valid(p))return FSP_INVALID_PROGRAM;
    if(s->initialized && (uint32_t)(now-s->last_ms)>INT32_MAX)return FSP_TIME_ORDER;
    fsp_state next=*s; fsp_events out={0}; int8_t written_flags[FSP_FLAGS]={0};
    bool pulse[FSP_OUTPUTS]={false},stop[FSP_OUTPUTS]={false};
    for(unsigned i=0;i<p->outputs;++i) {
        if(next.outputs[i] && now-next.opened_ms[i]>=next.duration_ms[i]) {
            next.outputs[i]=false;out.data[out.count++]=(fsp_event){true,(uint8_t)i};
        }
    }
    /* Expirations are time obligations from prior successful scans, independent
     * of today's configurable actions. Preserve them on action conflict. */
    const unsigned expiry_count=out.count;
    for(unsigned i=0;i<p->nodes;++i) {
        const fsp_node *n=&p->expr[i]; int8_t v=0;
        switch(n->op){
        case FSP_GE:v=in[n->a].valid?(in[n->a].value>=n->argument):-1;break;
        case FSP_EQ:v=in[n->a].valid?(in[n->a].value==n->argument):-1;break;
        case FSP_VALID:v=in[n->a].valid;break;
        case FSP_FLAG:v=next.flags[n->a];break;
        case FSP_OUTPUT:v=next.outputs[n->a];break;
        case FSP_OUTPUT_AGE:v=next.outputs[n->a] && now-next.opened_ms[n->a]>=(uint32_t)n->argument;break;
        case FSP_AND:v=both(next.values[n->a],next.values[n->b]);break;
        case FSP_OR:v=either(next.values[n->a],next.values[n->b]);break;
        case FSP_NOT:v=next.values[n->a]<0?-1:!next.values[n->a];break;
        case FSP_HELD:{
            const int8_t input=next.values[n->a]; fsp_hold *h=&next.hold[i];
            if(input!=1){h->active=false;v=input;break;}
            if(!h->active){h->active=true;h->since=now;}
            v=now-h->since>=(uint32_t)n->argument;break;
        }
        default:return FSP_INVALID_PROGRAM;
        }
        next.values[i]=v;
    }
    for(unsigned i=0;i<p->actions;++i){
        const fsp_action *a=&p->act[i];
        if(next.values[a->when]<0)continue; // loss of data alone must not re-arm a confirmed edge
        const bool yes=next.values[a->when]==1;
        const bool trigger=yes&&!next.previous[i];next.previous[i]=yes;
        if(!trigger)continue;
        if(a->op==FSP_PULSE) {
            // A second request must not silently extend an active pulse.
            if(stop[a->target]||pulse[a->target]||next.outputs[a->target])goto conflict;
            pulse[a->target]=true;next.opened_ms[a->target]=now;next.duration_ms[a->target]=a->duration_ms;
        } else if(a->op==FSP_STOP){
            if(pulse[a->target])goto conflict;
            stop[a->target]=true;
        } else if(a->op==FSP_FLAG_SET||a->op==FSP_FLAG_CLEAR) {
            const int8_t desired=a->op==FSP_FLAG_SET?1:-1;
            if(written_flags[a->target] && written_flags[a->target]!=desired)goto conflict;
            written_flags[a->target]=desired;
        }
        out.data[out.count++]=(fsp_event){false,(uint8_t)i};
    }
    for(unsigned i=0;i<p->outputs;++i) if(stop[i])next.outputs[i]=false;else if(pulse[i])next.outputs[i]=true;
    for(unsigned i=0;i<p->flags;++i) if(written_flags[i])next.flags[i]=written_flags[i]>0;
    next.initialized=true;next.last_ms=now;*s=next;*events=out;return FSP_OK;
conflict:
    events->count=(uint8_t)expiry_count;
    for(unsigned i=0;i<expiry_count;++i){events->data[i]=out.data[i];s->outputs[out.data[i].index]=false;}
    /* A rejected scan breaks continuous confirmation rather than letting a
     * subsequent scan bridge an interval of failed execution. */
    memset(s->hold,0,sizeof s->hold); memset(s->values,-1,sizeof s->values);
    s->initialized=true;s->last_ms=now;return FSP_CONFLICT;
}
