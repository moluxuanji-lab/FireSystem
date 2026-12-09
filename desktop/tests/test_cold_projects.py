"""Two disjoint Qt GUI processes; no edits to JSON and no hardware I/O."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

def proof(exe, tests, out):
    def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
    env = dict(os.environ, QT_QPA_PLATFORM="offscreen", QT_QUICK_BACKEND="software",
               FIRESYSTEM_QML_EVIDENCE_DIR=str(out))
    before = sha(exe)
    processes = []
    for stage, qml, cases in [
        ("author", "qml", ["SettingsUI::test_build_two_graphs_from_empty_controls"]),
        ("cold-reader", "cold_gui", ["ColdProject::test_open_switch_and_resave"])]:
        log = out / (stage + ".log")
        with log.open("w", encoding="utf-8") as f:
            p = subprocess.Popen([str(exe), "-input", str(tests/qml), *cases, "-o", "-,txt"],
                                 env=env, stdout=f, stderr=subprocess.STDOUT)
            code = p.wait(timeout=120)
        text=log.read_text(encoding="utf-8",errors="replace")
        if code or "FAIL!" in text or "QWARN" in text or not any("PASS " in line and cases[0] in line for line in text.splitlines()):
            raise RuntimeError(f"{stage}: {text}")
        processes.append({"phase":stage,"pid":p.pid,"exit":code,"sha256":sha(exe)})
    assert all(p["sha256"]==before for p in processes)
    files={}
    for k in ["widetemp-sim","two-zone-sim"]:
        orig, reopened=out/(k+".json"), out/("cold-"+k+".json")
        assert json.loads(orig.read_text(encoding="utf-8"))==json.loads(reopened.read_text(encoding="utf-8"))
        files[k]=[sha(orig),sha(reopened)]
    report={"processes":processes,"files":files,"sameExecutable":True,"backend":"Linux/Qt offscreen" if os.name=="posix" else "Qt offscreen","physical":False}
    (out/"cross-process.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    print("PASS: GUI author exited; separate GUI process imported, loaded, switched and re-exported A/B/A.",report)

if __name__=="__main__":
    parser=argparse.ArgumentParser(); parser.add_argument("exe",type=Path);parser.add_argument("tests",type=Path)
    parser.add_argument("--out",type=Path);args=parser.parse_args()
    if args.out:
        args.out.mkdir(parents=True,exist_ok=True);proof(args.exe.resolve(),args.tests.resolve(),args.out.resolve())
    else:
        with tempfile.TemporaryDirectory() as temp: proof(args.exe.resolve(),args.tests.resolve(),Path(temp))
