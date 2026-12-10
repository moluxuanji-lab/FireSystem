"""Require each expected artifact, verify supported binary formats, and record provenance."""
from argparse import ArgumentParser
from hashlib import sha256
import json
import os
from pathlib import Path, PurePosixPath
from struct import unpack_from
import tarfile
import zipfile


PORTABLE = {"windows-x64": ".zip", "macos-arm64": ".zip", "linux-x64": ".tar.gz"}
INSTALLER = {"windows-x64": ("setup", ".exe"), "macos-arm64": ("installer", ".dmg"),
             "linux-x64": ("installer", ".run")}


def must(condition, message):
    if not condition:
        raise SystemExit(message)


def architecture(header):
    if header[:4] == b"\x7fELF" and len(header) >= 20:
        return {unpack_from("<H" if header[5] == 1 else ">H", header, 18)[0]}
    if header[:2] == b"MZ" and len(header) >= 64:
        at = unpack_from("<I", header, 0x3c)[0]
        if at + 6 <= len(header) and header[at:at+4] == b"PE\0\0":
            return {unpack_from("<H", header, at + 4)[0]}
    byteorder = {b"\xcf\xfa\xed\xfe": "<", b"\xfe\xed\xfa\xcf": ">"}.get(header[:4])
    if byteorder and len(header) >= 8:
        return {unpack_from(f"{byteorder}I", header, 4)[0]}
    fat = {b"\xca\xfe\xba\xbe": (">", 20), b"\xca\xfe\xba\xbf": (">", 32)}.get(header[:4])
    if fat and len(header) >= 8:
        order, size = fat
        count = unpack_from(f"{order}I", header, 4)[0]
        if 0 < count <= 16 and 8 + count * size <= len(header):
            return {unpack_from(f"{order}I", header, 8+i*size)[0] for i in range(count)}
    return set()


def verify_portable(path, platform):
    if platform == "windows-x64":
        members = [("FireSystem.exe", 0x8664), ("FireSystemVirtualController.exe", 0x8664),
                   ("FireSystemVirtualProbe.exe", 0x8664), ("FireSystemVirtualTerminalPeer.exe", 0x8664),
                   ("FireSystemVirtualUsbcan.dll", 0x8664)]
    elif platform == "macos-arm64":
        members = [("FireSystem.app/Contents/MacOS/FireSystem", 0x0100000c),
                   ("FireSystem.app/Contents/MacOS/FireSystemVirtualController", 0x0100000c),
                   ("FireSystem.app/Contents/MacOS/FireSystemVirtualProbe", 0x0100000c),
                   ("bin/FireSystemVirtualTerminalPeer", 0x0100000c), ("bin/libFireSystemVirtualUsbcan.dylib", 0x0100000c)]
    else:
        members = [("bin/FireSystem", 62), ("bin/FireSystemVirtualController", 62),
                   ("bin/FireSystemVirtualProbe", 62), ("bin/FireSystemVirtualTerminalPeer", 62),
                   ("bin/libFireSystemVirtualUsbcan.so", 62)]
    is_zip = path.name.endswith(".zip")
    with (zipfile.ZipFile(path) if is_zip else tarfile.open(path,"r:gz")) as archive:
        names = archive.namelist() if is_zip else archive.getnames()
        for relative, expected in members:
            matches = [s for s in names if PurePosixPath(s).as_posix() == relative or s.endswith("/"+relative)]
            must(len(matches) == 1, f"Portable archive is missing or duplicates {relative}")
            with (archive.open(matches[0]) if is_zip else archive.extractfile(matches[0])) as data:
                must(expected in architecture(data.read(8192)), f"Unexpected architecture: {relative}")


def metadata(path):
    with path.open("rb") as handle:
        digest = sha256()
        for chunk in iter(lambda: handle.read(1024*1024), b""):
            digest.update(chunk)
    return {"name": path.name, "bytes": path.stat().st_size, "sha256": digest.hexdigest()}


def validate(directory, platform):
    candidates = [p for p in directory.iterdir() if p.is_file() and p.name.startswith("FireSystem-")]
    if platform == "kzb_f407":
        patterns = [f"-firmware-{section}-{platform}.{suffix}" for section in ("app","boot") for suffix in ("bin","hex")]
    else:
        mode, extension = INSTALLER[platform]
        patterns = [f"-{platform}-portable{PORTABLE[platform]}", f"-{platform}-{mode}{extension}"]
    selected = []
    for pattern in patterns:
        found = [p for p in candidates if p.name.endswith(pattern)]
        must(len(found) == 1 and found[0].stat().st_size > 0, f"Missing, empty or duplicate artifact: {pattern}")
        selected.append(found[0])
    must(set(candidates) == set(selected), "Unexpected release artifacts")
    if platform in PORTABLE:
        verify_portable(selected[0], platform)
    return selected


def main():
    ap = ArgumentParser()
    ap.add_argument("directory", type=Path)
    ap.add_argument("platform", choices=(*PORTABLE, "kzb_f407"))
    ap.add_argument("--mac-wrapper-arch", default="")
    args = ap.parse_args()
    files = validate(args.directory, args.platform)
    if args.platform in ("linux-x64","windows-x64"):
        with files[1].open("rb") as f:
            must({62 if args.platform == "linux-x64" else 0x8664} <= architecture(f.read(8192)),
                 "Installer has an unexpected architecture")
    if args.platform == "macos-arm64":
        must("x86_64" in args.mac_wrapper_arch.split() or "arm64" in args.mac_wrapper_arch.split(),
             "A measured macOS installer wrapper architecture is required")
    output = {"productSourceSha": os.environ["BUILD_SOURCE_SHA"],
              "workflowSha": os.environ["GITHUB_WORKFLOW_SHA"], "workflowRef": os.environ["GITHUB_WORKFLOW_REF"],
              "workflowRunId": os.environ["GITHUB_RUN_ID"], "platform": args.platform,
              "assets": [metadata(p) for p in files]}
    if args.platform == "macos-arm64":
        output["applicationArchitecture"] = "arm64"
        output["installerWrapperArchitectures"] = args.mac_wrapper_arch.split()
        output["installerWrapperRequiresRosettaOnAppleSilicon"] = "arm64" not in args.mac_wrapper_arch.split()
        output["installerFrameworkVersion"] = "4.8.1"
    elif args.platform in ("linux-x64", "windows-x64"):
        output["installerFrameworkVersion"] = "4.8.1"
    record = args.directory / f"provenance-{args.platform}.json"
    record.write_text(json.dumps(output, indent=2)+"\n", encoding="utf-8")
    print(record.read_text(encoding="utf-8"))


if __name__ == "__main__":
    main()
