"""Use two real Qt processes and check that reviewing does not write any artifact."""
import hashlib
import json
import os
from pathlib import Path
import sys
import tempfile

from test_project_copy_gui import run_report


def verify(runner, qml, directory):
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(directory))
    command = [str(runner.resolve()), "-input", str(qml.resolve())]
    author = "ReplayReceiptWorkbench::test_author"
    run_report([*command, author], [author], directory / "author.qtest.txt", env)
    paths = [directory / name for name in ("receipt.fsreceipt", "left.fshandoff", "right.fshandoff")]
    raw = paths[0].read_bytes()
    receipt = json.loads(raw)
    if receipt["observation"]["right"]["status"] != "fail" or "不能进入凭条的工程名".encode() in raw:
        raise RuntimeError("receipt leaked data or lost the recorded failure")
    digests = [hashlib.sha256(file.read_bytes()).digest() for file in paths]
    reader = "ReplayReceiptWorkbench::test_cold_reviewer"
    run_report([*command, reader], [reader], directory / "reader.qtest.txt", env)
    if digests != [hashlib.sha256(file.read_bytes()).digest() for file in paths]:
        raise RuntimeError("original bytes changed while reading the receipt")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as scratch:
        verify(Path(sys.argv[1]), Path(sys.argv[2]), Path(scratch))
