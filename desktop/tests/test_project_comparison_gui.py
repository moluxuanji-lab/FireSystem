"""A Qt author saves two snapshots and a separate Qt reviewer compares them."""
from argparse import ArgumentParser
import hashlib
import json
import os
import re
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
    originals = None
    for side in ("author", "reader"):
        name = f"HandoffComparison::test_{side}"
        log = out / f"{side}.log"
        report = out / f"{side}.qtest.txt"
        # A result from a prior use of --out is not evidence for this process.
        report.unlink(missing_ok=True)
        with log.open("wb") as capture:
            process = subprocess.Popen([str(exe), "-input", str(qml), name,
                                        "-o", f"{report},txt"],
                                       stdout=capture, stderr=subprocess.STDOUT, env=runtime)
            code = process.wait(timeout=120)
        # GUI-subsystem QuickTest need not write its test report to stdout on Windows.
        transport = log.read_text(encoding="utf-8")
        if not report.is_file():
            raise RuntimeError(f"{name}: QtTest report missing (exit={code})\n{transport}")
        report_text = report.read_text(encoding="utf-8")
        combined = report_text + "\n" + transport
        # QuickTest includes the executable's suite name before the QML case.
        result_line = re.compile(r"PASS\s+:\s*(?:tst_settings_ui::)?" + re.escape(name) + r"\(\)\s*")
        if not report_text.strip() or not any(result_line.fullmatch(line) for line in report_text.splitlines()):
            raise RuntimeError(f"{name}: expected PASS missing from QtTest report (exit={code})\n{combined}")
        if code or "QWARN" in combined or "FAIL!" in combined:
            raise RuntimeError(f"{name}: QtTest child exit={code}\n{combined}")
        assert sha(exe) == runner_hash
        runs.append({"side": side, "pid": process.pid, "sha256": runner_hash})
        hashes = {name: sha(out / name) for name in ("left.fshandoff", "right.fshandoff")}
        if originals is None:
            originals = hashes
        else:
            assert originals == hashes, "reviewer modified an original file"
    a,b = [json.loads((out / f"{side}.fshandoff").read_bytes()) for side in ("left","right")]
    assert a["project"]["projectId"] == b["project"]["projectId"]
    assert a["project"]["name"] == b["project"]["name"]
    assert a["project"]["can"]["bitrate"] == 250000 and b["project"]["can"]["bitrate"] == 500000
    assert a["scenarios"]["cases"][0]["endMs"] == 600 and b["scenarios"]["cases"][0]["endMs"] == 700
    evidence = {"originalSha256": originals, "runs": runs, "projectId": a["project"]["projectId"]}
    (out / "review-result.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    print("PASS: GUI-authored packages compared in a second process with kept originals", evidence)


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
