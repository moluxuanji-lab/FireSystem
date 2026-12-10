#include "scan.h"
/* Test assertions must remain active in Release without target flag overrides. */
#undef NDEBUG
#include <assert.h>
#include <string.h>
#include <stdio.h>

int main(void)
{
    fsp_program p={0};p.inputs=2;p.outputs=1;p.flags=1;p.nodes=6;p.actions=3;p.max_pulse_ms[0]=1000;
    p.expr[0]=(fsp_node){FSP_GE,0,0,80};p.expr[1]=(fsp_node){FSP_EQ,1,0,1};
    p.expr[2]=(fsp_node){FSP_AND,0,1,0};p.expr[3]=(fsp_node){FSP_HELD,2,0,100};
    p.expr[4]=(fsp_node){FSP_FLAG,0,0,0};p.expr[5]=(fsp_node){FSP_NOT,4,0,0};
    p.act[0]=(fsp_action){FSP_ALARM,3,0,0};p.act[1]=(fsp_action){FSP_PULSE,3,0,1000};
    p.act[2]=(fsp_action){FSP_FLAG_SET,3,0,0};
    fsp_state state={0}; fsp_events e={0};fsp_input in[FSP_INPUTS]={{true,80},{true,1}};
    assert(fsp_reset(&p,&state)==FSP_OK);assert(fsp_scan(&p,&state,in,0,&e)==FSP_OK && !e.count);
    assert(fsp_scan(&p,&state,in,99,&e)==FSP_OK && !e.count);
    assert(fsp_scan(&p,&state,in,100,&e)==FSP_OK && e.count==3 && state.outputs[0] && state.flags[0]);
    assert(state.values[4]==0); // writes become visible to graph nodes on next scan
    assert(fsp_scan(&p,&state,in,101,&e)==FSP_OK && !e.count && state.values[4]==1);
    in[0].valid=false;assert(fsp_scan(&p,&state,in,200,&e)==FSP_OK && !e.count && state.values[3]==-1);
    assert(fsp_scan(&p,&state,in,1100,&e)==FSP_OK&&e.count==1&&e.data[0].expired&&!state.outputs[0]);
    fsp_state before=state;assert(fsp_scan(&p,&state,in,50,&e)==FSP_TIME_ORDER && !e.count && !memcmp(&state,&before,sizeof state));
    // In-range operands may only refer backwards: a cycle or forward edge is invalid.
    p.expr[2].a=5;assert(!fsp_valid(&p));p.expr[2].a=0;
    p.act[1].duration_ms=1001;assert(!fsp_valid(&p));p.act[1].duration_ms=1000;
    p.act[2]=(fsp_action){FSP_PULSE,3,0,500};
    assert(fsp_reset(&p,&state)==FSP_OK);in[0].valid=true;
    assert(fsp_scan(&p,&state,in,1000,&e)==FSP_OK);before=state;
    assert(fsp_scan(&p,&state,in,1100,&e)==FSP_CONFLICT && !e.count && !state.outputs[0] && !state.flags[0] && state.last_ms==1100);
    // No new conflicting write, but an already due virtual indicator must end.
    p.expr[0]=(fsp_node){FSP_GE,0,0,80};p.expr[1]=(fsp_node){FSP_EQ,1,0,1};
    p.act[0]=(fsp_action){FSP_PULSE,0,0,50};p.act[1]=(fsp_action){FSP_FLAG_SET,1,0,0};p.act[2]=(fsp_action){FSP_FLAG_CLEAR,1,0,0};
    assert(fsp_reset(&p,&state)==FSP_OK);in[1].value=0;
    assert(fsp_scan(&p,&state,in,0,&e)==FSP_OK && state.outputs[0]);
    in[1].value=1;assert(fsp_scan(&p,&state,in,50,&e)==FSP_CONFLICT && !state.outputs[0] && !state.flags[0] &&
        e.count==1 && e.data[0].expired && e.data[0].index==0 && state.last_ms==50);
    puts("portable preview kernel: boundaries, quality, flag ordering, bounded pulses, rollback verified");
    return 0;
}
