#include "identity.h"
/* Test assertions must remain active in Release without target flag overrides. */
#undef NDEBUG
#include <assert.h>
#include <string.h>
/* Explicit synthetic provider, not read from an actual chip. */
static int sample(uint8_t *p,size_t cap){assert(cap>=4);p[0]=0;p[1]=0xab;p[2]=0xff;p[3]=1;return 4;}
static int unsupported(uint8_t *p,size_t n){(void)p;(void)n;return -1;}
static int bogus(uint8_t *p,size_t n){(void)p;return (int)n+1;}
int main(void){
    char dst[65];
    assert(fs_uid_format(sample,dst,sizeof dst)&&!strcmp(dst,"00abff01"));
    assert(!fs_uid_format(unsupported,dst,sizeof dst)&&!strcmp(dst,"unavailable"));
    assert(!fs_uid_format(NULL,dst,sizeof dst)&&!strcmp(dst,"unavailable"));
    assert(!fs_uid_format(bogus,dst,sizeof dst)&&!strcmp(dst,"unavailable"));
    assert(!fs_uid_format(sample,dst,8)&&!dst[0]);return 0;
}
