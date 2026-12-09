#ifndef FSP_VIRTUAL_LINK_H
#define FSP_VIRTUAL_LINK_H
#include "image.h"
#ifdef __cplusplus
extern "C" {
#endif
enum{FSC_ALLOW=64,FSC_MAP=32,FSC_LIMIT=FSP_IMAGE_LIMIT+600};
/* Virtual bus codecs; one logical input has at most one frame producer.
 * stream: 1 standard CAN, 2 extended CAN, 3 addressed RS485 test payload.
 * codec: 0 unsigned byte, 1 signed i16 little endian, 2..9 individual bit. */
typedef struct {uint32_t address;uint8_t stream,input,offset,codec;} fsc_binding;
typedef struct {
    fsc_binding bindings[FSC_MAP];uint8_t mapped;
    bool dhcp;uint32_t ip,mask,gateway,can_rate,allow[FSC_ALLOW],baud;
    uint8_t allowed,bits,parity,stop;
} fsc_config;
typedef struct {fsd_device board;fsc_config links;bool commissioned,lease_valid;
    bool received,frame_ext;uint32_t frame_id;uint8_t frame_len,frame_data[8];
    uint8_t saved[FSC_LIMIT];size_t saved_len;uint32_t digest;} fsc_station;
typedef enum {FSC_APPLY,FSC_TIMEOUT,FSC_INTERRUPTED} fsc_effect;
void fsc_init(fsc_station *s);
size_t fsc_encode(const uint8_t *graph,size_t graph_len,const fsc_config *c,uint8_t *out,size_t cap);
bool fsc_valid(const fsc_config *c);
typedef bool (*fsc_deployment_policy)(const fsp_profile *,const fsc_config *,const void *);
fsd_result fsc_apply_for(fsc_station *s,const uint8_t *image,size_t size,fsc_effect effect,fsc_deployment_policy allow,const void *context);
fsd_result fsc_apply(fsc_station *s,const uint8_t *image,size_t size,fsc_effect effect);
bool fsc_can(const fsc_config *c,uint32_t id,bool extended,uint32_t bitrate);
bool fsc_serial(const fsc_config *c,uint32_t baud,unsigned bits,unsigned parity,unsigned stop);
/* Validate the entire frame before staging any logical input; the next scan
 * applies all accepted fields together. A malformed/duplicate frame cannot
 * refresh data or partly modify another field. */
fsd_result fsc_decode_frame(fsc_station *s,unsigned stream,uint32_t address,const uint8_t *data,size_t n,unsigned *count);
bool fsc_peer(const fsc_config *c,uint32_t local,uint32_t peer);
#ifdef __cplusplus
}
#endif
#endif
