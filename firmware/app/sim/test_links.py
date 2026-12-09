from pathlib import Path
import argparse,json,hashlib,subprocess,ipaddress
def main():
 p=argparse.ArgumentParser();p.add_argument("--desktop",required=True);p.add_argument("--controller",required=True);p.add_argument("--evidence",type=Path);a=p.parse_args()
 workloads=Path(__file__).resolve().parents[3]/"desktop/src/examples/projects"
 def package(key):
  return subprocess.run([a.desktop,"--compile-project-simulation"],input=(workloads/(key+".json")).read_text(),text=True,capture_output=True,check=True).stdout.strip()
 w,z=package("widetemp-sim"),package("two-zone-sim")
 ip=lambda x:int(ipaddress.IPv4Address(x))
 sw=f"peer {ip('192.168.25.30')} {ip('192.168.25.40')}";dz=f"peer {ip('192.0.2.2')} {ip('192.0.2.1')}"
 prog=["project "+w,"links",sw,dz,"can-rx std 801 250000","can-rx ext 801 250000","can-rx std 801 500000","serial-rx 9600 8 0 1","serial-rx 9600 8 1 1",
  "project "+z+" timeout","links","project "+z+" interrupted","links","project "+z[:-6],"links","restart-sim","links","project "+z,"links",sw,dz,
  "can-rx std 801 500000","serial-rx 115200 8 0 1","serial-rx 9600 8 0 1","dhcp lose",dz,"links","dhcp renew",dz,"links","end"]
 r=subprocess.run([a.controller],input="\n".join(prog)+"\n",text=True,capture_output=True,check=True,timeout=8)
 arr=[];one=[]
 for l in r.stdout.splitlines():
  if not l or l.startswith(("***","READY ")):continue
  one.append(l)
  if l in ("OK","BYE") or l.startswith("ERR "):arr.append(one);one=[]
 assert len(arr)==len(prog),(arr,prog)
 assert "mode=static" in arr[1][0] and "ip=c0a8191e" in arr[1][0] and "gateway=c0a81901" in arr[1][0]
 assert arr[2][0]=="PEER reachable" and arr[3][0]=="PEER unreachable"
 assert [x[0] for x in arr[4:9]]==["FRAME accepted","FRAME filtered","FRAME filtered","SERIAL accepted","SERIAL framing-mismatch"]
 assert arr[9]==["ERR timeout"] and arr[11]==["ERR interrupted"] and arr[13]==["ERR image"]
 assert arr[10]==arr[1]==arr[12]==arr[14]
 assert arr[15]==["OK"] and arr[16][0].replace("generation=2","generation=1")==arr[1][0]
 assert "mode=dhcp" in arr[18][0] and "generation=3" in arr[18][0]
 assert [x[0] for x in arr[19:24]]==["PEER unreachable","PEER reachable","FRAME accepted","SERIAL accepted","SERIAL framing-mismatch"]
 assert arr[24][0]=="LEASE lost" and arr[25][0]=="PEER unreachable" and "LEASE lost" in arr[26]
 assert arr[27][0]=="LEASE bound" and arr[28][0]=="PEER reachable" and arr[29]==arr[18]
 if a.evidence:a.evidence.write_text(json.dumps(dict(method="Scripted memory-only links. No sockets, real DHCP/CAN/serial, flash or cable.",desktop=hashlib.sha256(Path(a.desktop).read_bytes()).hexdigest(),controller=hashlib.sha256(Path(a.controller).read_bytes()).hexdigest(),commands=prog,raw=r.stdout),indent=2))
 print("PASS: static/DHCP simulated link; CAN pass/filter std vs ext and wrong rate; RS485 framing; timeout/interruption/truncation rollback; simulated RAM reboot; profile switch.")
if __name__=="__main__":main()
