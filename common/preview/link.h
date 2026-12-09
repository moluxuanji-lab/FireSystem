#ifndef FSP_VIRTUAL_LINK_H
#define FSP_VIRTUAL_LINK_H
#include "image.h"
#ifdef __cplusplus
extern "C" {
#endif
enum{FSC_ALLOW=64,FSC_LIMIT=FSP_IMAGE_LIMIT+320};
typedef struct {
    bool dhcp;uint32_t ip,mask,gateway,can_rate,allow[FSC_ALLOW],baud;
    uint8_t allowed,bits,parity,stop;
} fsc_config;
typedef struct {fsd_device board;fsc_config links;bool commissioned;
    bool received,frame_ext;uint32_t frame_id;uint8_t frame_len,frame_data[8];
    uint8_t saved[FSC_LIMIT];size_t saved_len;uint32_t digest;} fsc_station;
typedef enum {FSC_APPLY,FSC_TIMEOUT,FSC_INTERRUPTED} fsc_effect;
void fsc_init(fsc_station *s);
size_t fsc_encode(const uint8_t *graph,size_t graph_len,const fsc_config *c,uint8_t *out,size_t cap);
bool fsc_valid(const fsc_config *c);
fsd_result fsc_apply(fsc_station *s,const uint8_t *image,size_t size,fsc_effect effect);
bool fsc_can(const fsc_config *c,uint32_t id,bool extended,uint32_t bitrate);
bool fsc_serial(const fsc_config *c,uint32_t baud,unsigned bits,unsigned parity,unsigned stop);
bool fsc_peer(const fsc_config *c,uint32_t local,uint32_t peer);
#ifdef __cplusplus
}
#endif
#endif
