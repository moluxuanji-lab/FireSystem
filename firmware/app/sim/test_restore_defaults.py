"""Exercise launch-time factory profile through a private virtual flash file."""
import argparse, hashlib, json, os, subprocess, tempfile
from pathlib import Path

def main():
    p=argparse.ArgumentParser()
    for key in ("desktop","station","projects","evidence"):p.add_argument("--"+key,required=True,type=Path)
    a=p.parse_args();a.station=a.station.resolve();a.desktop=a.desktop.resolve();evidence={}
    def compile(name):
        x=subprocess.run([a.desktop,"--compile-project-simulation"],input=(a.projects/(name+".json")).read_bytes(),check=True,capture_output=True)
        return bytes.fromhex(x.stdout.decode().strip())
    w,z=compile("widetemp-sim"),compile("two-zone-sim")
    with tempfile.TemporaryDirectory() as root:
        d=Path(root);f=d/"factory.bin";f.write_bytes(w)
        def run(name,args,required=(),forbidden=(),factory=True):
            env=dict(os.environ,FIRESYSTEM_NATIVE_PERSISTENCE="1")
            env.pop("FIRESYSTEM_NATIVE_FACTORY_FILE",None)
            if factory:env["FIRESYSTEM_NATIVE_FACTORY_FILE"]=str(f)
            r=subprocess.run([a.station,"-flash="+str(d/"nv.bin")],text=True,
                input="\n".join(args+["end"])+"\n",capture_output=True,cwd=d,env=env,timeout=10,check=True)
            evidence[name]=r.stdout.splitlines()
            assert all(x in r.stdout for x in required) and not any(x in r.stdout for x in forbidden),(name,r.stdout,r.stderr)
            return bytes.fromhex("".join(l.split()[2] for l in evidence[name] if l.startswith("BYTES ")))
        run("blank-rejected",["restore-defaults"],["ERR no-project"])
        run("installed-alternate",["project "+z.hex(),"links"],["mode=dhcp","generation=1"])
        run("no-trusted-defaults",["restore-defaults","links"],["ERR no-approved-factory-profile","mode=dhcp","generation=1"],factory=False)
        run("failed-submission-and-no-marker",["restore-defaults timeout","restore-defaults interrupted","restore-defaults nv-cut-marker","links"],
            ["ERR timeout","ERR interrupted","ERR simulated-flash-commit","generation=1","mode=dhcp"],["factory-restored"])
        assert run("restore-and-read",["restore-defaults","links","project-read"],["factory-restored generation=2","mode=static"])==w and w!=z
        assert run("read-in-new-process",["restart-sim","links","project-read"],["generation=2","mode=static"],["generation=3"])==w
    a.evidence.write_text(json.dumps({"traces":evidence,"defaultSHA256":hashlib.sha256(w).hexdigest()},indent=2),encoding="utf8")
    print("PASS six native factory sessions, exact bytes and retained revision")
if __name__=="__main__":main()
