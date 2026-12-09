"""Zephyr's flash_map, native_sim flash backend, disjoint OS processes. No hardware."""
import argparse,hashlib,json,os,subprocess,tempfile
from pathlib import Path
def main():
 p=argparse.ArgumentParser()
 for k in ['desktop','station','projects','evidence']:p.add_argument('--'+k,type=Path,required=True)
 a=p.parse_args();a.desktop=a.desktop.resolve();a.station=a.station.resolve()
 def compile(name):
  return subprocess.run([a.desktop,'--compile-project-simulation'],input=(a.projects/(name+'.json')).read_bytes(),capture_output=True,check=True).stdout.strip().decode()
 w,z=compile('widetemp-sim'),compile('two-zone-sim');recs=[]
 with tempfile.TemporaryDirectory() as temp:
  d=Path(temp);flash=d/'native.flash'
  def run(name,commands,need=(),avoid=(),code=0):
   r=subprocess.run([a.station,'-flash='+str(flash)],input='\n'.join(commands)+'\n',cwd=d,env=dict(os.environ,FIRESYSTEM_NATIVE_PERSISTENCE='1'),text=True,capture_output=True,timeout=8)
   assert r.returncode==code and all(x in r.stdout for x in need) and not any(x in r.stdout for x in avoid),(name,r.returncode,r.stdout,r.stderr)
   recs.append(dict(id=name,need=need,absent=avoid,returnCode=r.returncode,reply=r.stdout.splitlines()))
  run('blank-to-W',['links','project '+w,'links','end'],['ERR no-project','generation=1','mode=static'])
  run('next-process-W',['links','end'],['generation=1','mode=static'])
  run('torn-inactive-payload',['project '+z+' nv-cut-payload','links','end'],['ERR simulated-flash-commit','generation=1','mode=static'])
  run('next-process-fallback-W',['links','end'],['generation=1','mode=static'])
  run('missing-marker',['project '+z+' nv-cut-marker','links','end'],['ERR simulated-flash-commit','generation=1'])
  run('new-process-W-commit-Z',['links','project '+z,'links','end'],['generation=1','generation=2','mode=dhcp'])
  run('runtime-restart-keeps-deployed-revision',['links','restart-sim','links','end'],['generation=2'],['generation=3'])
  run('cold-after-runtime-restart',['links','end'],['generation=2'],['generation=3'])
  # Kill the *process*, not the disk file; record the real ACK before killing.
  proc=subprocess.Popen([a.station,'-flash='+str(flash)],stdin=subprocess.PIPE,stdout=subprocess.PIPE,text=True,cwd=d,env=dict(os.environ,FIRESYSTEM_NATIVE_PERSISTENCE='1'))
  proc.stdin.write('links\n');proc.stdin.flush();lines=[]
  for row in proc.stdout:
   lines.append(row.strip())
   if row.strip()=='OK':break
  proc.kill();proc.wait(timeout=5);assert any('generation=2' in x and 'mode=dhcp' in x for x in lines);recs.append(dict(id='killed-OS-process',reply=lines))
  run('after-kill-Z',['links','end'],['generation=2','mode=dhcp'])
  # Damage only the newer slot's commit marker in our synthetic flash file.
  b=bytearray(flash.read_bytes());partition=0xfc000;slot=0x4000;b[partition+slot+16]^=0x7f;flash.write_bytes(b)
  run('corrupt-newest-fallback-old',['links','end'],['generation=1','mode=static'],['mode=dhcp'])
  b[partition+16]^=0x7f;flash.write_bytes(b);run('corrupt-both-no-fabrication',[],['simulated-flash-unreadable'],['READY FSSIM'],3)
 a.evidence.write_text(json.dumps(dict(mode='Zephyr native_sim flash_map on private disk file; no physical Flash',stationSha=hashlib.sha256(a.station.read_bytes()).hexdigest(),cases=recs),indent=2))
 print('PASS',len(recs),'native Flash persistence cases, torn/incomplete writes, killed process, corrupted slot fallback and fail-closed')
if __name__=='__main__':main()
