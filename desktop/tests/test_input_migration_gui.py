"""Two fresh Qt processes reopen the same input migration store."""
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
        name = f"TypedInputMigration::test_{side}"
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
    path, = (out / "scenario-ui-storage" / "input-migrations").glob("*.fsmigration")
    checkpoint = json.loads(path.read_bytes())
    original = json.loads((out / "source-project.json").read_bytes())
    exported = json.loads((out / "migrated-project.fshandoff").read_bytes())
    assert checkpoint["before"]["project"] == original
    assert checkpoint["after"] == exported
    assert checkpoint["priorBook"]["reports"]["case-1"]["status"] == "pass"
    evidence = {"checkpointSha256": sha(path), "runs": runs, "projectId": original["projectId"]}
    (out / "migration-result.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    print("PASS: actual Qt writer and later process reopened original and migrated versions", evidence)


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
