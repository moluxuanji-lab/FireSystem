/* Runtime used by the Zephyr target entry. It has no output driver. */
#ifndef FIRESYSTEM_TARGET_RUNTIME_H
#define FIRESYSTEM_TARGET_RUNTIME_H
#include "link.h"
typedef struct {const char *name;bool digital;} fs_board_input;
typedef struct {const char *name;uint32_t max_shadow_ms;} fs_board_output;
typedef fsp_input (*fs_board_read)(void *,const char *);
typedef struct {
    const char *board_id;
    const fs_board_input *inputs;unsigned ninputs;
    const fs_board_output *outputs;unsigned noutputs;
    const uint8_t *approved_fsc;size_t image_size;
    uint32_t expected_checksum,approved_revision;
    fs_board_read sample;void *context;
} fs_board_port;
typedef enum {FS_NO_BOARD,FS_NO_IMAGE,FS_REJECTED,FS_SHADOW,FS_CLOCK_FAULT} fs_mode;
typedef struct {fsc_station shadow;const fs_board_port *port;fs_mode mode;
    uint64_t anchor,last_clock;bool started;} fs_target;
typedef struct {bool ran;fsd_result result;fsp_events events;uint32_t stale;} fs_target_receipt;
const fs_board_port *fs_board_port_get(void);
fsd_result fs_target_prepare(fs_target *,const fs_board_port *);
fs_target_receipt fs_target_poll(fs_target *,uint64_t monotonic_ms);
#endif
