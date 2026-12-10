"""Exercise the focused offline scan inspector via Qt QuickTest controls."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

test_name = "ScenarioWorkbench::test_scanInspection"
runner, qml_dir = [Path(arg).resolve() for arg in sys.argv[1:]]
with tempfile.TemporaryDirectory() as scratch:
    root = Path(scratch)
    report = root / "inspection.qtest.txt"
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(root))
    child = subprocess.run([str(runner), "-input", str(qml_dir), test_name, "-o", f"{report},txt"],
                           stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env, timeout=120)
    transport = child.stdout.decode("utf-8")
    if not report.is_file():
        raise RuntimeError(f"QtTest report missing for {test_name} (exit={child.returncode})\n{transport}")
    result = report.read_text(encoding="utf-8")
    combined = result + "\n" + transport
    expected = re.compile(r"PASS\s+:\s*(?:tst_settings_ui::)?" + re.escape(test_name) + r"\(\)\s*")
    if child.returncode or "QWARN" in combined or "FAIL!" in combined or not any(
            expected.fullmatch(line) for line in result.splitlines()):
        raise RuntimeError(f"QtTest failed for {test_name} (exit={child.returncode})\n{combined}")
    print(result)
