"""Run real graph connection UI tests and require their genuine QtTest report."""
import os
from pathlib import Path
import sys
import tempfile

from test_project_copy_gui import run_report


def verify(runner, gui):
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software")
    required = [f"GraphLinkWorkbench::test_{case}" for case in (
        "typed_preview_cancel_and_commit", "pending_row_and_stale_preview",
        "project_switch_blocks_old_page", "project_switch_clears_replay_without_preview",
        "draft_then_explicit_apply")]
    with tempfile.TemporaryDirectory() as scratch:
        run_report([str(runner.resolve()), "-input", str(gui.resolve())], required,
                   Path(scratch) / "graph-connection.qtest.txt", env)


if __name__ == "__main__":
    verify(Path(sys.argv[1]), Path(sys.argv[2]))
