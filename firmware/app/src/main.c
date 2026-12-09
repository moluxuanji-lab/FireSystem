/* Generic FireSystem runtime. The native profile endpoint is compiled only for a
 * virtual board. No physical GPIO, bus, persistent device writes or flashing. */
#include <zephyr/kernel.h>
#include <zephyr/sys/printk.h>
#include "link.h"

static fsc_station controller;
#if defined(CONFIG_BOARD_NATIVE_SIM)
#include "sim_endpoint.h"
extern int fs_sim_read(char *line, unsigned capacity);
extern void fs_sim_write(const char *line);
extern void fs_sim_exit(int code);
static char frame[FSC_LIMIT*2+48];
#endif

int main(void)
{
    fsc_init(&controller);
#if defined(CONFIG_BOARD_NATIVE_SIM)
    fs_sim_write("READY FSSIM/1 backend=zephyr-native-sim physical=0 uid=unavailable");
    for (;;) {
        const int n=fs_sim_read(frame,sizeof frame);
        if(n==-1)break;
        if(n<0){fs_sim_write("ERR frame");continue;}
        if(!fs_sim_dispatch(&controller,frame,fs_sim_write))break;
    }
    fs_sim_exit(0);
#else
    extern bool fs_board_uid(char *out,size_t cap);
    char uid[65];fs_board_uid(uid,sizeof uid);printk("FireSystem board identity: uid=%s\n",uid);
    printk("FireSystem: no commissioned workflow; no physical actions enabled.\n");
#endif
    return 0;
}
