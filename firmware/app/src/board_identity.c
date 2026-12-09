/* Only a read-only identity adapter. No physical outputs, network, flash or
 * code specific to a cabinet/project. A native simulation does not have a UID. */
#include "identity.h"
#if defined(__ZEPHYR__)
#include <zephyr/kernel.h>
#if defined(CONFIG_HWINFO) && !defined(CONFIG_BOARD_NATIVE_SIM)
#include <zephyr/drivers/hwinfo.h>
static int platform_uid(uint8_t *dst,size_t n){return (int)hwinfo_get_device_id(dst,n);}
#define FS_PLATFORM_UID platform_uid
#endif
#endif
#ifndef FS_PLATFORM_UID
#define FS_PLATFORM_UID ((fs_read_uid_fn)0)
#endif
bool fs_board_uid(char *out,size_t cap){return fs_uid_format(FS_PLATFORM_UID,out,cap);}
