"""Raw scripted system-level checks for the *offline* example project profiles."""
import argparse, json, subprocess, hashlib
from pathlib import Path

def main():
    ap=argparse.ArgumentParser()
    for k in ("desktop","controller"):ap.add_argument("--"+k,required=True)
    ap.add_argument("--profiles",type=Path,default=Path(__file__).resolve().parents[3]/"desktop/src/examples/projects")
    ap.add_argument("--evidence",type=Path)
    a=ap.parse_args();proc=lambda cmd,inp:subprocess.run(cmd,input=inp,text=True,capture_output=True,check=True,timeout=10).stdout
    profiles={name:json.loads((a.profiles/(name+".json")).read_text()) for name in ["widetemp-sim","two-zone-sim"]}
    ws="widetemp-sim";zs="two-zone-sim"
    scenarios=[];digest=lambda p:hashlib.sha256(Path(p).read_bytes()).hexdigest();before=[digest(a.desktop),digest(a.controller)]
    def add(id,prof,base,edges,end,yes=(),no=(),exact=()):
        changes=[(0,k,v) for k,v in base.items()]+edges
        m={};[m.update({(t,k):v}) for t,k,v in changes]
        changes=[dict(timeMs=t,physical=k,value=v) for (t,k),v in sorted(m.items())]
        scenarios.append(dict(id=id,project=prof,changes=changes,endMs=end,must=list(yes),never=list(no),exact=list(exact)))
    base=dict(AI3=80,DI1=0,DI2=0,DI3=0,DI4=0,DI5=0,DI6=0,DI7=0,DI8=0)
    add("wt.hold.before",ws,base,[],9900,no=["START:DO1","START:DO2","LOCAL.ALARM"])
    add("wt.hold.exact",ws,base,[],10000,exact=[("START:DO1",10000)],no=["START:DO2"])
    add("wt.hold.interrupted",ws,base,[(6000,"AI3",79),(7000,"AI3",80)],17000,exact=[("START:DO1",17000)])
    add("wt.stale",ws,base,[(4000,"AI3",None)],15000,no=["START:DO1","LOCAL.ALARM"])
    add("wt.low.alternate",ws,dict(base,DI1=1),[],10000,yes=["USER.ALTERNATE_SELECTED"],no=["START:DO1"],exact=[("START:DO2",10000)])
    add("wt.valve.alternate",ws,dict(base,DI5=1),[],10000,no=["START:DO1"],exact=[("START:DO2",10000)])
    add("wt.both.unavailable",ws,dict(base,DI1=1,DI2=1),[],10000,yes=["ASSISTANCE.REQUEST"],no=["START:DO1","START:DO2"])
    add("wt.escalation.120-held",ws,dict(base,AI3=120),[(9000,"AI3",120),(19000,"AI3",120),(19000,"DI1",1),(19000,"DI3",1)],20500,yes=["USER.PRESSURE_DROP_A","ESCALATION.CONFIRMED","START:DO2"])
    add("wt.escalation.120-rerise",ws,base,[(9000,"AI3",80),(15000,"AI3",119),(16000,"AI3",120),(19000,"DI1",1),(19000,"DI3",1),(25000,"AI3",120)],26000,exact=[("START:DO2",26000)])
    add("wt.escalation.peer-assist",ws,dict(base,AI3=120),[(9000,"AI3",120),(19000,"AI3",120),(19000,"DI1",1),(19000,"DI3",1),(29000,"AI3",120),(30000,"DI2",1),(30000,"DI4",1)],31000,yes=["START:DO1","START:DO2","ASSISTANCE.REQUEST"])
    add("wt.feedback.failure",ws,base,[(9000,"AI3",80)],20000,yes=["DISCHARGE.FAIL.A","START:DO2"])
    add("wt.feedback.pressure-not-valve",ws,base,[(9000,"AI3",80),(19000,"DI1",1)],20000,yes=["USER.PRESSURE_DROP_A","VALVE.FEEDBACK.A"],no=["DISCHARGE.FAIL.A"])
    add("wt.temperature.completion",ws,base,[(9000,"AI3",80),(19000,"DI1",1),(19000,"DI3",1),(20000,"AI3",80),(30000,"AI3",80),(40100,"AI3",79)],40100,exact=[("USER.TEMPERATURE_BELOW_LIMIT",40100)])
    borrow=dict(base,AI3=20,DI7=1)
    add("wt.borrow.available",ws,borrow,[],31000,yes=["USER.BORROW_REQUESTED","USER.BORROW_ACCEPTED","USER.BORROW_ROUTED","END:DO1","END:DO2"],exact=[("START:DO1",1000),("START:DO2",1000)])
    add("wt.borrow.unavailable",ws,dict(borrow,DI2=1),[],2000,yes=["USER.BORROW_REJECTED"],no=["START:DO1","START:DO2"])
    add("wt.borrow.withdrawn",ws,borrow,[(500,"DI7",0)],2000,yes=["USER.BORROW_WITHDRAWN","STOP:DO3"],no=["START:DO1","START:DO2"])
    add("wt.feedback.late-does-not-rewrite",ws,base,[(9000,"AI3",80),(20100,"DI1",1),(20100,"DI3",1)],20500,
        yes=["DISCHARGE.FAIL.A"],no=["USER.PRESSURE_DROP_A"])
    add("wt.feedback.unknown-at-check",ws,base,[(9000,"AI3",80),(19900,"DI1",None),(20300,"DI1",1)],20500,
        yes=["USER.PRESSURE_UNKNOWN_A"],no=["USER.PRESSURE_DROP_A","DISCHARGE.FAIL.A"])
    add("wt.help.accepted",ws,dict(base,DI1=1,DI2=1),[(10100,"CAN.A2",1)],10200,
        yes=["ASSISTANCE.REQUEST","USER.ASSISTANCE_ACCEPTED"],no=["USER.ASSISTANCE_REJECTED"])
    add("wt.help.denied",ws,dict(base,DI1=1,DI2=1),[(10100,"CAN.A2",2)],10200,
        yes=["ASSISTANCE.REQUEST","USER.ASSISTANCE_REJECTED"],no=["USER.ASSISTANCE_ACCEPTED"])
    add("wt.help.no-spurious-reply",ws,dict(base,AI3=20),[(100,"CAN.A2",1)],200,no=["USER.ASSISTANCE_ACCEPTED"])
    add("wt.borrow.command-finished",ws,borrow,[],31100,yes=["USER.BORROW_FINISHED","END:DO1","END:DO2"])
    z=dict(AI17=4,AI19=44,DI24=0,DI26=0,DI28=0)
    add("zone.one-input",zs,z,[],0,no=["ZONE.A.JOINT","ZONE.B.WARNING","START:DO11"])
    add("zone.joint",zs,z,[(100,"AI19",45)],100,exact=[("ZONE.A.JOINT",100),("START:DO11",100)])
    add("zone.joint.reverse",zs,dict(z,AI17=0,AI19=45),[(100,"AI17",4)],100,exact=[("ZONE.A.JOINT",100)])
    add("zone.b-only",zs,dict(z,DI24=1),[],0,yes=["ZONE.B.WARNING","USER.ZONE_B_WARNING"],no=["START:DO11","ZONE.A.JOINT"])
    add("zone.no-feedback",zs,dict(z,AI19=45),[],2000,exact=[("ZONE.A.NO_ACK",2000)])
    add("zone.confirmed-feedback",zs,dict(z,AI19=45),[(500,"DI26",1)],2000,yes=["USER.ACK_RECEIVED"],no=["ZONE.A.NO_ACK"])
    add("zone.cancel",zs,dict(z,AI19=45),[(500,"DI28",1)],2000,yes=["USER.CANCEL_REQUESTED","STOP:DO11"],no=["ZONE.A.NO_ACK"])
    evidence=[];fail=[]
    for sc in scenarios:
        g=profiles[sc["project"]]["workflow"]
        req=dict(graph=g,changes=sc["changes"],endMs=sc["endMs"])
        r=json.loads(proc([a.desktop,"--replay-simulation"],json.dumps(req)))
        assert r["ok"],(sc,r)
        def semantics(r):
            o=[]
            for e in r["journal"]["records"]:
                k=e["event"]
                if k in ("PULSE_STARTED","PULSE_FINISHED","PULSE_STOPPED"):
                    k={"PULSE_STARTED":"START:","PULSE_FINISHED":"END:","PULSE_STOPPED":"STOP:"}[k]+e["fields"]["physical"]
                elif e["source"] not in ("user-rule","workflow") or k=="FLAG_CHANGED":continue
                o.append((k,e["timeMs"]))
            return o
        desktop=semantics(r)
        hx=proc([a.desktop,"--compile-simulation"],json.dumps(g)).strip()
        cmds=["install "+hx];ti=0
        for t in range(0,sc["endMs"]+1,g["scanMs"]):
            while ti<len(sc["changes"]) and sc["changes"][ti]["timeMs"]==t:
                v=sc["changes"][ti];ti+=1
                cmds.append("offline "+v["physical"] if v["value"] is None else f"sample {v['physical']} {v['value']}")
            cmds.append("tick "+str(t))
        cmds+=["status","end"];wire=proc([a.controller],"\n".join(cmds)+"\n");actual=[];n=0;cur=0
        for line in wire.splitlines():
            if line.startswith("ERR "):raise AssertionError((sc["id"],cmds[n],line))
            if line=="OK":n+=1;continue
            if n<len(cmds) and cmds[n].startswith("tick "):cur=int(cmds[n].split()[1])
            if line.startswith(("ALARM code=","CUSTOM code=")):actual.append((line.split("=",1)[1],cur))
            elif line.startswith(("OUTPUT-START physical=","OUTPUT-END physical=","OUTPUT-STOP physical=")):
                head,pin=line.split()[:2];actual.append((head[7:]+":"+pin.split("=")[1],cur))
        # Different serializers group simultaneous effects differently; compare multisets per tick.
        co=lambda seq:sorted(seq,key=lambda e:(e[1],e[0])); names=[x[0] for x in actual]
        ok=co(desktop)==co(actual) and all(x in names for x in sc["must"]) and all(x not in names for x in sc["never"]) and all([t for k,t in actual if k==name]==[when] for name,when in sc["exact"])
        if not ok:fail.append((sc["id"],actual,desktop))
        print(sc["id"],"PASS" if ok else "FAIL")
        evidence.append(dict(case=sc,match=ok,desktop=desktop,virtualController=actual,journal=r["journal"],wire=wire))
    if a.evidence:a.evidence.write_text(json.dumps(dict(backend="Native Zephyr RAM only",desktopSHA256=before[0],controllerSHA256=before[1],cases=evidence),ensure_ascii=False,indent=2)+"\n")
    assert before==[digest(a.desktop),digest(a.controller)];assert not fail,fail
    print(f"{len(evidence)} scenario pairs pass on the same binaries; no real equipment.")
if __name__=="__main__":main()
