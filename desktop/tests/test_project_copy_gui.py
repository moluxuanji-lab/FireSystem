"""Exercise offline save-as and normal import in distinct Qt application processes."""
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

runner, qml_dir = [Path(arg).resolve() for arg in sys.argv[1:]]
with tempfile.TemporaryDirectory() as scratch:
    root = Path(scratch)
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(root))
    for part in ("author", "copy", "copy_reader"):
        name = f"PortableHandoff::test_{part}"
        report = root / f"{part}.qtest.txt"
        child = subprocess.run([str(runner), "-input", str(qml_dir), name, "-o", f"{report},txt"],
                               stdout=subprocess.PIPE, stderr=subprocess.STDOUT, env=env, timeout=120)
        transport = child.stdout.decode("utf-8")
        if not report.is_file():
            raise RuntimeError(f"QtTest report missing for {name} (exit={child.returncode})\n{transport}")
        result = report.read_text(encoding="utf-8")
        combined = result + "\n" + transport
        expected = re.compile(r"PASS\s+:\s*(?:tst_settings_ui::)?" + re.escape(name) + r"\(\)\s*")
        if child.returncode or "QWARN" in combined or "FAIL!" in combined or not any(
                expected.fullmatch(line) for line in result.splitlines()):
            raise RuntimeError(f"QtTest failed for {name} (exit={child.returncode})\n{combined}")
        print(result)
