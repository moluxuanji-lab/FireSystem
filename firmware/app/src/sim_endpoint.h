#ifndef FIRE_SIM_ENDPOINT_H
#define FIRE_SIM_ENDPOINT_H
#include "link.h"
typedef void (*fs_sim_emit)(const char *line);
/* Offline fixed vocabulary. No shell, file paths, sockets or passthrough. */
bool fs_sim_dispatch(fsc_station *station,char *line,fs_sim_emit out);
#endif
