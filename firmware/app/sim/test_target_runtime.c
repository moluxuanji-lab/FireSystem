#include "target_runtime.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>
static fs_target r;
static uint8_t graph[FSP_IMAGE_LIMIT],data[FSC_LIMIT];
static const fs_board_input in[]={{"Board.TempA",false},{"Board.TempB",false}};
static const fs_board_output out[]={{"Observe.IndicatorA",1000},{"Observe.IndicatorB",500}};
static unsigned reads;
static fsp_input sample(void *context,const char *s){
    ++reads;return (fsp_input){*(bool*)context,strcmp(s,"Board.TempA")?65:85};
}
static void image(fs_board_port *port,bool second){
    fsp_profile p={.scan_ms=100};p.p.inputs=1;p.p.outputs=1;p.p.nodes=2;p.p.actions=2;p.ttl[0]=300;
    strcpy(p.input_pin[0],second?"Board.TempB":"Board.TempA");strcpy(p.output_pin[0],second?"Observe.IndicatorB":"Observe.IndicatorA");
    p.p.max_pulse_ms[0]=second?400:800;p.p.expr[0]=(fsp_node){.op=FSP_GE,.argument=second?60:80};
    p.p.expr[1]=(fsp_node){.op=FSP_HELD,.argument=second?300:1000};
    p.p.act[0]=(fsp_action){.op=FSP_ALARM,.when=1};strcpy(p.annotation[0],"alarm");
    p.p.act[1]=(fsp_action){.op=FSP_PULSE,.when=1,.duration_ms=second?400:800};
    const size_t n=fsp_encode(&p,graph,sizeof graph);assert(n);
    const fsc_config c={.dhcp=true,.can_rate=250000,.baud=9600,.bits=8,.stop=1};
    port->approved_fsc=data;port->image_size=fsc_encode(graph,n,&c,data,sizeof data);assert(port->image_size);
    port->expected_checksum=fsp_crc32(data,port->image_size);port->approved_revision=second?8:7;
}
int main(void){
    bool valid=true;fs_board_port p={"host-contract",in,2,out,2,NULL,0,0,0,sample,&valid};
    assert(fs_target_prepare(&r,NULL)==FSD_CAPABILITY&&r.mode==FS_NO_BOARD);
    assert(fs_target_prepare(&r,&p)==FSD_NO_PROFILE&&r.mode==FS_NO_IMAGE);
    image(&p,false);++p.expected_checksum;assert(fs_target_prepare(&r,&p)==FSD_BAD_IMAGE);--p.expected_checksum;
    p.outputs=out+1;p.noutputs=1;assert(fs_target_prepare(&r,&p)==FSD_CAPABILITY&&!r.shadow.commissioned);
    fsc_station v;fsc_init(&v);
    assert(fsc_apply(&v,p.approved_fsc,p.image_size,FSC_APPLY)==FSD_CAPABILITY); // different catalog
    p.outputs=out;p.noutputs=2;assert(fs_target_prepare(&r,&p)==FSD_OK);
    assert(fs_target_poll(&r,1000).ran&&!fs_target_poll(&r,1050).ran&&reads==1);
    for(unsigned t=1100;t<2000;t+=100)assert(!fs_target_poll(&r,t).events.count);
    assert(fs_target_poll(&r,2000).events.count==2&&r.shadow.board.state.outputs[0]);
    valid=false;assert(fs_target_poll(&r,3000).events.data[0].expired&&!r.shadow.board.samples[0].valid);
    assert(fs_target_poll(&r,2900).result==FSD_TIME&&r.mode==FS_CLOCK_FAULT);
    valid=true;image(&p,true);assert(fs_target_prepare(&r,&p)==FSD_OK);
    assert(fs_target_poll(&r,0).ran);assert(!fs_target_poll(&r,100).events.count);
    assert(!fs_target_poll(&r,200).events.count&&fs_target_poll(&r,300).events.count==2);
    assert(fs_target_poll(&r,(uint64_t)INT32_MAX+300).result==FSD_TIME&&!r.shadow.board.state.outputs[0]);
    puts("PASS target-core: no manifest/no image, bad image, independent capabilities, 2 approved profiles, scan gaps and fault latch");
}
