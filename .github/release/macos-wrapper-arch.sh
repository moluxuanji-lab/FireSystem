#!/usr/bin/env bash
set -euo pipefail
shopt -s nullglob
volumes=("${1:?package directory required}"/FireSystem-*-macos-arm64-installer.dmg)
[[ "${#volumes[@]}" == 1 ]]
mount="$(mktemp -d "${RUNNER_TEMP:?}/firesystem-package-check.XXXXXX")"
hdiutil attach "${volumes[0]}" -nobrowse -readonly -mountpoint "$mount" >&2
trap 'hdiutil detach "$mount" >&2; rmdir "$mount"' EXIT
apps=("$mount"/*.app)
[[ "${#apps[@]}" == 1 ]]
name="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "${apps[0]}/Contents/Info.plist")"
lipo -archs "${apps[0]}/Contents/MacOS/$name"
