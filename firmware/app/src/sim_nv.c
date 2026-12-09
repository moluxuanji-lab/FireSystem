/* Native Zephyr only: test real flash_map erase/write/read and restart, not board GPIO.
 * A committed slot contains validated FSC bytes, length, increasing generation,
 * CRC-protected header and a final marker. Ignore torn inactive slots. */
#include "sim_nv.h"
#include <zephyr/storage/flash_map.h>
#include <zephyr/sys/byteorder.h>
#include <string.h>
#define SLOT 0x4000
#define HEADER 20
#define MARKER 0x314d4346U
static int selected=-1;
static uint32_t current;
static uint8_t payload[FSC_LIMIT];
static fsc_station candidate;
static char saved_result[256];
static unsigned captured;
static void capture(const char*s){
 size_t n=strlen(s);
 if(captured+n+2<sizeof saved_result){memcpy(saved_result+captured,s,n);captured+=n;saved_result[captured++]='\n';saved_result[captured]=0;}
}
int fs_nv_restore(fsc_station *s){
 const struct flash_area *fa;
 if(flash_area_open(PARTITION_ID(storage_partition),&fa))return -1;
 bool any=false;selected=-1;current=0;
 for(int i=0;i<2;++i){
  uint8_t h[HEADER];if(flash_area_read(fa,i*SLOT,h,sizeof h)){flash_area_close(fa);return -1;}
  for(unsigned j=0;j<sizeof h;++j)if(h[j]!=0xff)any=true;
  if(sys_get_le32(h+16)!=MARKER || sys_get_le32(h+12)!=fsp_crc32(h,12))continue;
  const uint32_t n=sys_get_le32(h),g=sys_get_le32(h+4);
  if(!g||n<1||n>FSC_LIMIT||flash_area_read(fa,i*SLOT+HEADER,payload,n)||fsp_crc32(payload,n)!=sys_get_le32(h+8))continue;
  fsc_init(&candidate);if(fsc_apply(&candidate,payload,n,FSC_APPLY)!=FSD_OK)continue;
  if(selected<0||g>current){*s=candidate;current=g;selected=i;s->board.generation=g;}
 }
 flash_area_close(fa);
 return selected>=0?1:any?-1:0;
}
static int commit(const uint8_t *src,size_t n,unsigned fault){
 const struct flash_area *fa;if(n<1||n>FSC_LIMIT||current==UINT32_MAX||flash_area_open(PARTITION_ID(storage_partition),&fa))return -1;
 const int inactive=selected<0?0:selected^1;const off_t base=inactive*SLOT;
 const uint32_t g=current+1;
 uint8_t h[HEADER];sys_put_le32(n,h);sys_put_le32(g,h+4);sys_put_le32(fsp_crc32(src,n),h+8);
 sys_put_le32(fsp_crc32(h,12),h+12);sys_put_le32(MARKER,h+16);
 int rc=fa->fa_size<2*SLOT?-1:flash_area_erase(fa,base,SLOT);
 if(!rc)rc=flash_area_write(fa,base,h,16);
 if(!rc)rc=flash_area_write(fa,base+HEADER,src,fault==1?n/2:n);
 if(!rc&&fault)rc=-1; // bounded fault injector: explicitly no final commit marker
 if(!rc)rc=flash_area_read(fa,base+HEADER,payload,n);
 if(!rc&&memcmp(payload,src,n))rc=-1;
 if(!rc)rc=flash_area_write(fa,base+16,h+16,4);
 flash_area_close(fa);if(!rc){selected=inactive;current=g;}return rc;
}
bool fs_nv_dispatch(fsc_station*s,char*line,fs_sim_emit out,fs_sim_factory factory){
 const bool project=!strncmp(line,"project ",8),restore=!strcmp(line,"restore-defaults")||!strncmp(line,"restore-defaults ",17);
 if(!project&&!restore)return fs_sim_dispatch_factory(s,line,out,factory);
 unsigned fault=0;char *opt=strchr(line+(project?8:0),' ');
 if(opt&&!strcmp(opt," nv-cut-payload")){*opt=0;fault=1;}
 else if(opt&&!strcmp(opt," nv-cut-marker")){*opt=0;fault=2;}
 candidate=*s;saved_result[0]=0;captured=0;fs_sim_dispatch_factory(&candidate,line,capture,factory);
 if(captured>=3&&!strcmp(saved_result+captured-3,"OK\n")){
  if(commit(candidate.saved,candidate.saved_len,fault)){out("ERR simulated-flash-commit");return true;}
  *s=candidate;s->board.generation=current;
 }
 char *ptr=saved_result,*e;while((e=strchr(ptr,'\n'))){*e=0;out(ptr);ptr=e+1;}return true;
}
