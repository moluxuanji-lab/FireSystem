#ifndef FIRESYSTEM_IDENTITY_H
#define FIRESYSTEM_IDENTITY_H
#include <stddef.h>
#include <stdint.h>
#include <stdbool.h>
#ifdef __cplusplus
extern "C" {
#endif
/* Identity is a device capability, never taken from editable project data.
 * A backend returns a byte count, or a negative/zero result when unavailable. */
typedef int (*fs_read_uid_fn)(uint8_t *target,size_t capacity);
bool fs_uid_format(fs_read_uid_fn read_uid,char *out,size_t capacity);
#ifdef __cplusplus
}
#endif
#endif
