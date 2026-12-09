#include "target_runtime.h"
#include <limits.h>
#include <string.h>
static bool supports(const fsp_profile *p,const fsc_config *links,const void *context){
    const fs_board_port *port=context;
    if(links->mapped)return false; // no reviewed physical bus ingress ships
    for(unsigned i=0;i<port->ninputs;++i){
        const char *name=port->inputs[i].name;if(!name||!*name)return false;
        for(unsigned j=0;j<i;++j)if(!strcmp(name,port->inputs[j].name))return false;
    }
    for(unsigned i=0;i<port->noutputs;++i){
        const char *name=port->outputs[i].name;if(!name||!*name||!port->outputs[i].max_shadow_ms)return false;
        for(unsigned j=0;j<i;++j)if(!strcmp(name,port->outputs[j].name))return false;
        for(unsigned j=0;j<port->ninputs;++j)if(!strcmp(name,port->inputs[j].name))return false;
    }
    for(unsigned i=0;i<p->p.inputs;++i){
        unsigned matching=0;
        for(unsigned j=0;j<port->ninputs;++j){
            const fs_board_input *c=&port->inputs[j];
            if(c->name&&!strcmp(c->name,p->input_pin[i])&&p->binary[i]==c->digital)++matching;
        }
        if(matching!=1)return false;
    }
    for(unsigned i=0;i<p->p.outputs;++i){
        unsigned matching=0;
        for(unsigned j=0;j<port->noutputs;++j){
            const fs_board_output *c=&port->outputs[j];
            if(c->name&&!strcmp(c->name,p->output_pin[i])&&c->max_shadow_ms>=p->p.max_pulse_ms[i])++matching;
        }
        if(matching!=1)return false;
    }
    return true;
}
fsd_result fs_target_prepare(fs_target *r,const fs_board_port *p){
    if(!r)return FSD_BAD_IMAGE;
    memset(r,0,sizeof *r);
    if(!p||!p->board_id||!*p->board_id||!p->inputs||!p->ninputs||p->ninputs>FSP_INPUTS||
       (p->noutputs&&!p->outputs)||p->noutputs>FSP_OUTPUTS)return FSD_CAPABILITY;
    r->port=p;r->mode=FS_NO_IMAGE;
    if(!p->approved_fsc)return FSD_NO_PROFILE;
    // CRC confirms expected bytes in an approved build. It is not a trust mechanism.
    r->mode=FS_REJECTED;
    if(!p->approved_revision||p->image_size>FSC_LIMIT||!p->image_size||
       fsp_crc32(p->approved_fsc,p->image_size)!=p->expected_checksum)return FSD_BAD_IMAGE;
    const fsd_result result=fsc_apply_for(&r->shadow,p->approved_fsc,p->image_size,FSC_APPLY,supports,p);
    if(result!=FSD_OK)return result;
    r->mode=FS_SHADOW;
    return FSD_OK;
}
static fs_target_receipt clock_fault(fs_target *r){
    r->mode=FS_CLOCK_FAULT;
    memset(&r->shadow.board.state,0,sizeof r->shadow.board.state);
    memset(r->shadow.board.samples,0,sizeof r->shadow.board.samples);
    return (fs_target_receipt){.result=FSD_TIME};
}
fs_target_receipt fs_target_poll(fs_target *r,uint64_t now){
    fs_target_receipt out={.result=FSD_NO_PROFILE};
    if(!r||r->mode!=FS_SHADOW)return out;
    fsd_device *d=&r->shadow.board;
    const fsp_profile *p=fsd_active(d);
    uint32_t t=0;
    if(!r->started){r->started=true;r->anchor=r->last_clock=now;}
    else{
        if(now<r->last_clock||now-r->anchor>=INT32_MAX)return clock_fault(r);
        r->last_clock=now;
        const uint32_t elapsed=(uint32_t)(now-r->anchor);
        out.result=FSD_OK;
        if(elapsed<p->scan_ms)return out;
        const uint32_t step=elapsed-elapsed%p->scan_ms;
        r->anchor+=step;t=d->state.last_ms+step;
    }
    for(unsigned i=0;i<p->p.inputs;++i){
        fsp_input x=r->port->sample?r->port->sample(r->port->context,p->input_pin[i]):(fsp_input){0};
        if(fsd_sample(d,i,x.valid,x.value)==FSD_INPUT)(void)fsd_sample(d,i,false,0);
    }
    out.result=fsd_advance(d,t,&out.events,&out.stale);
    if(out.result==FSD_TIME)return clock_fault(r);
    out.ran=out.result==FSD_OK||out.result==FSD_GRAPH;return out;
}
