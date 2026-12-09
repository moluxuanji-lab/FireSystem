# SPDX-License-Identifier: Apache-2.0

cmake_minimum_required(VERSION 3.28.0)

find_package(Zephyr REQUIRED HINTS $ENV{ZEPHYR_BASE})
project(firesystem_app)

set(FSP_COMMON "${CMAKE_CURRENT_SOURCE_DIR}/../../common/preview")
target_include_directories(app PRIVATE "${FSP_COMMON}")
target_sources(app PRIVATE src/main.c src/board_identity.c "${FSP_COMMON}/identity.c" "${FSP_COMMON}/scan.c" "${FSP_COMMON}/image.c" "${FSP_COMMON}/link.c")
if(CONFIG_BOARD_NATIVE_SIM)
  target_sources(app PRIVATE src/sim_endpoint.c src/sim_nv.c)
  target_sources(native_simulator INTERFACE "${CMAKE_CURRENT_SOURCE_DIR}/src/sim_host_bottom.c")
endif()
