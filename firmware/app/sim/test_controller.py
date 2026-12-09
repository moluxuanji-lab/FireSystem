"""Verify two distinct memory-only traces on one Zephyr executable without recompiling."""
import argparse, hashlib, json, subprocess
from pathlib import Path

def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()

def analog(name,pin,ttl):
    return dict(id=name,physical=pin,kind="analog",ttlMs=ttl)
def digital(name,pin):
    return dict(id=name,physical=pin,kind="digital",ttlMs=500)
def node(id,op,**fields):
    return dict(id=id,op=op,**fields)
def action(id,when,op,**fields):
    return dict(id=id,when=when,op=op,**fields)
def graph(inputs,outputs,nodes,actions):
    return dict(format="firesystem.scan-graph",version=1,scanMs=100,inputs=inputs,
                outputs=outputs,flags=[],nodes=nodes,actions=actions)
def main():
    ap=argparse.ArgumentParser();ap.add_argument("--desktop",required=True);ap.add_argument("--controller",required=True);ap.add_argument("--evidence");a=ap.parse_args()
    w=graph([analog("temperature","AI3",20000)],[],[node("hot","ge",input="temperature",value=80),
        node("confirmed","held",a="hot",ms=10000)], [action("firstAlarm","confirmed","alarm",code="LEVEL1")])
    z=graph([digital("a1","DI2"),digital("a2","DI8"),digital("b","DI4")],
        [dict(id="indicator",physical="DO7",maxPulseMs=300)],[node("a","eq",input="a1",value=1),
         node("b","eq",input="a2",value=1),node("joint","and",a="a",b="b"),node("other","eq",input="b",value=1)],
        [action("aAlarm","joint","alarm",code="ZONE.A.JOINT"),action("aLamp","joint","pulse",output="indicator",ms=300),
         action("bInfo","other","log",code="USER.ZONE_B")])
    def compile(g):
        proc=subprocess.run([a.desktop,"--compile-simulation"],input=json.dumps(g),text=True,capture_output=True,timeout=10,check=True)
        image=bytes.fromhex(proc.stdout);assert image.startswith(b"FSG1");return image.hex()
    before=[sha(a.desktop),sha(a.controller)];wa,za=compile(w),compile(z)
    assert wa!=za
    commands=["id","status","install "+wa,"sample AI3 80","sample AI3 77","tick 0"]
    commands += [f"tick {i}" for i in range(100,10001,100)]
    bad=wa[:-2]+("00" if wa[-2:]!="00" else "ff")
    commands+=["install "+bad,"install "+wa[:-4],"status","install "+za,"sample 0 1","tick 0","status",
        "sample DI8 1","sample DI4 1","tick 100","status","install "+wa,"tick 150","tick 200","tick 300","tick 400","status",
        "install "+wa,"sample 0 80","tick 0","offline 0","tick 100","status","sample DI8 1","bogus","end"]
    p=subprocess.run([a.controller],input="\n".join(commands)+"\n",capture_output=True,text=True,timeout=8,check=True)
    lines=p.stdout.splitlines()
    groups=[];segment=[]
    for line in lines:
        if line.startswith("READY"): segment=[];continue
        if not segment and (not line or line.startswith("***")):continue
        segment.append(line)
        if line in ("OK","BYE") or line.startswith(("ERR ","ID ")):groups.append(segment);segment=[]
    assert len(groups)==len(commands),(p.stdout,len(groups),len(commands))
    pairs=list(zip(commands,groups)); events=lambda g:[x for x in g if x.startswith("AUDIT action")]
    def answer(key,occ=0):return [s for c,s in pairs if c==key][occ]
    assert answer("id")[0].startswith("ID FSSIM/1") and "uid=unavailable" in answer("id")[0]
    assert answer("status")==["ERR no-profile"] and answer("sample AI3 77")==["ERR duplicate"]
    assert not any(events(g) for c,g in pairs[:105] if c.startswith("tick"))
    assert events(answer("tick 9900"))==[] and events(answer("tick 10000"))==["AUDIT action time=10000 index=0"]
    assert answer("install "+bad)==["ERR image"] and answer("install "+wa[:-4])==["ERR image"]
    assert "STATUS generation=1 time=10000 scanMs=100" in answer("status",1)
    assert events(answer("tick 0",1))==[] and "OUTPUT 0 command=0" in answer("status",2)
    assert len(events(answer("tick 100",1)))==3 and "OUTPUT 0 command=1" in answer("status",3)
    assert answer("install "+wa,1)==["ERR active"] and answer("tick 150")==["ERR time"]
    assert "AUDIT expired time=400 index=0" in answer("tick 400",1) and "OUTPUT 0 command=0" in answer("status",4)
    assert "STATUS generation=3 time=100 scanMs=100" in answer("status",5) and "INPUT 0 unknown" in answer("status",5)
    assert answer("sample DI8 1",1)==["ERR unmapped"]
    assert "OUTPUT-START physical=DO7 durationMs=300" in answer("tick 100",1) and "CUSTOM code=USER.ZONE_B" in answer("tick 100",1)
    assert "ALARM code=LEVEL1" in answer("tick 10000") and "OUTPUT-END physical=DO7" in answer("tick 400",1)
    assert answer("bogus")==["ERR unsupported"] and answer("end")==["BYE"];assert before==[sha(a.desktop),sha(a.controller)]
    evidence=dict(backend="Zephyr native_sim/native/64; in-memory only",desktopSHA256=before[0],controllerSHA256=before[1],
              scope="distinct example graphs A/B/A, not full Widetemp acceptance",images=[wa,za],graphs=[w,z],commands=commands,raw=p.stdout)
    if a.evidence:Path(a.evidence).write_text(json.dumps(evidence,ensure_ascii=False,indent=2)+"\n")
    print("PASS: version, A/B/A, hold boundary, duplicate, corrupt/truncated rollback, active switch, flags/outputs, absent sample, command rejection")
    print(f"desktop={before[0]} controller={before[1]}")
if __name__=="__main__":main()
