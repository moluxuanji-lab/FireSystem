#pragma once
#include "sim_endpoint.h"
/* +1 restored, 0 blank, -1 unreadable/corrupt; only native_sim builds this. */
int fs_nv_restore(fsc_station *station);
bool fs_nv_dispatch(fsc_station *station,char *request,fs_sim_emit out,fs_sim_factory factory);
