FireSystem controller
#####################

The Zephyr native simulator runs engineering projects from the Qt workbench.
It shares the scan kernel, image decoder and input-quality rules with the
desktop. Profiles carry mappings, logic, alarm and log actions, simulated
Ethernet/CAN/RS-485 settings. Project names never select code paths.
Other targets stay uncommissioned and cannot control physical outputs.
A board that enables Zephyr HWINFO can use the read-only hardware UID adapter.
The native simulator has no physical chip UID.

Use Zephyr v4.5.0 and Qt 6.8+. See sim/README.md for exact build/replay commands.
Simulation evidence is not a commissioning or functional-safety result.
