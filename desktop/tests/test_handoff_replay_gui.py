"""Replay a left case in a separate FireSystem process with real QtTest evidence."""
import hashlib
import os
from pathlib import Path
import sys
import tempfile

from test_project_copy_gui import run_report


def verify(runner, ui, scratch):
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(scratch))
    reader_args = [str(runner.resolve()), "-input", str(ui.resolve())]
    files = [scratch / f"{side}.fshandoff" for side in ["left", "right"]]
    author = "HandoffReplayWorkbench::test_author"
    run_report([*reader_args, author], [author], scratch / "author.qtest.txt", env)
    before = [hashlib.sha256(file.read_bytes()).digest() for file in files]
    reader = "HandoffReplayWorkbench::test_reader"
    run_report([*reader_args, reader], [reader], scratch / "reader.qtest.txt", env)
    if before != [hashlib.sha256(file.read_bytes()).digest() for file in files]:
        raise RuntimeError("the reader replaced a selected original")


if __name__ == "__main__":
    with tempfile.TemporaryDirectory() as directory:
        verify(Path(sys.argv[1]), Path(sys.argv[2]), Path(directory))
