/* Generic FireSystem runtime. The native profile endpoint is compiled only for a
 * virtual board. No physical GPIO, bus, persistent device writes or flashing. */
#include <zephyr/kernel.h>
#include <zephyr/sys/printk.h>
#include "link.h"

#if defined(CONFIG_BOARD_NATIVE_SIM) && !defined(FIRESYSTEM_TARGET_CONTRACT_SMOKE)
#define FS_SIM_ENTRY 1
static fsc_station controller;
#include "sim_endpoint.h"
#include "sim_nv.h"
extern int fs_sim_nv_enabled(void);
extern int fs_sim_factory_read(uint8_t *,unsigned);
static uint8_t approved_factory[FSC_LIMIT];
extern int fs_sim_read(char *line, unsigned capacity);
extern void fs_sim_write(const char *line);
extern void fs_sim_exit(int code);
static char frame[FSC_LIMIT*2+48];
#else
#include "target_runtime.h"
static fs_target runtime;
static const char *mode_name(fs_mode m){
    static const char *const modes[]={"missing-board-port","missing-approved-profile","profile-rejected","observe-only","clock-fault"};
    return (unsigned)m<sizeof modes/sizeof modes[0]?modes[m]:"invalid-mode";
}
#endif

int main(void)
{
#ifdef FS_SIM_ENTRY
    fsc_init(&controller);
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
    const fs_board_port *port=fs_board_port_get();
    const fsd_result r=fs_target_prepare(&runtime,port);
    printk("FireSystem: mode=%s result=%u physicalOutputs=disabled\n",mode_name(runtime.mode),(unsigned)r);
    for(;;){
        if(runtime.mode!=FS_SHADOW){k_sleep(K_SECONDS(1));continue;}
        const fs_target_receipt scan=fs_target_poll(&runtime,(uint64_t)k_uptime_get());
        if(runtime.mode==FS_CLOCK_FAULT)printk("FireSystem: mode=clock-fault physicalOutputs=disabled\n");
        if(scan.ran&&(scan.events.count||scan.result!=FSD_OK||runtime.shadow.board.scan_gap))
            printk("FireSystem: shadowTimeMs=%u events=%u result=%u\n",
                   runtime.shadow.board.state.last_ms,scan.events.count,(unsigned)scan.result);
        k_sleep(K_MSEC(fsd_active(&runtime.shadow.board)->scan_ms));
    }
#endif
    return 0;
}
