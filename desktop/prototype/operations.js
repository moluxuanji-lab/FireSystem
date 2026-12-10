const pageViews={};
pageViews.terminal=()=>window.PrototypeDebug.render(debugContext());
const withNav=(page,label)=>`<button class="text-btn" data-go="${page}">${esc(label)}${icon('chevron',14)}</button>`;
function deviceMark(d){return `<span class="device-mark ${d.status==='offline'?'dim':''}">${icon('board',17)}</span><b class="mono">${esc(d.id)}</b>`;}
function deviceRows(devices){
  return devices.map(d=>`<tr><td><button class="dev-link" data-device="${d.number}">${deviceMark(d)}</button></td><td>${d.location}</td><td>${statusChip(d)}</td><td class="mono table-ip">${d.ip}</td><td><button class="row-go" data-device="${d.number}" aria-label="${d.id} 详情">${icon('chevron',15)}</button></td></tr>`).join('');
}
function eventList(events){
  return events.length?`<ol class="events">${events.map(e=>`<li><span class="event-symbol ${esc(e.level)}">${icon(e.level==='warn'?'alarm':e.level==='error'?'link':e.level==='good'?'check':e.type==='审计'?'log':'clock',14)}</span><button class="event-detail" data-event="${esc(e.id)}"><strong>${esc(e.title)}</strong><small><span class="mono">${esc(e.device)}</span><span>·</span>${esc(e.type)}</small></button><time>${localTime(e.time)}</time></li>`).join('')}</ol>`:empty('当前没有事件');
}
function metric(label,value,unit,description,mark,kind,action,mini){
  return `<button class="metric card ${kind}" data-action="${action}"><div class="metric-label">${esc(label)}<span class="metric-icon">${icon(mark,19)}</span></div><div class="metric-value">${value}<small>${esc(unit)}</small></div><div class="metric-bottom"><span>${esc(description)}</span>${mini}</div></button>`;
}
function segments(states){return `<span class="segments">${states.map(s=>`<i class="${s}"></i>`).join('')}</span>`;}
function taskSummary(title,jobs,link=''){
  if(!jobs.length)return '';
  return card(title,table(['设备','事务','阶段','已持久进度'],jobs.map(j=>`<tr><td class="mono">${esc(j.device)}</td><td class="mono">${esc(j.id)}</td><td>${esc(stages[j.stage])}</td><td>${j.progress}%</td></tr>`).join('')),link);
}
function overviewMetrics(){
  const ds=fleet().devices, al=alarms(),unack=al.filter(a=>!a.ack).length;
  const online=ds.filter(d=>d.status!=='offline').length,bottles=ds.flatMap(d=>d.bottles.filter(b=>d.status!=='offline'&&b.state==='ready')).length;
  const counts=ds.map(d=>attachedDetectors(controllerWiring(d)).length);
  const total=counts.reduce((sum,count)=>sum+count,0);
  const sensors=ds.reduce((sum,d,i)=>sum+(d.status==='offline'?0:Math.max(0,counts[i]-(d.status==='stale'?1:0))),0);
  return `<div class="metrics">${metric('在线控制板',online,'/ '+ds.length+' 台',`${ds.length-online} 台离线`,'board','blue','online-devices',segments(ds.map(d=>d.status==='offline'?'off':'on')))}
  ${metric('活动告警',al.length,'项',`${unack} 项待确认`,'bell','amber','open-alarms',segments(al.map(a=>a.level==='error'||a.level==='fire'?'err':'warn')))}
  ${metric('可用气瓶',bottles,'/ '+ds.length*2+' 瓶','仅计入已确认资源','bottle','teal','open-bottles',segments(ds.flatMap(d=>d.bottles.map(b=>d.status!=='offline'&&b.state==='ready'?'good':'off'))))}
  ${metric('有效探测器',sensors,'/ '+total+' 路','按接线统计','sensor','violet','open-sensors',segments(ds.map((d,i)=>!counts[i]||d.status==='offline'?'off':d.status==='stale'?'warn':'violet')))}</div>`;
}
pageViews.overview=function(){
  const d=dev(),p=project(),layout=projectTopology();
  const selected=state.tab.overviewCar<=layout.cars.length?state.tab.overviewCar:d?(d.number-1)%maxCars+1:1;
  const groups=layout.cars.map((_,i)=>fleet().devices.filter(device=>(device.number-1)%maxCars===i));
  const cars=groups.map((devices,i)=>({id:i+1,number:i+1,location:pad(i+1)+' 车厢',
    status:['fire','warn','stale','online','offline'].find(status=>devices.some(device=>device.status===status))||'empty'}));
  const controllers=groups[selected-1];
  const target=controllers.includes(d)?d:controllers[0];
  const selection=controllers.length>1?`<div class="project-controller-picker" role="group" aria-label="选择控制器">${controllers.map(device=>
    `<button class="btn" type="button" data-action="overview-controller:${device.number}" aria-pressed="${device===target}">${device.id}</button>`).join('')}</div>`:'';
  const status=target?`${selection?'':`<b class="mono">${target.id}</b>`}${statusChip(target)}<span class="selected-address mono">${target.ip}</span>`:'<span class="muted">此车厢未配置控制器。</span>';
  const detail=target?`<button class="text-btn" data-device="${target.number}">查看设备${icon('chevron',14)}</button>`:'';
  const top=`<section class="card topology"><div class="card-head"><div class="heading-with-icon"><span class="head-icon">${icon('train',18)}</span><h2>列车编组状态</h2><span class="train-id mono">${p.train}</span></div><span class="muted">${layout.cars.length} 辆编组</span></div><div class="diagram-area">${window.renderTrainDiagram(cars,selected)}</div><div class="selected-car"><div>${icon('board',16)}<strong>${pad(selected)} 车厢</strong><span class="divide"></span>${selection}${status}</div>${detail}</div></section>`;
  return overviewMetrics()+top+taskSummary('进行中的升级',fleet().jobs.filter(firmwareJobActive),withNav('upgrade','固件升级'))+`<div class="overview-split">${card('设备列表',table(['设备编号','位置','运行状态','维护地址',''],deviceRows(fleet().devices)),`<button type="button" class="text-btn" data-action="discover">${icon('search',14)}发现设备</button>`,'fleet-card')}${card('最近事件',eventList(fleet().events.slice(0,4)),withNav('logs','全部记录'),'events-card')}</div>`;
};
function deviceBar(d){
  const net=controllerEthernet(controllerWiring(d),project(),d.number).lan8720a;
  return `<div class="toolbar device-bar">${targetSelect()}${statusChip(d)}<span class="spacer"></span>${net.enabled?`<span class="muted mono">${esc(net.address)}</span>`:''}</div>`;
}
function interfaceOverview(wiring,d){
  const ports=controllerInterfaces(wiring,project(),d.number).filter(port=>port.id!=='can-ring');
  const edit=permitted('edit')?actionBtn('配置接线','edit-topology:'+state.project+':'+d.number,'network'):'';
  const cards=ports.map(port=>{
    const address=port.address?port.address+'/'+port.prefixLength:'';
    const termination={on:'终端电阻已接入',off:'终端电阻未接入',unspecified:'终端电阻未记录'}[port.termination];
    const connection=networkWiringOptions.find(([mode])=>mode!=='unspecified'&&mode===port.wiringMode)?.[1];
    return '<article class="card io-channel"><div class="io-channel-head"><h3>'+esc(port.label)+'</h3>'+
      chip(port.enabled?'已启用':'停用',port.enabled?'good':'idle')+'</div>'+
      (port.pins?'<code>'+esc(port.pins)+'</code>':'')+
      (port.purpose?'<p data-no-i18n>'+esc(port.purpose)+'</p>':'')+
      (port.wiringNote?'<p class="muted" data-no-i18n>'+esc(port.wiringNote)+'</p>':'')+
      (connection?'<p class="muted">'+esc(connection)+'</p>':'')+
      (termination?'<p class="muted"><span>'+esc(termination)+'</span> · '+esc(port.terminationSwitch)+'</p>':'')+
      (address?'<code>'+esc(address)+'</code>':'')+'</article>';
  }).join('');
  return '<section class="io-monitor-group"><div class="io-monitor-head"><h2>接口与接线</h2>'+edit+
    '</div><div class="io-monitor-grid">'+cards+'</div></section>';
}
function deviceProfile(d){
  const template=projectTemplates[project().template],wiring=controllerWiring(d);
  const network=controllerEthernet(wiring,project(),d.number);
  return '<div class="two-col">'+card('设备身份',kv([['控制板编号',d.id],['模拟 UID','SIM-F407-'+pad(d.number)],['位置',d.location],['硬件型号','kzb_f407'],['固件 / 引导','v'+d.firmware+' / v1.0'],['模板',template.key+' v'+template.version],['配置代次','G'+(d.configGeneration||0)],['采样周期',(d.appliedParameters?.samplePeriodMs??100)+' ms']]))+
    card('网络与运行',kv([['管理协议','SMP / DTLS'],['当前会话',d.status==='offline'||!network.lan8720a.enabled?'已断开':'已建立（模拟）'],['时间源',d.status==='offline'?'无新样本':wiring.bms==='none'?'认证工作站':'客户 BMS'],['CAN 拓扑',canMode(wiring)],['BMS 接入',canPorts[wiring.bms]||'未接入']]))+'</div>'+
    interfaceOverview(wiring,d);
}
const ioSamples=new WeakMap();
const ioTests=new WeakMap();
const ioGestureKinds=['single','double','long','multi'];
function ioSampleKey(channel){
  return [channel.id,channel.mode,channel.wiring,channel.enabled].join(':');
}
function simulateIoReadings(device){
  const channels=window.PrototypeIO.channels(controllerWiring(device).io);
  const previous=ioSamples.get(device);
  const readings=new Map();
  const time=Date.now();
  channels.forEach((channel,index)=>{
    if(!channel.enabled||channel.mode==='button')return;
    const key=ioSampleKey(channel);
    const sample=previous?.get(key);
    const raw=sample?!sample.raw:index%2===0;
    const inverted=channel.wiring==='nc'||channel.wiring==='active-low';
    const value=Number(raw!==inverted);
    readings.set(key,{raw,history:[...(sample?.history??[]),{time,value}].slice(-25)});
  });
  ioSamples.set(device,readings);
}
function testIoGesture(device,channelId,kind){
  if(!ioGestureKinds.includes(kind))return;
  const io=window.PrototypeIO;
  const channel=io.channels(controllerWiring(device).io).find(item=>item.id===channelId);
  if(!channel?.enabled||channel.mode!=='button')return;
  const config=channel.gestures;
  const count=kind==='multi'?config.multiCount:kind==='double'?2:1;
  const held=kind==='long'?config.longPressMs+1:config.debounceMs+1;
  const gap=Math.max(1,Math.floor(config.clickWindowMs/2));
  const presses=Array.from({length:count},(_,index)=>({down:index*(held+gap),up:index*(held+gap)+held}));
  const result=io.identifyGesture(channel,presses,presses.at(-1).up+config.clickWindowMs+1);
  const results=ioTests.get(device)??new Map();
  results.set(channel.id,{signature:JSON.stringify(config),result});
  ioTests.set(device,results);
}
function ioChannelCard(device,channel,values){
  const io=window.PrototypeIO,button=channel.mode==='button',output=channel.direction==='output';
  const label=io.label(channel,state.lang);
  const reading=channel.enabled&&device.status!=='offline'?ioSamples.get(device)?.get(ioSampleKey(channel)):undefined;
  const active=reading?.history.at(-1).value===1;
  const value=reading===undefined?'等待数据':output?(active?'已通电':'未通电'):(active?'已触发':'未触发');
  const [status,tone]=!channel.enabled?['停用','idle']:device.status==='offline'?['离线','idle']:
    device.status==='stale'?['数据过期','warn']:['已启用','good'];
  const test=ioTests.get(device)?.get(channel.id);
  const result=channel.enabled&&test?.signature===JSON.stringify(channel.gestures)?test.result:null;
  const disabled=!channel.enabled?'停用':!liveDevice(device)?status:'';
  const tests=button?'<div class="io-test-controls" role="group" aria-label="测试手势">'+
    ioGestureKinds.map(kind=>actionBtn(io.gestureLabel(kind,channel.gestures,state.lang),'test-io-gesture:'+channel.id+':'+kind,'',false,disabled)).join('')+'</div>'+
    (result?'<dl class="io-test-details" role="status"><dt>识别结果</dt><dd>'+
      esc(io.gestureLabel(result.kind,channel.gestures,state.lang))+'</dd><dt>触发事件</dt><dd>'+
      (result.id?'<code>'+esc(result.id)+'</code>':'未绑定事件')+'</dd></dl>':''):
    '<div class="io-state-track'+(active?' active':'')+'"><span aria-hidden="true">'+icon(output?'up':'down',16)+'</span>'+
      '<span class="io-state-line" aria-hidden="true"><i></i></span><span>'+esc(channel.enabled?value:'停用')+'</span></div>'+
      (reading?signalTrend({label,bitLength:1,value:Number(active),history:reading.history},values,values):'');
  return '<article class="card io-channel" data-io-channel="'+esc(channel.id)+'"><div class="io-channel-head">'+
    '<h3 data-no-i18n>'+esc(label)+'</h3>'+chip(status,tone)+'</div><p class="io-channel-port">'+
    '<code>'+esc(channel.id+' · '+channel.terminal+' / '+channel.pin)+'</code></p>'+
    '<p class="muted">'+esc(io.wiringLabel(channel))+'</p>'+
    (channel.wiringNote?'<p class="io-channel-port" data-no-i18n>'+esc(channel.wiringNote)+'</p>':'')+tests+'</article>';
}
function ioView(d){
  const io=window.PrototypeIO.normalize(controllerWiring(d).io);
  const values=new Intl.NumberFormat(state.lang);
  const groups=[['数字输入',io.inputs],['数字输出',io.outputs],['板载按钮',[io.button]]];
  const disabled=!liveDevice(d)||![...io.inputs,...io.outputs].some(channel=>channel.enabled&&channel.mode!=='button');
  const edit=permitted('edit')?actionBtn('配置接线','edit-topology:'+state.project+':'+d.number+':io','network'):'';
  const test=actionBtn('模拟读数','simulate-io-readings','pulse',false,disabled?'没有可模拟的输入或输出':'');
  return '<div class="io-monitor"><div class="io-monitor-head"><h2>数字输入与输出</h2><div class="io-test-controls">'+edit+test+'</div></div>'+
    groups.map(([title,channels])=>'<section class="io-monitor-group"><h2>'+esc(title)+'</h2><div class="io-monitor-grid">'+
      channels.map(channel=>ioChannelCard(d,channel,values)).join('')+'</div></section>').join('')+'</div>';
}
const monitorQuality={
  waiting:['等待数据','idle'],live:['实时','good'],stale:['数据过期','warn'],offline:['离线','idle']
};
function protocolMonitorRows(ctx=context()){
  return window.PrototypeReceive.monitorRows(ctx,window.PrototypeStudio.monitorProtocol(ctx.project,ctx.lang));
}
function signalTrend(row,values,axis){
  const history=row.history.filter(reading=>Number.isFinite(reading.value));
  if(!history.length)return '';
  const readings=history.map(reading=>reading.value);
  const bit=row.bitLength===1;
  const low=Math.min(...readings, ...(bit?[0]:[]));
  const high=Math.max(...readings, ...(bit?[1]:[]));
  const span=high-low;
  const x=52,width=170,top=11,bottom=57;
  const start=history[0].time,elapsed=history.at(-1).time-start;
  const points=history.map(({time,value},index)=>[
    x+width*(elapsed?(time-start)/elapsed:(index+1)/history.length),
    span?bottom-(bottom-top)*(value-low)/span:(top+bottom)/2
  ]);
  const [lastX,lastY]=points.at(-1);
  const path=points.map(([px,py],i)=>i===0?'M'+px+' '+py:bit?'H'+px+'V'+py:'L'+px+' '+py).join('');
  const gridY=span?[top,bottom]:[(top+bottom)/2];
  const labels=span?[high,low]:[high];
  const chartLabel=row.label+' · '+values.format(row.value)+(row.unit?' '+row.unit:'');
  return '<svg class="monitor-signal-chart" viewBox="0 0 230 68" role="img" data-no-i18n aria-label="'+esc(chartLabel)+'">'+
    gridY.map((y,index)=>'<path class="monitor-graph-grid" d="M'+x+' '+y+'h'+width+'"/><text x="46" y="'+(y+3)+'" text-anchor="end">'+esc(axis.format(labels[index]))+'</text>').join('')+
    (points.length>1?'<path class="monitor-graph-area" d="'+path+'V'+(bottom+2)+'H'+points[0][0]+'Z"/><path class="monitor-graph-line" d="'+path+'"/>':'')+
    '<circle class="monitor-graph-dot" cx="'+lastX+'" cy="'+lastY+'" r="3"/></svg>';
}
function monitorSignalCard(row,values,axis){
  const [quality,tone]=monitorQuality[row.status];
  const value=row.value===null?'—':values.format(row.value);
  const trend=signalTrend(row,values,axis)||'<div class="monitor-signal-empty" aria-hidden="true">'+icon('pulse',19)+'</div>';
  const time=row.time===null?'':'<time datetime="'+new Date(row.time).toISOString()+'">'+esc(localTime(row.time))+'</time>';
  return '<article class="card monitor-signal" data-signal-key="'+esc(row.key)+'" data-signal-status="'+row.status+'">'+
    '<div class="monitor-signal-head"><h3 data-no-i18n>'+esc(row.label)+'</h3>'+chip(quality,tone)+'</div>'+
    '<div class="monitor-signal-value"><strong>'+esc(value)+'</strong>'+(row.unit?'<small>'+esc(row.unit)+'</small>':'')+'</div>'+
    trend+'<div class="monitor-signal-meta">'+time+'</div></article>';
}
function monitorPorts(rows){
  return [...new Map(rows.map(row=>[row.portId,row.portLabel]))];
}
function protocolMonitorResults(rows,filter){
  if(!rows.length)return '<div class="card">'+empty('此控制器的已启用接口没有可监控的接收信号。')+'</div>';
  const groups=new Map();
  for(const row of rows){
    if(filter&&filter!==row.portId)continue;
    const group=JSON.stringify([row.portId,row.messageId]);
    if(!groups.has(group))groups.set(group,[]);
    groups.get(group).push(row);
  }
  const values=new Intl.NumberFormat(state.lang,{maximumSignificantDigits:12});
  const axis=new Intl.NumberFormat(state.lang,{notation:'compact',maximumSignificantDigits:4});
  return [...groups.values()].map(group=>{
    const {portLabel,messageLabel}=group[0];
    return '<section class="monitor-interface"><div class="monitor-interface-head">'+chip(portLabel,'info')+
      '<h2 data-no-i18n>'+esc(messageLabel)+'</h2></div><div class="monitor-signal-grid">'+
      group.map(row=>monitorSignalCard(row,values,axis)).join('')+'</div></section>';
  }).join('');
}
function protocolMonitor(d){
  const rows=protocolMonitorRows(),ports=monitorPorts(rows);
  const filter=ports.some(([id])=>id===state.tab.monitorInterface)?state.tab.monitorInterface:'';
  const running=state.tab.monitorSimulated===d.id;
  const disabled=!running&&(!rows.length||['offline','stale'].includes(d.status));
  const options=ports.length?'<select id="monitor-interface" aria-label="监控接口">'+selOptions([['','全部接口'],...ports],filter)+'</select>':'';
  const simulation=running?'停止模拟接收':'开始模拟接收';
  return '<section class="protocol-monitor" aria-labelledby="protocol-monitor-title">'+
    '<div class="protocol-monitor-head"><h2 id="protocol-monitor-title">协议信号</h2><div class="protocol-monitor-actions">'+options+
    (running?chip('模拟接收中','info'):'')+
    '<button class="btn" type="button" data-action="monitor-simulation"'+(disabled?' disabled':'')+'>'+
    icon('pulse',15)+esc(simulation)+'</button></div></div>'+
    '<div class="protocol-monitor-results" id="protocol-monitor-results">'+protocolMonitorResults(rows,filter)+'</div></section>';
}
function refreshProtocolMonitor(){
  const results=document.getElementById('protocol-monitor-results');
  if(state.page!=='monitor'||!results)return;
  const rows=protocolMonitorRows(),ports=monitorPorts(rows);
  const filter=document.getElementById('monitor-interface');
  const options=filter?[...filter.options].slice(1):[];
  if(ports.length!==options.length||ports.some(([id],index)=>id!==options[index].value))return render();
  const markup=protocolMonitorResults(rows,filter?.value);
  if(markup!==results.monitorMarkup){
    results.innerHTML=markup;
    results.monitorMarkup=markup;
    translate(results);
  }
}
pageViews.monitor=function(){
  const d=dev(),tab=state.tab.monitor||'live',gone=d.status==='offline',wiring=controllerWiring(d);
  const features=d.appliedParameters||window.PrototypeStudio.projectFeatures(state.project);
  const bar=deviceBar(d)+viewTabs('monitor',[['live','实时数据'],['io','输入与反馈'],['workflow','流程状态'],['identity','设备档案']]);
  if(tab==='identity')return bar+deviceProfile(d);
  if(tab==='io')return bar+ioView(d);
  if(tab==='workflow')return bar+card('当前业务状态',kv([['设备',d.id],['当前状态',gone?'最近快照':d.status==='fire'?'自动火警':d.running?'模拟流程运行中':d.bypassed?'检修旁路':'巡检待机'],['烟雾报警',features.smokeAlarm?'项目启用':'仅采集'],['车厢支援',features.assistance?'已启用':'项目未启用']]),withNav('workflow','打开流程设计'));
  return bar+(gone?note('设备已离线。此页保留设备档案，实时读数等待下一次连接。','warn'):'')+
    (!gone&&wiring.ring&&d.canRingBroken?note('CAN1 与 CAN2 分段接收探测器数据。','warn'):'')+
    protocolMonitor(d);
};
pageViews.alarms=function(){
  const mode=state.tab.alarms||'all',ls=alarms().filter(a=>mode==='all'||(mode==='pending'?!a.ack:a.ack));
  const body=ls.map(a=>`<tr><td>${chip(severityNames[a.level],a.level)}</td><td><strong>${a.title}</strong><small class="cell-sub mono">${a.code}</small></td><td><button class="text-btn" data-device="${a.d.number}">${a.d.id}</button></td><td>${a.ack?'已确认':'待确认'}</td><td>${actionBtn('查看','alarm:'+a.id)}</td></tr>`).join('');
  return viewTabs('alarms',[['all','全部活动告警'],['pending','待确认'],['ack','已确认']])+card('活动告警',body?table(['等级','告警内容','设备','处理状态',''],body):empty('此筛选条件下没有活动告警'),`<span class="sub-count">${ls.length} 项</span>`);
};
const commands={start:'启动流程',stop:'停止流程',reset:'业务复位',bypass:'检修旁路',unbypass:'解除旁路',self:'只读自检'};
function commandBlock(d,cmd){
  if(d.status==='offline')return '目标设备已离线';
  if(cmd==='self')return '';
  if(!permitted('control'))return '当前角色未获模拟控制授权';
  if(hasFire(d))return '自动火警优先';
  if(d.status==='stale')return '输入过期，等待新样本';
  if(hasUpdate(d)||hasConfig(d)||d.bottles.some(b=>b.state==='maintenance'))return '存在设备维护事务';
  if(cmd==='start'&&(d.bypassed||d.running||!d.bottles.every(b=>b.state==='ready')))return '资源或流程状态不满足';
  if(cmd==='stop'&&!d.running)return '没有远程流程运行';
  if(cmd==='bypass'&&(d.bypassed||d.running)||cmd==='unbypass'&&!d.bypassed||cmd==='reset'&&d.running)return '当前流程状态不适用';
  return '';
}
function bottleBlock(d){
  if(!permitted('maint'))return '需要换瓶维护权限';
  if(!available(d)||!liveDevice(d)||hasConfig(d)||hasUpdate(d))return '需要设备在线、反馈有效且维护空闲';
  return '';
}
pageViews.controls=function(){
  const d=dev(),mode=state.tab.controls||'bottles';
  const bar=deviceBar(d)+viewTabs('controls',[['bottles','气瓶维护'],['commands','远程控制'],['history','操作记录']]);
  if(mode==='history')return bar+card('操作记录',eventList(fleet().events.filter(e=>e.device===d.id&&['控制','维护','诊断'].includes(e.type)).slice(0,30)));
  if(mode==='commands'){
    return bar+card('命令目录',table(['命令','范围','执行条件',''],Object.entries(commands).map(([k,v])=>{const block=commandBlock(d,k);return `<tr><td><strong>${v}</strong></td><td>${d.location}</td><td>${esc(block||(k==='self'?'只读诊断':'可提交模拟请求'))}</td><td>${actionBtn(k==='self'?'自检':'操作','cmd:'+k,'',false,block)}</td></tr>`;}).join('')),chip(hasFire(d)?'自动火警':d.running?'模拟流程运行中':d.bypassed?'检修旁路':'待机',hasFire(d)?'fire':d.running?'info':'idle'));
  }
  return bar+`<div class="two-col">${d.bottles.map(b=>{
    const letter=b.number===1?'A':'B',bad=b.state!=='ready',offline=d.status==='offline';
    return `<section class="card bottle-card"><div class="card-head"><div class="heading-with-icon"><span class="bottle-symbol">${icon('bottle',24)}</span><h2>气瓶 ${letter}</h2></div>${chip(offline?'状态未知':b.state==='ready'?'可用':b.state==='maintenance'?'维护中':'待更换',offline?'idle':bad?'warn':'good')}</div>${kv([['安装编号',b.serial],['当前代次','G'+b.generation],['喷放记录',b.last],['压力反馈',offline?'无新样本':b.state==='maintenance'?'待复核':b.state==='replace'?'欠压':'正常']])}<div class="card-foot">${actionBtn(b.state==='maintenance'?'继续登记':'登记换瓶','bottle:'+b.number,'bottle',bad,bottleBlock(d))}</div></section>`;
  }).join('')}</div>`+card('维护历史',eventList(fleet().events.filter(e=>e.type==='维护'&&e.device===d.id).slice(0,8)));
};
function filteredLogs(){
  const f=state.filters;
  return fleet().events.filter(e=>(!f.logLevel||e.level===f.logLevel)&&(!f.logKind||e.type===f.logKind)&&(!f.logDevice||e.device===f.logDevice)&&(!f.logQuery||[e.title,e.detail,e.device,e.id,e.type].join(' ').toLowerCase().includes(f.logQuery.toLowerCase()))&&(!f.logDate||localTime(e.time,true).replaceAll('/','-')===f.logDate));
}
function logRows(){
  const ls=filteredLogs();
  return ls.length?table(['时间','等级','设备','类别','事件',''],ls.map(e=>`<tr><td class="mono">${localTime(e.time)}</td><td>${chip(severityNames[e.level]||'信息',e.level)}</td><td class="mono">${esc(e.device)}</td><td>${esc(e.type)}</td><td>${esc(e.title)}</td><td><button class="row-go" data-event="${esc(e.id)}" aria-label="事件详情">${icon('chevron',15)}</button></td></tr>`).join('')):empty('没有匹配的日志，请调整筛选条件');
}
pageViews.logs=function(){
  const f=state.filters;
  return `<div class="toolbar filterbar"><label class="searchbox">${icon('search',16)}<input id="log-query" placeholder="搜索事件、设备或关联 ID" value="${esc(f.logQuery||'')}"></label><select data-filter="logLevel" aria-label="日志等级">${selOptions([['','全部等级'],...Object.entries(severityNames)],f.logLevel||'')}</select><select data-filter="logKind" aria-label="事件类别">${selOptions([['','全部类别'],...[...new Set(fleet().events.map(e=>e.type))].map(s=>[s,s])],f.logKind||'')}</select><select data-filter="logDevice" aria-label="设备筛选">${selOptions([['','全部设备'],...fleet().devices.map(d=>[d.id,d.id])],f.logDevice||'')}</select><input type="date" aria-label="日志日期" data-filter="logDate" value="${esc(f.logDate||'')}"></div>`+card('事件与审计快照',`<div id="log-results">${logRows()}</div>`,actionBtn('导出快照','export-logs','down',false,permitted('export')?'':'当前角色无导出权限'));
};
function projectInventory(id){
  const layout=projectTopology(id),slots=controllerSlots(layout);
  const counts=slots.map(({wiring})=>attachedDetectors(wiring).length);
  const interfaces=new Set(slots.flatMap(({wiring,number})=>controllerInterfaces(wiring,projects[id],number)
    .filter(port=>port.enabled&&port.id!=='can-ring'&&['CAN','RS485','Ethernet'].includes(port.transport)).map(port=>port.label)));
  return {cars:layout.cars.length,slots,detectors:counts.reduce((sum,count)=>sum+count,0),interfaces:[...interfaces]};
}
pageViews.engineering=function(){
  const p=project(),id=state.project,inventory=projectInventory(id),device=dev();
  const step=(glyph,title,description,control)=>`<section class="card project-flow-item"><div class="project-flow-heading"><span class="head-icon">${icon(glyph,18)}</span><h2>${title}</h2></div><p class="muted">${description}</p>${control}</section>`;
  const navigation=(page,label,glyph)=>`<button class="btn" type="button" data-go="${page}">${icon(glyph,16)}${label}</button>`;
  return `<section class="card project-flow-summary"><span class="project-icon">${icon('folder',22)}</span><div><h2 data-no-i18n>${esc(p.name)}</h2><p class="muted">${inventory.cars} 辆编组 · ${inventory.slots.length} 台控制器 · ${inventory.detectors} 路探测器</p></div><span class="spacer"></span>${navigation('projects','项目选择','folder')}</section>
    <div class="project-flow">
      ${step('board','编组与接线','按车厢和控制器配置通信接口、输入、输出和按钮。',permitted('edit')?actionBtn('配置接线',`edit-topology:${id}:${device?.number||''}`,'network',true):navigation('projects','查看项目','folder'))}
      ${step('network','协议设计','将报文绑定到接口，在结构图上配置字节和信号位。',actionBtn('打开协议设计','open-protocol','network'))}
      ${step('pulse','设备监控','按接口查看协议定义的信号、实时值和趋势。',actionBtn('查看设备监控','open-live-monitor','pulse'))}
    </div><div class="project-flow-related">${navigation('config','参数配置','sliders')}${navigation('workflow','流程设计','flow')}${navigation('project-handoff','工程交接','folder')}</div>`;
};
pageViews.projects=function(){
  return `<div class="two-col">${projectEntries().map(([id,p])=>{
    const current=id===state.project,example=Object.hasOwn(projectTemplates,id),baseline=p.template==='baseline';
    const inventory=projectInventory(id);
    const modes=[...new Set(inventory.slots.map(({wiring})=>canMode(wiring)))].map(mode=>window.PrototypeLocale.translate(mode,state.lang));
    const interfaces=inventory.interfaces.map(label=>window.PrototypeLocale.translate(label,state.lang));
    const features=window.PrototypeStudio.projectFeatures(id);
    const info=[['车厢数量',inventory.cars],['控制器总数',inventory.slots.length],['探测器',inventory.detectors],['通信接口',interfaces.join(' · ')||'—']];
    const details=[['项目模板',projectTemplates[p.template].name],['模板版本','v'+p.version],['板型','kzb_f407'],
      ['草稿',window.PrototypeStudio.hasUnsavedDraft(id)?'有未保存修改':'无未保存修改'],['CAN 拓扑',modes.join(' · ')||'—'],
      ['烟感报警',features.smokeAlarm?'参与报警':'仅采集'],['车厢支援',features.assistance?'已启用':'项目未启用']];
    return `<section class="card proj"><div class="card-head"><span class="project-icon">${icon(baseline?'train':'network',26)}</span>${current?chip('当前项目','good'):example?chip('示例项目','idle'):''}</div>
      <div class="project-body"><h2${example?'':' data-no-i18n'}>${esc(p.name)}</h2>${kv(info)}<details class="project-details"><summary>项目详情</summary>${kv(details)}</details></div>
      <div class="card-foot">${actionBtn(current?'进入工作区':'切换项目','project:'+id,'folder',current)}
        ${permitted('edit')?actionBtn('编组与接线','edit-topology:'+id,'network')+`<button class="text-btn" type="button" data-action="project-features:${id}">项目能力${icon('chevron',13)}</button>`:''}</div></section>`;
  }).join('')}</div>`;
};
