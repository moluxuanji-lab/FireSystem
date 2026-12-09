#ifndef FIRESYSTEM_PREVIEW_SCAN_H
#define FIRESYSTEM_PREVIEW_SCAN_H

/* Portable, allocation-free scan kernel. Inputs are caller-supplied and outputs
 * are numbers in memory only. There is no GPIO, network, scheduler or device IO. */
#include <stdbool.h>
#include <stdint.h>
#ifdef __cplusplus
extern "C" {
#endif

enum { FSP_INPUTS=32, FSP_OUTPUTS=16, FSP_FLAGS=24, FSP_NODES=160, FSP_ACTIONS=48,
       FSP_EVENTS=FSP_OUTPUTS+FSP_ACTIONS, FSP_MAX_DURATION_MS=86400000 };
typedef enum { FSP_GE, FSP_EQ, FSP_VALID, FSP_FLAG, FSP_OUTPUT, FSP_AND, FSP_OR, FSP_NOT, FSP_HELD, FSP_OUTPUT_AGE } fsp_op;
typedef enum { FSP_ALARM, FSP_CUSTOM_LOG, FSP_PULSE, FSP_FLAG_SET, FSP_FLAG_CLEAR, FSP_STOP } fsp_action_op;
typedef struct { uint8_t op, a, b; int32_t argument; } fsp_node;
typedef struct { uint8_t op, when, target; uint32_t duration_ms; } fsp_action;
typedef struct {
    uint8_t inputs, outputs, flags, nodes, actions;
    uint32_t max_pulse_ms[FSP_OUTPUTS];
    bool initial_flags[FSP_FLAGS];
    fsp_node expr[FSP_NODES];
    fsp_action act[FSP_ACTIONS];
} fsp_program;
typedef struct { bool valid; int32_t value; } fsp_input;
typedef struct { bool active; uint32_t since; } fsp_hold;
typedef struct {
    bool initialized; uint32_t last_ms;
    bool flags[FSP_FLAGS], outputs[FSP_OUTPUTS], previous[FSP_ACTIONS];
    uint32_t opened_ms[FSP_OUTPUTS], duration_ms[FSP_OUTPUTS];
    fsp_hold hold[FSP_NODES]; int8_t values[FSP_NODES];
} fsp_state;
typedef struct { bool expired; uint8_t index; } fsp_event;
typedef struct { uint8_t count; fsp_event data[FSP_EVENTS]; } fsp_events;
typedef enum { FSP_OK, FSP_INVALID_PROGRAM, FSP_TIME_ORDER, FSP_CONFLICT } fsp_result;
bool fsp_valid(const fsp_program *p);
fsp_result fsp_reset(const fsp_program *p, fsp_state *s);
/* One scan: expire pulse outputs, evaluate the DAG, collect rising-edge actions,
 * then apply flag/output writes together. Input validity is explicit. On error:
 * TIME/INVALID has no effect; a CONFLICT rejects all new actions, but the clock
 * advances and any already due virtual output expirations are committed/reported. Program is immutable between reset and scan. */
fsp_result fsp_scan(const fsp_program *p, fsp_state *s, const fsp_input *in,
                    uint32_t now_ms, fsp_events *events);
#ifdef __cplusplus
}
#endif
#endif
