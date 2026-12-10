#!/usr/bin/env bash
set -euo pipefail

version=4.8.1
platform="${1:?specify GitHub RUNNER_OS}"
root="${2:?specify IFW install root}"
runner_temp="${RUNNER_TEMP:?GitHub Runner temp directory is required}"
dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
x86_mac_tool=false
case "$platform" in
    macOS)
        [[ "$(uname -m)" == arm64 ]]
        # The 4.8.1 standalone Mac build is Intel, not native. Run its
        # tooling with Rosetta; verify the application and wrapper separately.
        if ! /usr/bin/arch -x86_64 /usr/bin/true; then
            sudo /usr/sbin/softwareupdate --install-rosetta --agree-to-license
        fi
        /usr/bin/arch -x86_64 /usr/bin/true
        x86_mac_tool=true
        ;;
    Windows)
        root="$(cygpath -u "$root")"
        runner_temp="$(cygpath -u "$runner_temp")"
        ;;
    Linux) ;;
    *) echo "Unsupported IFW host: $platform" >&2; exit 2 ;;
esac

read -r filename expected < <(awk -F '\t' -v host="$platform" '$1==host {print $2, $3}' "$dir/qtifw-assets.tsv")
[[ "$filename" == *-"$version".* && "$expected" =~ ^[a-f0-9]{64}$ ]]
extension=""
if [[ "$platform" == Windows ]]; then extension=.exe; fi

if [[ ! -f "$root/bin/binarycreator$extension" ]]; then
    temp="$(mktemp -d "$runner_temp/qtifw-download.XXXXXX")"
    image="$temp/$filename"
    cleanup() {
        if [[ -n "${attached:-}" ]]; then hdiutil detach "$attached" || true; fi
        rm -rf -- "$temp"
    }
    trap cleanup EXIT
    verified=false
    # Qt has moved this version out of official_releases. The direct FAU
    # endpoint avoids archive redirects to an unavailable regional mirror.
    # Both endpoints must produce the same pinned bytes from Qt's metadata.
    for base in 'https://ftp.fau.de/qtproject/archive/qt-installer-framework' \
                'https://download.qt.io/archive/qt-installer-framework'; do
        if curl --fail --silent --show-error --location --proto '=https' --proto-redir '=https' \
                --connect-timeout 12 --max-time 120 --retry 1 --output "$image" "$base/$version/$filename" &&
            python -c 'import hashlib,pathlib,sys; sys.exit(hashlib.sha256(pathlib.Path(sys.argv[1]).read_bytes()).hexdigest() != sys.argv[2])' "$image" "$expected"
        then
            echo "Verified IFW $version ($platform) download from $base"
            verified=true
            break
        fi
        echo "IFW download failed or did not match the pinned SHA-256 at $base" >&2
    done
    [[ "$verified" == true ]] || exit 1

    case "$platform" in
        Windows)
            pwsh -NoProfile -File "$dir/install-qtifw-windows.ps1" \
                -Installer "$(cygpath -w "$image")" -Target "$(cygpath -w "$root")"
            ;;
        Linux)
            chmod u+x "$image"
            env -u QT_PLUGIN_PATH -u QML2_IMPORT_PATH -u QML_IMPORT_PATH QT_QPA_PLATFORM=minimal \
                "$image" --root "$root" --accept-licenses --default-answer --confirm-command install
            ;;
        macOS)
            mkdir -p "$temp/mount"
            hdiutil attach "$image" -nobrowse -readonly -mountpoint "$temp/mount"
            attached="$temp/mount"
            shopt -s nullglob
            apps=("$attached"/*.app)
            [[ "${#apps[@]}" == 1 ]]
            name="$(/usr/libexec/PlistBuddy -c 'Print :CFBundleExecutable' "${apps[0]}/Contents/Info.plist")"
            bin="${apps[0]}/Contents/MacOS/$name"
            test -x "$bin"
            env -u QT_PLUGIN_PATH -u QML2_IMPORT_PATH -u QML_IMPORT_PATH \
                /usr/bin/arch -x86_64 "$bin" --root "$root" --accept-licenses --default-answer --confirm-command install
            hdiutil detach "$attached"
            attached=""
            ;;
    esac
fi

tool="$root/bin/binarycreator$extension"
installerbase="$root/bin/installerbase$extension"
[[ -f "$tool" && -f "$installerbase" ]]
reported="$(env -u QT_PLUGIN_PATH -u QML2_IMPORT_PATH -u QML_IMPORT_PATH QT_QPA_PLATFORM=minimal "$installerbase" --version 2>&1)"
printf '%s\n' "$reported"
grep -E "(^|[^0-9.])4\.8\.1([^0-9.]|$)" <<< "$reported" >/dev/null
if [[ "$x86_mac_tool" == true ]]; then
    lipo -archs "$tool"
    lipo -archs "$installerbase"
fi
