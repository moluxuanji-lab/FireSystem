#!/usr/bin/env bash
# CPack binarycreator shim, used only on the macOS release runner.
set -euo pipefail
binarycreator="${FIRE_IFW_BINARYCREATOR:?set the verified Qt IFW binarycreator path}"
[[ -x "$binarycreator" ]]
if [[ $# -eq 0 || "${@: -1}" != *.dmg ]]; then
    exec "$binarycreator" "$@"
fi

output="${@: -1}"
args=("${@:1:$(($# - 1))}")
outdir="$(dirname -- "$output")"
file="$(basename -- "$output")"
name="${file%.dmg}"
log="${FIRE_IFW_MAC_LOG:?set the packaging diagnostic log path}"
hdiutil="${FIRE_IFW_HDIUTIL:-/usr/bin/hdiutil}"
# A same-volume, fresh stage lets CPack receive only a verified final file.
stage="$(mktemp -d "$outdir/.ifw-dmg.XXXXXXXX")"
contents="$stage/volume"
app="$contents/$name.app"
image="$stage/$file"
mkdir -p -- "$contents"
trap 'status=$?; if (( status == 0 )); then rm -rf -- "$stage"; else printf "macOS IFW stage retained: %s (exit %s)\n" "$stage" "$status" >&2; ls -la -- "$stage" "$contents" "$outdir" >&2 || true; fi' EXIT

make_image() {
    local status
    printf 'CPack output: %s\nIFW bundle: %s\n' "$output" "$app"
    df -h "$outdir" "${TMPDIR:-/tmp}"
    # IFW 4.8 ignores hdiutil failure when it is given a .dmg target.
    # Ask it for the same offline bundle, then verify the image ourselves.
    "$binarycreator" --verbose "${args[@]}" "$app" || {
        status=$?
        echo "Qt IFW failed generating the installer app (exit $status)" >&2
        return "$status"
    }
    if [[ ! -s "$app/Contents/Info.plist" || ! -s "$app/Contents/Resources/installer.dat" ]]; then
        echo 'Qt IFW returned success without an installer app and payload' >&2
        return 1
    fi
    ls -lh -- "$app/Contents/Resources/installer.dat"
    "$hdiutil" create -format UDZO -fs HFS+ -volname "$name" -srcfolder "$contents" "$image" || {
        status=$?
        echo "hdiutil create failed (exit $status)" >&2
        return "$status"
    }
    if [[ ! -s "$image" ]]; then
        echo 'hdiutil returned success without a nonempty disk image' >&2
        return 1
    fi
    "$hdiutil" verify "$image" || {
        status=$?
        echo "hdiutil verify failed (exit $status)" >&2
        return "$status"
    }
    mv -f -- "$image" "$output"
    ls -lh -- "$output"
}
make_image 2>&1 | tee -a "$log"
