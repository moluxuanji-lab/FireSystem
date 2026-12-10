"""Use two disjoint Qt tests to author and then reopen a locally saved casebook."""
import argparse
import hashlib
import json
import os
import subprocess
import tempfile
from pathlib import Path


def run(executable, qml_dir, output):
    def sha(path):
        return hashlib.sha256(path.read_bytes()).hexdigest()

    file_sha = sha(executable)
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(output))
    runs = []
    for test in ("test_author", "test_reader"):
        label = f"ScenarioWorkbench::{test}"
        log = output / f"{test}.log"
        with log.open("wb") as destination:
            proc = subprocess.Popen([str(executable), "-input", str(qml_dir), label, "-o", "-,txt"],
                                    stdout=destination, stderr=subprocess.STDOUT, env=env)
            code = proc.wait(timeout=120)
        data = log.read_text(encoding="utf-8", errors="replace")
        if code or "QWARN" in data or "FAIL!" in data or not any(
            "PASS " in line and label in line for line in data.splitlines()
        ):
            raise RuntimeError(f"{label}: {data}")
        assert sha(executable) == file_sha
        runs.append({"phase": test, "pid": proc.pid, "exit": code, "sha256": file_sha})
    books = list((output / "scenario-ui-storage").glob("scenario-book-*.json"))
    assert len(books) == 1
    saved = json.loads(books[0].read_text(encoding='utf-8'))
    assert saved["projectId"] == "3-isolated-greenhouse"
    assert len(saved["cases"]) == 2
    assert [saved["reports"][case["id"]]["status"] for case in saved["cases"]] == ["pass", "fail"]
    evidence = {"runs": runs, "bookSha256": sha(books[0]), "projectSha256": sha(output / "greenhouse.json")}
    (output / "fixture-report.json").write_text(json.dumps(evidence, indent=2), encoding="utf-8")
    print("PASS: created, evaluated, saved and cold-reopened two GUI cases; checked freshness and project isolation.", evidence)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("executable", type=Path)
    parser.add_argument("qml_dir", type=Path)
    parser.add_argument("--out", type=Path)
    args = parser.parse_args()
    if args.out:
        args.out.mkdir(parents=True, exist_ok=True)
        run(args.executable.resolve(), args.qml_dir.resolve(), args.out.resolve())
    else:
        with tempfile.TemporaryDirectory() as tmp:
            run(args.executable.resolve(), args.qml_dir.resolve(), Path(tmp))
