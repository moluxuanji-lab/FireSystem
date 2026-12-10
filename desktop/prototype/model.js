// All telemetry and transactions in this workbench belong to a browser-local simulation.
const projectTemplates = {
  baseline:{template:'baseline',name:'环线基准项目',key:'sim.baseline_ring',version:'1.2.1',train:'EMU-0601',count:6,detectors:8},
  variant:{template:'variant',name:'烟感支援项目',key:'sim.variant_smoke_assist',version:'1.0.0',train:'EMU-0402',count:4,detectors:4}
};
const projects={...projectTemplates};
const reviewStorePrefix='fire.review.v1.';
const projectRecordPrefix='project.';
const roles=window.PrototypeAccounts.roles;
const statusNames={online:'在线',warn:'维护提示',offline:'离线',stale:'数据过期',fire:'自动火警'};
const severityNames={warn:'警告',error:'故障',info:'信息',good:'正常',fire:'火警'};
const pad=n=>String(n).padStart(2,'0');
function esc(v){return String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function readStore(k,other){try{const v=localStorage.getItem(reviewStorePrefix+k);return v?JSON.parse(v):other;}catch{return other;}}
function storeValue(k,v){try{localStorage.setItem(reviewStorePrefix+k,JSON.stringify(v));return true;}catch{return false;}}
function readLocalProjects(){
  const prefix=reviewStorePrefix+projectRecordPrefix;
  try{
    for(const key of Object.keys(localStorage).filter(key=>key.startsWith(prefix))){
      const id=key.slice(prefix.length);
      if(!/^prj-[a-f0-9-]{36}$/.test(id))continue;
      const row=readStore(projectRecordPrefix+id,null);
      if(typeof row?.name!=='string'||!row.name.trim()||row.name.length>60||!Object.hasOwn(projectTemplates,row.template))continue;
      projects[id]={...projectTemplates[row.template],name:row.name,key:'sim.'+id,createdAt:row.createdAt};
    }
  }catch{/* Keep the examples available when local storage is unavailable. */}
}
readLocalProjects();
function localTime(t=Date.now(),date=false){return new Intl.DateTimeFormat('zh-CN',{timeZone:'Asia/Shanghai',...(date?{year:'numeric',month:'2-digit',day:'2-digit'}:{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false})}).format(t);}
function stamp(prefix){return prefix+'-'+Date.now().toString(36).toUpperCase()+'-'+Math.random().toString(36).slice(2,5).toUpperCase();}
function makeController(project,number,location,status='online',bottleUsed=false){
  const baseline=project.template==='baseline';
  return {id:'KZB-'+String(number).padStart(3,'0'),number,location,status,
    ip:(baseline?'192.0.2.':'198.51.100.')+((baseline?19:29)+number),firmware:'2.0.0',bypassed:false,running:false,
    bottles:[1,2].map(i=>({number:i,generation:2+number,state:bottleUsed&&i===2?'replace':'ready',
      serial:'CY-'+pad(number)+'-'+(40+i),last:bottleUsed&&i===2?'已喷放':'未喷放'}))};
}
function firstFleet(projectId){
  const p=projects[projectId], now=Date.now();
  const example=Object.hasOwn(projectTemplates,projectId);
  const devices=Array.from({length:p.count},(_,k)=>{
    const n=k+1;
    const status=example?(n===p.count?'offline':n===3?'warn':n===p.count-1?'stale':'online'):'online';
    return makeController(p,n,pad(n)+' 车厢',status,example&&n===3);
  });
  const events=example?[
    {time:now-18000,level:'warn',device:devices[2].id,title:'气瓶 B 等待更换',type:'维护',detail:'已喷放记录已持久化，等待调试员登记新瓶。'},
    {time:now-64000,level:'info',device:devices[0].id,title:'设备时间已同步',type:'运行',detail:'时间源为客户 BMS，时间质量为已同步。'},
    {time:now-156000,level:'error',device:devices.at(-1).id,title:'维护链路心跳中断',type:'通信',detail:'已保留最后一个快照，板端独立运行。'},
    {time:now-280000,level:'good',device:devices[1].id,title:'只读自检通过',type:'诊断',detail:'模拟板卡已返回诊断结果。'}
  ]:[];
  if(devices.some(d=>d.status==='stale'))events.push({time:now-333000,level:'warn',device:devices.find(d=>d.status==='stale').id,title:'探测器数据过期',type:'通信',detail:'管理会话在线，探测器 03 超过刷新窗口。'});
  return {devices,events:events.map(e=>({...e,id:stamp('EV')})),acks:{},jobs:[],history:[],maintenance:{}};
}
const prefs=readStore('preferences',{});
const themeOptions=Object.freeze({system:'跟随系统',light:'浅色',dark:'深色'});
const state={
  page:'overview',project:Object.hasOwn(projects,prefs.project)?prefs.project:'baseline',theme:Object.hasOwn(themeOptions,prefs.theme)?prefs.theme:'system',compact:false,
  role:null,signedIn:false,licensed:window.PrototypeOfflineFiles.licenseStatus().licensed,
  selected:1,tab:{},filters:{},lastRefresh:Date.now(),review:readStore('notes',[]),helpTopic:'monitor_time',
  fleets:{},tick:0
};
function project(){return projects[state.project];}
function syncFleetTopology(id,snapshot){
  const known=new Map([...(snapshot.inactiveDevices||[]),...snapshot.devices].map(device=>[device.number,device]));
  snapshot.devices=controllerSlots(projectTopology(id)).map(({number,location,wiring})=>{
    const device=known.get(number)||makeController(projects[id],number,location);
    known.delete(number);
    device.location=location;
    const maintenance=controllerEthernet(wiring,projects[id],number).lan8720a;
    device.ip=maintenance.enabled?maintenance.address:'—';
    if(!wiring.ring)delete device.canRingBroken;
    return device;
  });
  snapshot.inactiveDevices=[...known.values()];
}
function fleetFor(id){
  if(!state.fleets[id]){
    const snapshot=readStore('fleet.'+id,null)||firstFleet(id);
    syncFleetTopology(id,snapshot);
    state.fleets[id]=snapshot;
  }
  return state.fleets[id];
}
function fleet(){return fleetFor(state.project);}
function dev(){return fleet().devices.find(d=>d.number===state.selected)||fleet().devices[0];}
function persist(){storeValue('fleet.'+state.project,fleet());}
function savePrefs({theme=state.theme,lang=state.lang,project=state.project}={}){return storeValue('preferences',{project,theme,lang});}
function addEvent(title,device=dev()?.id||'工作站',level='info',type='审计',detail=''){
  const e={id:stamp('EV'),time:Date.now(),title:String(title),device,level,type,detail:detail||String(title),actor:window.PrototypeAccounts.current()?.id||'工作站'};
  fleet().events.unshift(e);fleet().events.splice(400);persist();return e;
}
function alarms(){
  const entries=[];
  for(const d of fleet().devices){
    const wiring=controllerWiring(d),detectors=attachedDetectors(wiring);
    if(d.status==='offline')entries.push([d,'LINK_LOST','维护网络离线','error','设备心跳超时。请检查维护网连接，再重新发现设备。']);
    if(d.status==='stale'&&detectors.length)entries.push([d,'DATA_STALE','探测器数据过期','warn',detectorName(detectors.includes(3)?3:detectors[0])+' · 最近一个样本已超过有效窗口。']);
    if(wiring.ring&&d.canRingBroken)entries.push([d,'CAN_RING_BREAK','CAN 环路断开','warn','CAN1 与 CAN2 分段接收探测器数据。']);
    if(d.bottles.some(b=>b.state==='replace'||b.before==='replace'))entries.push([d,'BOTTLE_USED','气瓶 B 等待更换','warn','气瓶已喷放，本通道退出可用集合。请在气瓶维护中登记更换。']);
    if(hasFire(d))entries.push([d,'AUTO_FIRE','自动火警已成立','fire','当前自动流程优先，冲突的控制和维护操作暂停。']);
  }
  return entries.map(([d,code,title,level,detail])=>({d,code,title,level,detail,id:d.id+'-'+code,ack:!!fleet().acks[d.id+'-'+code]}));
}
function permitted(cap){
  if(!state.signedIn||!state.licensed)return false;
  return window.PrototypeAccounts.can(window.PrototypeAccounts.current()?.role,cap);
}
function hasFire(d){return d.fireActive===true||d.status==='fire';}
function hasUpdate(d){return fleet().jobs.some(j=>j.device===d.id&&firmwareJobActive(j));}
function hasConfig(d){return window.PrototypeStudio.hasActiveTransaction(state.project,d.id);}
function available(d){return d.status!=='offline'&&!hasFire(d)&&!d.running;}
function liveDevice(d){return d.status!=='offline'&&d.status!=='stale';}
function chip(text,kind='info'){return `<span class="chip ${esc(kind)}"><i></i>${esc(text)}</span>`;}
function statusChip(d){return chip(statusNames[d.status],{online:'good',warn:'warn',stale:'warn',offline:'idle',fire:'fire'}[d.status]);}
function saveFile(name,content,type='text/plain;charset=utf-8'){
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function selOptions(items,value){return items.map(([v,t])=>`<option value="${esc(v)}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`).join('');}
function actionBtn(label,action,glyph='',primary=false,disabled=''){
  return `<button type="button" class="btn ${primary?'primary':''}" data-action="${esc(action)}" ${disabled?`disabled title="${esc(disabled)}"`:''}>${glyph?icon(glyph,16):''}${esc(label)}</button>`;
}
function targetSelect(){return dev()?`<label class="target-select">${icon('board',17)}<span>目标设备</span><select aria-label="目标设备" id="target-device">${selOptions(fleet().devices.map(d=>[d.number,d.id+' · '+d.location]),dev().number)}</select></label>`:'';}
function viewTabs(key,items){
  return `<div class="tabs" aria-label="切换视图">${items.map(([id,label],i)=>`<button type="button" data-tab-key="${esc(key)}" data-tab="${esc(id)}" aria-pressed="${(state.tab[key]||items[0][0])===id}">${esc(label)}</button>`).join('')}</div>`;
}
function table(head,body){return `<div class="table-wrap"><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;}
function empty(msg){return `<div class="empty">${icon('list',25)}<span>${esc(msg)}</span></div>`;}
function kv(items){return `<dl class="kv">${items.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;}
function card(title,body,extra='',cls=''){return `<section class="card ${cls}"><div class="card-head"><h2>${esc(title)}</h2>${extra}</div>${body}</section>`;}
function note(text,kind='info'){return `<div class="notice ${kind}">${icon(kind==='warn'?'alarm':'shield',17)}<span>${esc(text)}</span></div>`;}
