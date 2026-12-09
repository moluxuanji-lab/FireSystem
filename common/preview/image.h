#ifndef FIRESYSTEM_PREVIEW_IMAGE_H
#define FIRESYSTEM_PREVIEW_IMAGE_H
#include "scan.h"
#include <stddef.h>
#ifdef __cplusplus
extern "C" {
#endif
/* FSG1 is a portable, little-endian virtual control image. CRC is a corruption
 * check only. It is not a real-device configuration or a deployment format. */
enum { FSP_IMAGE_LIMIT=8192, FSP_SYMBOL_LEN=48 };
typedef struct {fsp_program p;uint16_t scan_ms;uint32_t ttl[FSP_INPUTS];bool binary[FSP_INPUTS];
    char input_pin[FSP_INPUTS][FSP_SYMBOL_LEN+1],output_pin[FSP_OUTPUTS][FSP_SYMBOL_LEN+1];
    uint8_t capture[FSP_ACTIONS];char note[FSP_ACTIONS][FSP_SYMBOL_LEN+1];
    char annotation[FSP_ACTIONS][FSP_SYMBOL_LEN+1];} fsp_profile;
typedef enum {FSD_OK,FSD_BAD_IMAGE,FSD_NO_PROFILE,FSD_INPUT,FSD_TIME,FSD_DUPLICATE,
              FSD_BUSY,FSD_GRAPH,FSD_EMPTY,FSD_CAPABILITY,FSD_TIMEOUT,FSD_INTERRUPTED} fsd_result;
typedef struct {
    fsp_profile bank[2];uint8_t slot;bool loaded;uint32_t generation;uint64_t elapsed_ms;bool scan_gap;
    fsp_state state;fsp_input samples[FSP_INPUTS];uint32_t stamps[FSP_INPUTS];
    bool staged[FSP_INPUTS];fsp_input pending[FSP_INPUTS];
} fsd_device;
uint32_t fsp_crc32(const uint8_t *p,size_t n);
size_t fsp_encode(const fsp_profile *p,uint8_t *buf,size_t cap);
bool fsp_decode(fsp_profile *dest,const uint8_t *buf,size_t size);
void fsd_init(fsd_device *d);
/* Installing never operates outputs. Reject a switch during an outstanding
 * virtual action; any rejected image preserves the current profile and state. */
fsd_result fsd_restart(fsd_device *d);
typedef bool (*fsd_profile_policy)(const fsp_profile *,const void *);
fsd_result fsd_install_for(fsd_device *d,const uint8_t *buf,size_t size,fsd_profile_policy allow,const void *context);
fsd_result fsd_install(fsd_device *d,const uint8_t *buf,size_t size);
fsd_result fsd_sample(fsd_device *d,unsigned input,bool valid,int32_t value);
fsd_result fsd_advance(fsd_device *d,uint32_t now,fsp_events *events,uint32_t *stale_mask);
/* Capabilities of the fixed simulation board; never editable by a project.
 * Analog AI1..32 and CAN.A1..16, digital DI1..32 and CAN.D1..16.
 * DO1..8 bounded to 60 s; DO9..16 bounded to 10 s. Not physical safety limits. */
bool fsd_profile_supported(const fsp_profile *p);
int fsd_find_input(const fsd_device *d,const char *physical);
const fsp_profile *fsd_active(const fsd_device *d);
#ifdef __cplusplus
}
#endif
#endif
