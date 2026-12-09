# Native simulator: process-isolated controller
Only Zephyr's `native_sim/native/64` accepts the FSSIM/1 stream on standard
input. This is a *virtual board*, not the serial shell, J-Link, Ethernet or CAN.
All outputs are numeric state in RAM. Its immutable virtual capability schema
accepts analog AI1..32/CAN.A1..16 and digital DI1..32/CAN.D1..16; DO1..8 have
60 s and DO9..16 10 s maximum simulated command time, independent of profiles.
A request above the target capability is rejected atomically. These are simulated
resource bounds, not physical hardware or product safety ratings. Device UID is explicitly unavailable.
The non-native target stays uncommissioned and cannot affect any actuator.

Build desktop in the ordinary way. Build the virtual target using the project's
pinned Zephyr v4.5.0 environment:

    west build -b native_sim/native/64 firmware/app -d build-native
    python3 firmware/app/sim/test_controller.py --desktop PATH/FireSystem --controller build-native/zephyr/zephyr.exe

The desktop CLI reads one UTF-8 graph JSON on stdin and writes one hex-encoded
simulation image on stdout: `FireSystem --compile-simulation`. The same Qt
compiler is shared by preview and this command. `FSG1` contains a little-endian
scan interval, counts, quality/TTL inputs, bounded outputs, flags, DAG and
actions, followed by CRC-32. Revision 2 of this image includes bounded physical I/O names and structured
alarm/log codes; the native controller resolves names itself; CRC detects accidental truncation, not authenticity.
An invalid, truncated or busy RAM install preserves the old running generation.
This default volatile path is not reflash. An explicit simulated nonvolatile path is described below.

Protocol: `id`, `install HEX`, `sample PHYSICAL-NAME-OR-INDEX SIGNED-VALUE`, `offline PHYSICAL-NAME-OR-INDEX`,
`tick MILLISECONDS`, `status`, `end`. First tick is 0; subsequent ticks advance by multiples of the configured interval. A skipped
interval clears continuous observations, expires earlier virtual outputs, marks
previous unreacquired samples unknown and reports a gap. Clock stamps wrap
modulo 2^32; the advance between observations must remain below 2^31 ms.
A 64-bit monotonic accumulated time is tracked separately. No wall-time or
long-running physical controller qualification is implied. Repeated samples within one scan
and out-of-range input indexes are rejected. No arbitrary shell commands.
Output reports audit records and explicit OK/ERR. At scan conflict prior output
expirations still occur; new actions do not. Each install starts a new clock.

### Complete profiles
FSC1 wraps the graph and simulated communications. Configuration timeout,
interruption or corrupt data retain the existing generation. The DHCP fixture
uses a documentation-only lease. Simulated restart keeps RAM; it is not a
power-loss or physical Flash test. The run command advances 1..2,000 scans on
the controller's own clock without any desktop polling. can-frame and can-last
run inside the separate virtual device; a filtered frame does not replace a
previously accepted payload. No CAN transmission occurs on a real bus.

Have tst_settings_ui export both configurations via FIRESYSTEM_QML_EVIDENCE_DIR.
Run the following with those exports, not substitutes from the source directory:

    python3 firmware/app/sim/test_profiles.py --desktop EXE --controller NATIVE --profiles GUI_DIR --evidence profiles.json
    python3 firmware/app/sim/test_gui_projects.py --desktop EXE --controller NATIVE --profiles GUI_DIR --evidence cycle.json
    python3 firmware/app/sim/test_links.py --desktop EXE --controller NATIVE --evidence links.json

