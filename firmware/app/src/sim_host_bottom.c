/* Host I/O for the native_sim binary only. No sockets, SPI/J-Link or GPIO. */
#include <stdio.h>
#include <limits.h>
#include <stdlib.h>
#include <stdint.h>
#include <stdbool.h>
#include <string.h>
int fs_sim_nv_enabled(void){const char *v=getenv("FIRESYSTEM_NATIVE_PERSISTENCE");return v&&strcmp(v,"1")==0;}
/* Launch-time-only, local rehearsal fixture; not the controller command stream. */
int fs_sim_factory_read(uint8_t *out,unsigned max){
    const char *path=getenv("FIRESYSTEM_NATIVE_FACTORY_FILE");
    if(!path||!*path)return 0;
    FILE *f=fopen(path,"rb");if(!f)return -1;
    size_t len=fread(out,1,max,f);
    bool spare=len==max&&fgetc(f)!=EOF;
    const int result=!len||ferror(f)||spare?-1:(int)len;
    fclose(f);return result;
}
#include <nsi_main.h>
int fs_sim_read(char *line,unsigned capacity){
    unsigned used=0;int c;int too_long=0;
    while((c=getchar())!=EOF&&c!='\n'){if(c=='\r')continue;if(c==0||used+1>=capacity)too_long=1;else line[used++]=(char)c;}
    if(c==EOF&&!used&&!too_long)return -1;
    line[used]=0;return too_long?-2:(int)used;
}
void fs_sim_write(const char *line){puts(line);fflush(stdout);}
void fs_sim_exit(int code){nsi_exit(code);}
