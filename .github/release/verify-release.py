#!/usr/bin/env python3
"""Fail closed on an incomplete or mis-versioned tagged Release."""
from hashlib import sha256
import json
import os
from pathlib import Path
import re
import sys


def require(condition, message):
    if not condition:
        raise SystemExit(message)


def validate(directory, cmake_file, tag, source, workflow, workflow_ref, run, board):
    cmake = cmake_file.read_text(encoding="utf-8")
    versions = re.findall(r"^project\(FireSystem\s+VERSION\s+([0-9]+\.[0-9]+\.[0-9]+)\b", cmake, flags=re.M)
    require(len(versions) == 1 and tag == f"v{versions[0]}",
            f"Release tag {tag!r} does not match the desktop CMake project version")
    require(bool(re.fullmatch(r"[a-f0-9]{40}", source)) and bool(re.fullmatch(r"[a-f0-9]{40}", workflow)),
            "Invalid release source/workflow SHA")
    base = f"FireSystem-{versions[0]}"
    expected = {
        "windows-x64": {f"{base}-windows-x64-portable.zip", f"{base}-windows-x64-setup.exe"},
        "linux-x64": {f"{base}-linux-x64-portable.tar.gz", f"{base}-linux-x64-installer.run"},
        "macos-arm64": {f"{base}-macos-arm64-portable.zip", f"{base}-macos-arm64-installer.dmg"},
        board: {f"{base}-firmware-{role}-{board}.{suffix}"
                for role in ("app", "boot") for suffix in ("bin", "hex")},
    }
    entries = {entry.name: entry for entry in directory.iterdir()}
    manifests = {f"provenance-{platform}.json" for platform in expected}
    files = set().union(*expected.values(), manifests)
    require(set(entries) == files,
            f"Release staging set mismatch: missing {sorted(files - entries.keys())}, unexpected {sorted(entries.keys() - files)}")
    require(all(entry.is_file() and not entry.is_symlink() for entry in entries.values()),
            "Release staging contains a non-regular file")

    for platform, names in expected.items():
        manifest = json.loads(entries[f"provenance-{platform}.json"].read_text(encoding="utf-8"))
        identity = {"platform": platform, "productSourceSha": source, "workflowSha": workflow,
                    "workflowRef": workflow_ref, "workflowRunId": run}
        require(isinstance(manifest, dict) and all(manifest.get(key) == value for key, value in identity.items()),
                f"Release provenance mismatch for {platform}")
        assets = manifest.get("assets")
        require(isinstance(assets, list) and all(isinstance(asset, dict) for asset in assets),
                f"Invalid provenance asset list for {platform}")
        observed = [asset.get("name") for asset in assets]
        require(len(observed) == len(names) and all(isinstance(name, str) for name in observed) and set(observed) == names,
                f"Manifest asset set mismatch for {platform}")
        for asset in assets:
            file = entries[asset["name"]]
            with file.open("rb") as stream:
                digest = sha256()
                for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                    digest.update(chunk)
            size = file.stat().st_size
            require(size > 0 and asset.get("bytes") == size and asset.get("sha256") == digest.hexdigest(),
                    f"Release SHA-256 or size mismatch: {file.name}")
    print(f"Verified {tag}: {len(files) - len(manifests)} release files and {len(manifests)} provenance records")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: verify-release.py <staging directory> <desktop CMakeLists.txt>")
    validate(Path(sys.argv[1]), Path(sys.argv[2]), os.environ["GITHUB_REF_NAME"],
             os.environ["BUILD_SOURCE_SHA"], os.environ["GITHUB_WORKFLOW_SHA"], os.environ["GITHUB_WORKFLOW_REF"],
             os.environ["GITHUB_RUN_ID"], os.environ["FIRMWARE_BOARD"])
