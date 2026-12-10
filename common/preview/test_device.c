#include "image.h"
/* Test assertions must remain active in Release without target flag overrides. */
#undef NDEBUG
#include <assert.h>
#include <string.h>
#include <stdio.h>
static fsp_profile p;
static fsd_device d;
static uint8_t image[FSP_IMAGE_LIMIT];
int main(void){
    p.scan_ms=512;p.p.inputs=1;p.binary[0]=true;p.ttl[0]=2048;
    p.p.outputs=1;p.p.max_pulse_ms[0]=512;p.p.nodes=1;p.p.actions=1;
    strcpy(p.input_pin[0],"DI2");strcpy(p.output_pin[0],"DO11");
    p.p.expr[0]=(fsp_node){FSP_EQ,0,0,1};p.p.act[0]=(fsp_action){FSP_PULSE,0,0,512};
    const size_t len=fsp_encode(&p,image,sizeof image);assert(len);fsd_init(&d);assert(fsd_install(&d,image,len)==FSD_OK);
    fsp_events events={0};uint32_t stale=0;
    for(uint64_t t=0;t<(UINT64_C(1)<<32);t+=512){if(t+512==(UINT64_C(1)<<32))assert(fsd_sample(&d,0,true,1)==FSD_OK);
        assert(fsd_advance(&d,(uint32_t)t,&events,&stale)==FSD_OK);}
    assert(d.state.outputs[0]&&fsd_advance(&d,0,&events,&stale)==FSD_OK&&!d.state.outputs[0]&&events.count==1&&events.data[0].expired);
    assert(d.elapsed_ms==(UINT64_C(1)<<32));assert(!d.scan_gap);
    // One lost scan expires the virtual pulse and makes unreacquired inputs unknown.
    assert(fsd_install(&d,image,len)==FSD_OK);assert(fsd_sample(&d,0,true,1)==FSD_OK);assert(fsd_advance(&d,0,&events,&stale)==FSD_OK);
    assert(fsd_advance(&d,1024,&events,&stale)==FSD_OK&&d.scan_gap&&stale==1&&!d.samples[0].valid);
    assert(!d.state.outputs[0]&&events.count==1&&events.data[0].expired);
    assert(fsd_advance(&d,1536,&events,&stale)==FSD_OK&&!d.scan_gap);
    const uint32_t kept=d.generation;p.p.max_pulse_ms[0]=12000;p.p.act[0].duration_ms=12000;
    size_t changed=fsp_encode(&p,image,sizeof image);assert(changed&&fsd_install(&d,image,changed)==FSD_CAPABILITY&&d.generation==kept);
    strcpy(p.output_pin[0],"DO17");changed=fsp_encode(&p,image,sizeof image);assert(changed&&fsd_install(&d,image,changed)==FSD_CAPABILITY);
    p.p.max_pulse_ms[0]=512;p.p.act[0].duration_ms=512;strcpy(p.output_pin[0],"DO11");strcpy(p.input_pin[0],"AI2");
    changed=fsp_encode(&p,image,sizeof image);assert(changed&&fsd_install(&d,image,changed)==FSD_CAPABILITY&&d.generation==kept);
    puts("PASS: 8388608 accelerated scans, 32-bit wrap, missed-tick expiry, freshness, immutable virtual board mapping and output bounds.");
    return 0;
}