### Maintenance boundaries
The normal simulation route launches its packaged stdio-only virtual controller. The workbench also exposes scoped maintenance providers. The J-Link
adapter constructs a bounded [SEGGER Commander](https://kb.segger.com/J-Link_Commander)
batch plan with fixed staging filenames, verify and byte readback; the isolated test route launches a fixture. A fixed commissioned endpoint can be registered separately; the default build has none. A compatible physical device, Flash layout and driver
remain to be separately verified. The CAN adapter uses typed classic frames and
validates ID representation, DLC and bitrate, with independent controller readback.
Real ZLG model and SDK are unconfirmed; consult the
[manufacturer's SDK and manual](https://www.zlg.cn/index.php/can/down/down/id/39.html).
The terminal uses a restricted [RFC 854 Telnet NVT](https://www.rfc-editor.org/rfc/rfc854.html)
decoder (CR/LF, CR/NUL, escaped IAC, fragmented negotiation), in-memory and actual loopback TCP peers and
declared read-only commands. It is not an OS shell; no field connection was tested.

FSC1 revision 2 optionally adds validated CAN / addressed RS‑485 field bindings. FSG1 revision 3 may carry bounded UTF-8 log text and a selected input capture; emitted NOTE / CONTEXT records include source quality and a value only when known. Older shapes without additions retain their previous versions. Verify the real GUI's exported mapping by passing its path to:

    python3 firmware/app/sim/test_mapped_inputs.py --desktop EXE --station NATIVE --project GUI_DIR/gui-bus-bound.json --evidence raw-frame-traces.json

The virtual desktop companion can additionally retain a project in an atomic file; the native Zephyr target can separately opt into a persistent simulated flash device. See [desktop adapters and what was tested](../../../desktop/docs/transport-adapters.md) for actual process / client boundaries and deployment exclusions.

### Persistent virtual flash
The Zephyr target uses FSSIM volatile RAM by default. With FIRESYSTEM_NATIVE_PERSISTENCE=1 and a private native_sim -flash=FILE, its native EEPROM/flash partition has two 16 KiB slots. Generation, bounded lengths, CRC and a last-written commit marker select the newest valid record after process restart. Both unreadable/corrupt slots do not create a fabricated project. This file-backed hardware model is not field flash wear or power-loss qualification. Only native_sim has the simulation endpoint and fault controls. project-read returns bounded contiguous chunks for independent desktop SHA-256 after an install ACK; lost ACK is a distinct unknown outcome.

    python3 firmware/app/sim/test_nonvolatile.py --desktop EXE --station NATIVE --projects GUI_DIR --evidence native-flash.json

### Restore the station's factory settings
This is a controller operation, not loading a desktop project template. The
local desktop companion receives an explicitly approved, separately stored copy
of a project and its image checksum at startup. Without a registered baseline,
restore is unavailable. The desktop working selection remains unchanged. Native test
launchers provide a private binary FSC file with FIRESYSTEM_NATIVE_FACTORY_FILE.
The restore command submits no replacement profile bytes. A station with no
approved defaults or no deployed project refuses; active virtual outputs also
prevent a restore. Interruption preserves the last committed deployment. After
a successful commit the desktop reads the full FSC back and compares hashes.
Runtime restart resets observations but does not create a configuration revision.
Corruption recovery can fall back to the older intact revision; the reported
revision then correctly identifies that older record.

    python3 firmware/app/sim/test_restore_defaults.py --desktop EXE --station NATIVE --projects GUI_DIR --evidence factory.json

### Non-native target path: observe-only
The Zephyr target stays running. It cannot drive physical outputs. With no
reviewed board port or no approved image it remains idle and reports why. A
static, trusted board port can provide expected profile bytes, checksum and
revision, a list of independently permitted channel names and information
about each channel, and a read-only sample callback. Configure its source only
as a trusted build setting `FIRESYSTEM_REVIEWED_BOARD_PORT`. The callback
port must be separately reviewed; no generic hardware implementation ships.
A profile requesting bus bindings is explicitly refused in this target path
until a real board ingress is reviewed. The image format is still a simulation
contract, not a field provisioning or authentication protocol.

`-DFIRESYSTEM_TARGET_CONTRACT_SMOKE=ON` on `native_sim/native/64` compiles and
runs the *same* uncommissioned entry, without the input protocol and without any
real board port. The target core test drives two profile images through one
strict C11 binary. These tests do not establish actual board GPIO/network/CAN/
RS-485, target storage, actuation, timing guarantees or firmware qualification.
