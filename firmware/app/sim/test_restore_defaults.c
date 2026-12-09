/* Pure controller-only check, no Qt, hardware or host interface. */
#include "sim_endpoint.h"
#include <assert.h>
#include <stdio.h>
#include <string.h>
#include "identity.h"
static char logline[8192],line[FSC_LIMIT*2+32];
static fsc_station station;
static uint8_t factory[FSC_LIMIT],other[FSC_LIMIT],graph[FSP_IMAGE_LIMIT];
bool fs_board_uid(char *out,size_t n){return fs_uid_format(NULL,out,n);}
static void capture(const char *msg){
    if(strlen(msg)+strlen(logline)+2<sizeof logline){strcat(logline,msg);strcat(logline,"\n");}
}
static size_t profile(uint8_t *dst,bool defaults){
    fsp_profile p={.scan_ms=100};
    p.p.inputs=1;p.p.outputs=1;p.p.nodes=1;p.p.actions=1;
    p.ttl[0]=1000;strcpy(p.input_pin[0],"AI1");strcpy(p.output_pin[0],"DO1");
    p.p.max_pulse_ms[0]=300;p.p.act[0]=(fsp_action){FSP_PULSE,0,0,300};
    p.p.expr[0]=(fsp_node){.op=FSP_GE,.argument=defaults?80:70};
    const size_t n=fsp_encode(&p,graph,sizeof graph);assert(n);
    const fsc_config bus={.dhcp=true,.can_rate=250000,.baud=defaults?9600:115200,.bits=8,.stop=1};
    const size_t k=fsc_encode(graph,n,&bus,dst,FSC_LIMIT);assert(k);return k;
}
static void send(const char *cmd,fs_sim_factory seed,const char *expected){
    logline[0]=0;strcpy(line,cmd);assert(fs_sim_dispatch_factory(&station,line,capture,seed));
    printf("%s -> %s",cmd,logline);fflush(stdout);assert(strstr(logline,expected));
}
int main(void){
    const size_t n=profile(factory,true),m=profile(other,false);const fs_sim_factory defaults={factory,n},none={0};
    send("restore-defaults",defaults,"ERR no-project");
    assert(fsc_apply(&station,other,m,FSC_APPLY)==FSD_OK&&station.board.generation==1);
    send("restore-defaults",none,"ERR no-approved-factory-profile");
    factory[5]^=1;send("restore-defaults",defaults,"ERR image");factory[5]^=1;
    send("restore-defaults timeout",defaults,"ERR timeout");
    send("restore-defaults interrupted",defaults,"ERR interrupted");
    assert(station.board.generation==1&&station.saved_len==m&&!memcmp(station.saved,other,m));
    send("sample AI1 71",defaults,"OK");
    send("tick 0",defaults,"OUTPUT-START");
    send("restore-defaults",defaults,"ERR active");assert(station.board.generation==1&&station.board.state.outputs[0]);
    send("restart-sim",defaults,"ERR active");
    send("tick 300",defaults,"OUTPUT-END");
    send("restore-defaults",defaults,"factory-restored generation=2");
    assert(station.saved_len==n&&!memcmp(station.saved,factory,n));
    send("project-read",defaults,"generation=2");
    send("restart-sim",defaults,"OK");
    assert(station.board.generation==2&&!station.board.state.initialized);
    puts("PASS no/corrupt default, failed commits, active refusal, exact readback and revision");
    return 0;
}
