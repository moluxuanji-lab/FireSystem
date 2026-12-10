"""Check real QtTest reports for the native copy and separate GUI processes."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile


def run_report(command, wanted, report, env):
    child = subprocess.run([*command, "-o", f"{report},txt"], stdout=subprocess.PIPE,
                           stderr=subprocess.STDOUT, env=env, timeout=120)
    transport = child.stdout.decode("utf-8")
    if not report.is_file():
        raise RuntimeError(f"QtTest report missing for {wanted} (exit={child.returncode})\n{transport}")
    result = report.read_text(encoding="utf-8")
    combined = result + "\n" + transport
    observed = set(re.findall(
        r"^PASS\s+:\s*(?:(?:tst_settings_ui|tst_project_copy)::)?([A-Za-z0-9_]+::[A-Za-z0-9_]+)\(\)[ \t]*$",
        result, flags=re.MULTILINE))
    missing = sorted(set(wanted) - observed)
    if child.returncode or "QWARN" in combined or "FAIL!" in combined or missing:
        raise RuntimeError(f"QtTest failed (exit={child.returncode}, missing={missing})\n{combined}")
    print(result)


def verify(scratch, args):
    root = Path(scratch)
    if args[0] == "--native":
        wanted = ["TestProjectCopy::" + name for name in (
            "onlyNewIdentityAndDefinitions", "workbenchStateIsIsolated",
            "destinationCollisionAndNoPartialWrite", "concurrentProcessesPublishOneCompletePackage")]
        run_report([str(Path(args[1]).resolve())], wanted, root / "native.qtest.txt", os.environ)
        return
    runner, qml_dir = [Path(arg).resolve() for arg in args]
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(root))
    for part in ("author", "copy", "copy_reader"):
        name = f"PortableHandoff::test_{part}"
        run_report([str(runner), "-input", str(qml_dir), name], [name], root / f"{part}.qtest.txt", env)


if __name__ == "__main__":
    if len(sys.argv) != 3:
        raise SystemExit("usage: test_project_copy_gui.py <Qt runner> <QML tests> | --native <Qt runner>")
    with tempfile.TemporaryDirectory() as scratch:
        verify(scratch, sys.argv[1:])
