/* Generic FireSystem runtime. The native profile endpoint is compiled only for a
 * virtual board. No physical GPIO, bus, persistent device writes or flashing. */
#include <zephyr/kernel.h>
#include <zephyr/sys/printk.h>
#include "link.h"

static fsc_station controller;
#if defined(CONFIG_BOARD_NATIVE_SIM)
#include "sim_endpoint.h"
#include "sim_nv.h"
extern int fs_sim_nv_enabled(void);
extern int fs_sim_factory_read(uint8_t *,unsigned);
static uint8_t approved_factory[FSC_LIMIT];
extern int fs_sim_read(char *line, unsigned capacity);
extern void fs_sim_write(const char *line);
extern void fs_sim_exit(int code);
static char frame[FSC_LIMIT*2+48];
#endif

int main(void)
{
    fsc_init(&controller);
#if defined(CONFIG_BOARD_NATIVE_SIM)
    const bool stored=fs_sim_nv_enabled();
    const int factory_size=fs_sim_factory_read(approved_factory,sizeof approved_factory);
    if(factory_size<0){fs_sim_write("ERR factory-profile-unreadable");fs_sim_exit(4);return 4;}
    const fs_sim_factory factory={approved_factory,(size_t)factory_size};
    if(stored&&fs_nv_restore(&controller)<0){fs_sim_write("ERR simulated-flash-unreadable");fs_sim_exit(3);return 3;}
    fs_sim_write(stored?"READY FSSIM/1 backend=zephyr-native-sim storage=zephyr-flash physical=0 uid=unavailable":"READY FSSIM/1 backend=zephyr-native-sim storage=volatile physical=0 uid=unavailable");
    for (;;) {
        const int n=fs_sim_read(frame,sizeof frame);
        if(n==-1)break;
        if(n<0){fs_sim_write("ERR frame");continue;}
        if(!(stored?fs_nv_dispatch(&controller,frame,fs_sim_write,factory):fs_sim_dispatch_factory(&controller,frame,fs_sim_write,factory)))break;
    }
    fs_sim_exit(0);
#else
    extern bool fs_board_uid(char *out,size_t cap);
    char uid[65];fs_board_uid(uid,sizeof uid);printk("FireSystem board identity: uid=%s\n",uid);
    printk("FireSystem: no commissioned workflow; no physical actions enabled.\n");
#endif
    return 0;
}
