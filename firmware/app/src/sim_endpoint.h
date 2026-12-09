#ifndef FIRE_SIM_ENDPOINT_H
#define FIRE_SIM_ENDPOINT_H
#include "link.h"
typedef void (*fs_sim_emit)(const char *line);
/* Offline fixed vocabulary. No shell, file paths, sockets or passthrough. */
typedef struct {const uint8_t *bytes;size_t size;} fs_sim_factory;
bool fs_sim_dispatch_factory(fsc_station *,char *,fs_sim_emit,fs_sim_factory);
bool fs_sim_dispatch(fsc_station *station,char *line,fs_sim_emit out);
#endif
