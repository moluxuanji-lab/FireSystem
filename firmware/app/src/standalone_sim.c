/* Portable in-memory workbench companion. Build separately from board firmware. */
#include "sim_endpoint.h"
#include <stdio.h>
static fsc_station station;
static char line[FSC_LIMIT*2+48];
static void emit(const char *s){puts(s);fflush(stdout);}
int main(void){
    fsc_init(&station);emit("READY FSSIM/1 backend=portable-memory physical=0 uid=unavailable");
    for(;;){
        int c;unsigned at=0;bool overflow=false;
        while((c=getchar())!=EOF&&c!='\n'){
            if(c=='\r')continue;
            if(c==0||at+1>=sizeof line)overflow=true;
            else line[at++]=(char)c;
        }
        if(c==EOF&&!at&&!overflow)break;line[at]=0;
        if(overflow){emit("ERR frame");continue;}if(!fs_sim_dispatch(&station,line,emit))break;
    }return 0;
}
