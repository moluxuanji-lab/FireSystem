# Native simulator: in-memory controller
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
This is not reflash, nonvolatile persistence, or a physical comms test.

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
