"""Use GUI-exported W / Z profiles. No desktop process participates in control."""
import argparse,hashlib,json,subprocess
from pathlib import Path
def main():
    p=argparse.ArgumentParser()
    for k in ("desktop","controller","profiles","evidence"):p.add_argument("--"+k,required=True,type=Path)
    a=p.parse_args();sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest();before=[sha(a.desktop),sha(a.controller)]
    w,z=[json.loads((a.profiles/(n+".json")).read_text())for n in ("widetemp-sim","two-zone-sim")]
    rz=dict(z,name="renamed simulation",projectId="renamed-fixture")
    imgs=[subprocess.run([a.desktop,"--compile-project-simulation"],input=json.dumps(v),text=True,capture_output=True,check=True).stdout.strip() for v in [w,z,rz,w]]
    assert imgs[1]==imgs[2]and imgs[0]==imgs[3]and imgs[0]!=imgs[1]
    cases=[]
    def add(msg,*want):cases.append((msg,want))
    for i,im in enumerate(imgs):
        add("project "+im,"AUDIT profile-loaded");add("links","mode="+("static"if i in (0,3)else"dhcp"))
        if i in (0,3):
            for k,v in dict(AI3=80,DI1=0,DI2=0,DI3=0,DI4=0,DI5=0,DI6=0,DI7=0,DI8=0).items():add(f"sample {k} {v}")
            add("run 101","RUN scans=101 time=10000","OUTPUT-START physical=DO1","ALARM code=LOCAL.ALARM")
            for k,v in dict(DI1=1,DI3=1,AI3=20).items():add(f"sample {k} {v}")
            add("run 315","OUTPUT-END physical=DO1","RUN scans=315 time=41500")
        else:
            for k,v in dict(AI17=4,AI19=44,DI24=1,DI26=0,DI28=0).items():add(f"sample {k} {v}")
            add("run 1","ALARM code=ZONE.B.WARNING","RUN scans=1 time=0");add("sample AI19 45")
            add("run 1","ALARM code=ZONE.A.JOINT","OUTPUT-START physical=DO11")
            add("run 100","OUTPUT-END physical=DO11","ZONE.A.NO_ACK")
    add("end","BYE")
    raw=subprocess.run([a.controller],input="\n".join(c for c,_ in cases)+"\n",text=True,capture_output=True,timeout=15,check=True).stdout
    parts=[];part=[]
    for line in raw.splitlines():
        if not line or line.startswith(("READY ","***")):continue
        part.append(line)
        if line in ("OK","BYE")or line.startswith("ERR "):parts.append(part);part=[]
    assert len(parts)==len(cases);evidence=[]
    for(c,want),one in zip(cases,parts):
        assert not any(l.startswith("ERR ")for l in one),(c[:30],one)
        for x in want:assert x in "\n".join(one),(c[:30],x,one)
        evidence.append(dict(command=c if not c.startswith("project ")else"install project "+hashlib.sha256(bytes.fromhex(c[8:])).hexdigest(),expected=want,actual=one))
    assert before==[sha(a.desktop),sha(a.controller)]
    a.evidence.write_text(json.dumps(dict(method="one native simulator process; each desktop compilation exited before boot; GUI exports; no physical equipment",desktopSHA=before[0],controllerSHA=before[1],inputHashes={n:sha(a.profiles/(n+".json"))for n in("widetemp-sim","two-zone-sim")},sequence=["W","Z","renamed Z","W"],frames=evidence),indent=2))
    print("PASS: GUI profiles W → Z → renamed Z → W on one native simulator; controller autonomous scan loop; fixed binaries")
if __name__=="__main__":main()
