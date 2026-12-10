"""Two fresh GUI user data locations, one user-selected portable package."""
from argparse import ArgumentParser
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile


def verify(exe, qml, out):
    def sha(path):
        return hashlib.sha256(path.read_bytes()).hexdigest()

    runtime = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
                   FIRESYSTEM_QML_EVIDENCE_DIR=str(out))
    runs = []
    runner_hash = sha(exe)
    for side in ("author", "reader"):
        name = f"PortableHandoff::test_{side}"
        log = out / f"{side}.log"
        with log.open("wb") as capture:
            process = subprocess.Popen([str(exe), "-input", str(qml), name, "-o", "-,txt"],
                                       stdout=capture, stderr=subprocess.STDOUT, env=runtime)
            code = process.wait(timeout=120)
        text = log.read_text(encoding="utf-8", errors="replace")
        if code or "QWARN" in text or "FAIL!" in text or not any(
            "PASS " in line and name in line for line in text.splitlines()
        ):
            raise RuntimeError(f"{name}: {text}")
        assert sha(exe) == runner_hash
        runs.append({"side": side, "pid": process.pid, "sha256": runner_hash})
    file = out / "author.fshandoff"
    package = json.loads(file.read_text(encoding='utf-8'))
    original = json.loads((out / "without-cases.fshandoff").read_text(encoding='utf-8'))
    exported_json = json.loads((out / "reader-classic-project.json").read_text(encoding='utf-8'))
    assert package["project"] == exported_json == original["project"]
    assert original["scenarios"]["cases"] == []
    assert set(package) == {"format", "version", "project", "scenarios", "integrity"}
    assert set(package["scenarios"]) == {"projectId", "graphSha256", "projectSha256", "cases"}
    assert len(package["scenarios"]["cases"]) == 2
    evidence = {"package": sha(file), "runs": runs, "projectId": exported_json["projectId"]}
    (out / "handoff-result.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    print("PASS: actual Qt author and clean receiver opened a single handoff package and re-ran both cases.", evidence)


if __name__ == "__main__":
    args = ArgumentParser()
    args.add_argument("exe", type=Path)
    args.add_argument("qml", type=Path)
    args.add_argument("--out", type=Path)
    a = args.parse_args()
    if a.out:
        a.out.mkdir(parents=True, exist_ok=True)
        verify(a.exe.resolve(), a.qml.resolve(), a.out.resolve())
    else:
        with tempfile.TemporaryDirectory() as directory:
            verify(a.exe.resolve(), a.qml.resolve(), Path(directory))
