"""Actual GUI-exported bindings -> independent virtual station -> rules; never physical I/O."""
import argparse, binascii, hashlib, json, subprocess
from pathlib import Path

def main():
    p=argparse.ArgumentParser()
    for key in ["desktop","station","project","evidence"]: p.add_argument("--"+key,required=True,type=Path)
    a=p.parse_args()
    def encode(data, good=True):
        r=subprocess.run([a.desktop,"--compile-project-simulation"],input=json.dumps(data),text=True,capture_output=True)
        assert (r.returncode==0)==good,(r.returncode,r.stderr)
        return r.stdout.strip()
    doc=json.loads(a.project.read_text());raw=encode(doc)
    rejected=[]
    for title,field,value in [("unmapped","input","missing"),("filtered","id",23),("offset","offset",8),("type","codec","bit2")]:
        clone=json.loads(json.dumps(doc));clone["rxMap"][0][field]=value;encode(clone,False);rejected.append(title)
    img=bytearray.fromhex(raw); assert img[:5]==b"FSC1\x02"
    img[-4-8*len(doc["rxMap"])+1]=255 # first binding target; deliberately invalid reference in synthetic package
    img[-4:]=(binascii.crc32(img[:-4])&0xffffffff).to_bytes(4,"little")
    cases=[]
    def add(s,refs=[],absent=[]):cases.append((s,refs,absent))
    add("project "+raw,["OK"]);add("project "+img.hex(),["ERR image"]);add("links",["generation=1"])
    add("can-frame std 801 250000 0500",["FRAME filtered"])
    add("can-frame ext 801 500000 0500",["FRAME filtered"])
    add("can-frame std 801 500000 05",["ERR input"])
    add("serial-frame 9600 8 0 1 9 2D00",["framing-mismatch"]);add("serial-frame 115200 8 0 1 8 2D00",["MAPPED inputs=0"])
    add("run 1",["time=0"],["ALARM"]);add("status",["INPUT 0 unknown","INPUT 1 unknown","INPUT 4 unknown"])
    add("can-frame std 801 500000 0500",["MAPPED inputs=2"]);add("can-frame std 801 500000 0001",["ERR duplicate"])
    add("serial-frame 115200 8 0 1 9 FF",["ERR input"]);add("serial-frame 115200 8 0 1 9 FEFF",["MAPPED inputs=1"])
    add("run 1",["time=100"],["ALARM"]);add("status",["INPUT 0 value=5","INPUT 1 value=-2","INPUT 4 value=0"])
    add("serial-frame 115200 8 0 1 9 2D00",["MAPPED inputs=1"]);add("run 1",["ALARM code=ZONE.A.JOINT","CUSTOM code=USER.ZONE_A_CONTEXT","OUTPUT-START physical=DO11","NOTE 双区联合确认","CONTEXT pin=AI19 value=45"])
    add("can-frame ext 419386085 500000 01",["MAPPED inputs=1"]);add("run 1",["ALARM code=ZONE.B.WARNING","CUSTOM code=USER.ZONE_B_WARNING"])
    add("run 120",["AUDIT stale "]);add("status",["INPUT 0 unknown","INPUT 1 unknown","INPUT 2 unknown","INPUT 4 unknown"])
    # Separate named archive created through the GUI on the same generic workbench.
    # Change W's name AND filename; names have no effect on its compiled image.
    wdoc=json.loads((a.project.parent/"gui-w-bus-bound.json").read_text());wimage=encode(wdoc)
    wdoc["name"]="renamed scope";wdoc["projectId"]="renamed-wt";assert encode(wdoc)==wimage
    for _ in range(2):
        add("project "+wimage,["OK"])
        add("can-frame std 801 500000 50",["FRAME filtered"])
        add("serial-frame 9600 8 0 1 9 00",["MAPPED inputs=8"]);add("can-frame std 801 250000 50",["MAPPED inputs=1"])
        add("run 100",["time=9900"],["ALARM"]);add("run 1",["time=10000","ALARM code=LOCAL.ALARM","OUTPUT-START physical=DO1"])
        add("run 401",["OUTPUT-END physical=DO1"])
    add("end",["BYE"])
    r=subprocess.run([a.station],input="\n".join(c[0] for c in cases)+"\n",text=True,capture_output=True,timeout=8,check=True)
    chunks=[];cur=[]
    for line in r.stdout.splitlines():
        if not line or line.startswith(("***","READY ")):continue
        cur.append(line)
        if line in ["OK","BYE"] or line.startswith("ERR "):chunks.append(cur);cur=[]
    assert len(chunks)==len(cases)
    report=[]
    for (cmd,yes,no),rows in zip(cases,chunks):
        text="\n".join(rows);assert all(x in text for x in yes) and not any(x in text for x in no),(cmd,yes,no,rows)
        report.append(dict(command=cmd.split(" ")[0]+" <fixture>" if cmd.startswith("project ") else cmd,expect=yes,reject=no,receipt=rows))
    a.evidence.write_text(json.dumps(dict(mode="isolated bytes only; no manual samples; virtual addressed RS485 payload, not production protocol",desktop=hashlib.sha256(a.desktop.read_bytes()).hexdigest(),station=hashlib.sha256(a.station.read_bytes()).hexdigest(),compileRejected=rejected,steps=report),indent=2))
    print(f"PASS: {len(cases)} bus-to-rule steps, {len(rejected)} compilation rejections; two alarm paths, atomicity and freshness.")
if __name__=="__main__": main()
