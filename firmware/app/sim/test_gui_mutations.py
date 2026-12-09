"""Four separate single-field edits made in the actual QML canvas forms.
No manual source edits, no project-name switch, no new executable per project."""
import argparse,hashlib,json,subprocess
from pathlib import Path
def main():
    p=argparse.ArgumentParser()
    for k in ("desktop","controller","profiles","evidence"):p.add_argument("--"+k,required=True,type=Path)
    a=p.parse_args();fs=a.profiles;sha=lambda x:hashlib.sha256(x.read_bytes()).hexdigest();before=sha(a.desktop),sha(a.controller)
    load=lambda n:json.loads((fs/(n+".json")).read_text())
    base=load("two-zone-sim");mapping=dict(threshold=("nodes",0,"value",6),mapping=("outputs",0,"physical","DO12"),
         annotation=("actions",2,"code","USER.ALTERED_CONTEXT"),condition=("nodes",3,"op","or"))
    result=[]
    for branch in ["base",*mapping]:
        pr=base if branch=="base" else load("mutation-"+branch)
        expected=json.loads(json.dumps(base))
        if branch!="base":
            k,i,field,v=mapping[branch];expected["workflow"][k][i][field]=v;assert pr==expected
        img=subprocess.run([a.desktop,"--compile-project-simulation"],input=json.dumps(pr),text=True,capture_output=True,check=True).stdout.strip()
        for case,hot in [("joint",45),("smoke-only",44)]:
            commands=["project "+img,"sample AI17 4","sample AI19 "+str(hot),"sample DI24 1","sample DI26 0","sample DI28 0","run 1","end"]
            raw=subprocess.run([a.controller],input="\n".join(commands)+"\n",text=True,capture_output=True,check=True).stdout
            assert "ERR"not in raw;assert "ALARM code=ZONE.B.WARNING"in raw
            expect=(hot==45 and branch!="threshold")or branch=="condition"
            assert ("ALARM code=ZONE.A.JOINT"in raw)==expect
            assert ("OUTPUT-START physical=DO11 "in raw)==(expect and branch!="mapping")
            assert ("OUTPUT-START physical=DO12 "in raw)==(expect and branch=="mapping")
            assert ("CUSTOM code=USER.ZONE_A_CONTEXT"in raw)==(expect and branch!="annotation")
            assert ("CUSTOM code=USER.ALTERED_CONTEXT"in raw)==(expect and branch=="annotation")
            result.append(dict(branch=branch,stimulus=case,profileDigest=hashlib.sha256(bytes.fromhex(img)).hexdigest(),expectedJoint=expect,actual=raw))
    assert before==(sha(a.desktop),sha(a.controller));a.evidence.write_text(json.dumps(dict(desktop=before[0],controller=before[1],cases=result),indent=2))
    print("PASS: baseline and four separately GUI-edited full profiles, two stimuli each; unrelated zone unaffected; one desktop/controller binary pair.")
if __name__=="__main__":main()
