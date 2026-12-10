#!/usr/bin/env bash
# Print just the wrapper architecture to stdout for collect-artifacts.py.
set -euo pipefail
shopt -s nullglob
volumes=("${1:?package directory required}"/FireSystem-*-macos-arm64-installer.dmg)
[[ "${#volumes[@]}" == 1 ]]
work="$(mktemp -d "${RUNNER_TEMP:?}/firesystem-package-check.XXXXXX")"
mount="$work/mount"
mkdir -p -- "$mount" "$work/home"
attached=false
cleanup() {
    local status=$?
    if [[ "$attached" == true ]]; then
        if ! hdiutil detach "$mount" >&2; then status=1; fi
    fi
    if (( status == 0 )); then
        rm -rf -- "$work"
    else
        printf 'macOS installer verification kept at %s (exit %s)\n' "$work" "$status" >&2
    fi
    exit "$status"
}
trap cleanup EXIT

hdiutil attach "${volumes[0]}" -nobrowse -readonly -mountpoint "$mount" >&2
attached=true
apps=("$mount"/*.app)
expected="$(basename -- "${volumes[0]}" .dmg).app"
[[ "${#apps[@]}" == 1 && "${apps[0]}" == "$mount/$expected" ]]
payload="${apps[0]}/Contents/Resources/installer.dat"
test -s "$payload"
shasum -a 256 "$payload" >&2
name="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "${apps[0]}/Contents/Info.plist")"
[[ -n "$name" && "$name" != */* ]]
installer="${apps[0]}/Contents/MacOS/$name"
test -x "$installer"
wrapper="$(lipo -archs "$installer")"
case " $wrapper " in
    *" arm64 "*) arch=arm64 ;;
    *" x86_64 "*) arch=x86_64 ;;
    *) printf 'Unexpected installer wrapper architecture: %s\n' "$wrapper" >&2; exit 1 ;;
esac

# Exercise the actual mounted IFW bundle, not the already validated ZIP.
# Give it a fresh runner-only user install root; CLI mode does not use the GUI launch checkbox.
env -u QT_QPA_PLATFORM -u QT_PLUGIN_PATH -u QML2_IMPORT_PATH -u QML_IMPORT_PATH \
    HOME="$work/home" python - "$arch" "$installer" "$work/install" <<'PY' >&2
import subprocess
import sys
arch, bin_path, target = sys.argv[1:]
subprocess.run(["/usr/bin/arch", f"-{arch}", bin_path, "--root", target,
                "--default-answer", "--confirm-command", "install"],
               timeout=150, check=True)
PY

paths=(
    FireSystem.app/Contents/MacOS/FireSystem
    FireSystem.app/Contents/MacOS/FireSystemVirtualController
    FireSystem.app/Contents/MacOS/FireSystemVirtualProbe
    bin/FireSystemVirtualTerminalPeer
    bin/libFireSystemVirtualUsbcan.dylib
)
for path in "${paths[@]}"; do
    archs="$(lipo -archs "$work/install/$path")"
    [[ " $archs " == *" arm64 "* ]]
    printf 'From installed DMG: %s = %s\n' "$path" "$archs" >&2
done
printf '%s\n' "$wrapper"
