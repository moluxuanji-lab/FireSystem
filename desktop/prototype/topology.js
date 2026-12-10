const topologyStore='topology.';
const maxCars=16;
const detectorNumbers=Array.from({length:64},(_,index)=>index+1);
const canPorts={can1:'CAN1',can2:'CAN2'};
const rs485Ports={rs485a:'RS485-A',rs485b:'RS485-B'};
const detectorPorts={...canPorts,...rs485Ports};
const ethernetPorts={lan8720a:{label:'维护网',hardware:'LAN8720A'},w5500:{label:'业务网',hardware:'W5500'}};
const auxiliaryPorts={
  panel:{label:'单线面板输出',transport:'Panel',hardware:'单线隔离输出',enabled:true},
  uart:{label:'TTL 调试串口',transport:'UART',hardware:'3.3 V TTL',enabled:true}
};
const connectionPorts={
  can1:{pins:'CN3.3 CANL · CN3.4 CANH',terminationSwitch:'SW2'},
  can2:{pins:'CN3.5/7 CANL · CN3.6/8 CANH',terminationSwitch:'SW2'},
  rs485a:{pins:'CN2.1 A · CN2.2 B',terminationSwitch:'SW1'},
  rs485b:{pins:'CN2.3 A · CN2.4 B',terminationSwitch:'SW1'},
  lan8720a:{pins:'CN6.5–8',network:true},
  w5500:{pins:'CN6.1–4',network:true},
  panel:{pins:'P2.1',auxiliary:true},
  uart:{pins:'P3 · TX/RX/GND',auxiliary:true}
};
const terminationOptions=[['unspecified','未记录'],['off','断开'],['on','接入 120 Ω']];
const networkWiringOptions=[['unspecified','未记录'],['direct','直接连接'],['switch','经交换机'],['other','其他']];
const topologyCache=new Map();
const detectorName=number=>'DET-'+pad(number);
const controllerNumber=(car,slot)=>car+1+slot*maxCars;

function defaultController(project){
  return {can1:true,can2:true,rs485a:false,rs485b:false,ring:project.template==='baseline',bms:'can2',
    detectors:Object.fromEntries(detectorNumbers.slice(0,project.detectors).map(number=>[number,'can1']))};
}
function controllerEthernet(wiring,project,number=1){
  const baseline=project.template==='baseline',host=(baseline?19:29)+number;
  return {
    lan8720a:wiring?.ethernet?.lan8720a??{enabled:true,address:(baseline?'192.0.2.':'198.51.100.')+host,prefixLength:24},
    w5500:wiring?.ethernet?.w5500??{enabled:true,address:(baseline?'203.0.113.':'203.0.113.')+host,prefixLength:24}
  };
}
function connectionConfig(wiring,id){
  const {pins,terminationSwitch,network,auxiliary}=connectionPorts[id],saved=wiring?.connections?.[id];
  return {pins,purpose:saved?.purpose??'',wiringNote:saved?.wiringNote??'',
    ...(terminationSwitch?{terminationSwitch,termination:saved?.termination??'unspecified'}:{}),
    ...(network?{wiringMode:saved?.wiringMode??'unspecified'}:{}),
    ...(auxiliary?{enabled:saved?.enabled??auxiliaryPorts[id].enabled}:{})};
}
function controllerInterfaces(wiring,project,number=1){
  if(!wiring)return [];
  const network=controllerEthernet(wiring,project,number);
  return [
    ...Object.entries(canPorts).map(([id,label])=>({id,label,transport:'CAN',enabled:wiring[id],...connectionConfig(wiring,id)})),
    ...Object.entries(rs485Ports).map(([id,label])=>({id,label,transport:'RS485',enabled:!!wiring[id],...connectionConfig(wiring,id)})),
    ...Object.entries(ethernetPorts).map(([id,{label,hardware}])=>({id,label:label+' · '+hardware,hardware,transport:'Ethernet',...network[id],...connectionConfig(wiring,id)})),
    ...Object.entries(auxiliaryPorts).map(([id,port])=>({id,...port,...connectionConfig(wiring,id)})),
    {id:'can-ring',label:'CAN1 / CAN2',transport:'CAN',enabled:wiring.ring}
  ];
}
function validConnectionConfig(connections){
  if(!connections||Object.getPrototypeOf(connections)!==Object.prototype)return false;
  return Object.entries(connections).every(([id,config])=>{
    if(!Object.hasOwn(connectionPorts,id)||!config||Object.getPrototypeOf(config)!==Object.prototype)return false;
    const {terminationSwitch,network,auxiliary}=connectionPorts[id];
    return Object.entries(config).every(([key,value])=>{
      if(key==='purpose'||key==='wiringNote')return typeof value==='string'&&value.length<=(key==='purpose'?60:180);
      if(key==='termination')return Boolean(terminationSwitch)&&terminationOptions.some(([option])=>value===option);
      if(key==='wiringMode')return Boolean(network)&&networkWiringOptions.some(([option])=>value===option);
      return key==='enabled'&&Boolean(auxiliary)&&typeof value==='boolean';
    });
  });
}
function validEthernetAddress(address){
  if(typeof address!=='string')return false;
  const octets=address.split('.');
  return octets.length===4&&octets.every(octet=>/^(?:0|[1-9]\d{0,2})$/.test(octet)&&Number(octet)<=255);
}
const validPrefixLength=value=>Number.isInteger(value)&&value>=0&&value<=32;
function ethernetError(network){
  for(const [id,config] of Object.entries(network)){
    if(!validEthernetAddress(config.address))return {id,field:'address',message:'请输入有效的 IPv4 地址。'};
    if(!validPrefixLength(config.prefixLength))return {id,field:'prefixLength',message:'子网前缀须为 0–32 的整数。'};
  }
  if(network.lan8720a.enabled&&network.w5500.enabled&&network.lan8720a.address===network.w5500.address){
    return {id:'w5500',field:'address',message:'同一控制器的维护网和业务网不能使用相同的地址。'};
  }
  return null;
}
function validProjectTopology(topology){
  return Array.isArray(topology?.cars)&&topology.cars.length>=1&&topology.cars.length<=maxCars&&topology.cars.every(car=>
    Array.isArray(car)&&car.length<=2&&car.every(controller=>{
      if(!controller||!['can1','can2','ring'].every(key=>typeof controller[key]==='boolean'))return false;
      if(Object.keys(rs485Ports).some(port=>Object.hasOwn(controller,port)&&typeof controller[port]!=='boolean'))return false;
      if(controller.ring&&(!controller.can1||!controller.can2))return false;
      if(controller.bms!=='none'&&(!Object.hasOwn(canPorts,controller.bms)||!controller[controller.bms]))return false;
      if(Object.hasOwn(controller,'connections')&&!validConnectionConfig(controller.connections))return false;
      if(Object.hasOwn(controller,'io')&&!window.PrototypeIO.valid(controller.io))return false;
      if(Object.hasOwn(controller,'ethernet')){
        const ethernet=controller.ethernet;
        if(!ethernet||Object.getPrototypeOf(ethernet)!==Object.prototype||Object.entries(ethernet).some(([id,config])=>
          !Object.hasOwn(ethernetPorts,id)||!config||typeof config.enabled!=='boolean'||!validEthernetAddress(config.address)||!validPrefixLength(config.prefixLength)))return false;
      }
      return controller.detectors&&Object.getPrototypeOf(controller.detectors)===Object.prototype&&
        Object.entries(controller.detectors).every(([number,port])=>detectorNumbers.includes(Number(number))&&number===String(Number(number))&&
          Object.hasOwn(detectorPorts,port)&&controller[port]);
    }));
}
function projectTopology(id=state.project){
  if(!topologyCache.has(id)){
    const saved=readStore(topologyStore+id,null),project=projects[id];
    const topology=validProjectTopology(saved)?saved:{cars:Array.from({length:project.count},()=>[defaultController(project)])};
    const first=topology.cars[0]?.[0];
    const legacy=first&&window.PrototypeStudio?.legacyEthernetAddresses?.(id);
    if(legacy){
      const network=controllerEthernet(first,project,1);
      const migrated={...first.ethernet};
      for(const [port,address] of Object.entries(legacy)){
        if(!first.ethernet?.[port]&&validEthernetAddress(address)&&address!==network[port].address){
          migrated[port]={...network[port],address};
        }
      }
      if(Object.keys(migrated).length&&!ethernetError({...network,...migrated}))first.ethernet=migrated;
    }
    topologyCache.set(id,topology);
  }
  return topologyCache.get(id);
}
function controllerSlots(topology){
  return topology.cars.flatMap((car,index)=>car.map((wiring,slot)=>({number:controllerNumber(index,slot),wiring,
    location:pad(index+1)+' 车厢'+(car.length===2?' · 控制器 '+(slot+1):'')})));
}
function controllerWiring(device){
  return projectTopology().cars[(device.number-1)%maxCars][Math.floor((device.number-1)/maxCars)];
}
function attachedDetectors(wiring){return Object.keys(wiring.detectors).map(Number);}
function canMode(wiring){
  if(wiring.ring)return 'CAN 环网';
  if(wiring.can1&&wiring.can2)return '独立双 CAN';
  return wiring.can1?'CAN1':wiring.can2?'CAN2':'未启用 CAN';
}
function detectorBus(wiring,device,number,ringOrder){
  const port=wiring.detectors[number];
  if(!wiring.ring||!Object.hasOwn(canPorts,port))return detectorPorts[port];
  if(!device.canRingBroken)return 'CAN1 / CAN2';
  return ringOrder.indexOf(number)<Math.ceil(ringOrder.length/2)?'CAN1':'CAN2';
}

function topologyEditor(id,number,initialPane='can'){
  if(!permitted('edit')||!Object.hasOwn(projects,id))return;
  const project=projects[id];
  const stored=JSON.stringify(readStore(topologyStore+id,null));
  const original=projectTopology(id),draft=structuredClone(original);
  const removedCars=new Map(),removedControllers=new Map();
  const panes={can:'CAN',rs485:'RS485',ethernet:'以太网',io:'数字输入与输出',aux:'辅助接口'};
  let carIndex=0,slotIndex=0;
  let pane=Object.hasOwn(panes,initialPane)?initialPane:'can',openProtocol=false;
  const requested=Number(number),requestedCar=(requested-1)%maxCars,requestedSlot=Math.floor((requested-1)/maxCars);
  if(Number.isInteger(requested)&&draft.cars[requestedCar]?.[requestedSlot]){carIndex=requestedCar;slotIndex=requestedSlot;}
  const sizeOptions=(min,max)=>Array.from({length:max-min+1},(_,i)=>[i+min,i+min]);
  showDialog('编组与接线',`<p class="project-form-error" role="alert" hidden></p><div class="project-topology-editor"></div>`,()=>{
    const nextProtocol=openProtocol;
    openProtocol=false;
    if(!permitted('edit'))return false;
    const error=dialog.querySelector('.project-form-error');
    const report=message=>{
      error.hidden=false;error.textContent=window.PrototypeLocale.translate(message,state.lang);
      return false;
    };
    if(JSON.stringify(readStore(topologyStore+id,null))!==stored)return report('编组已在其他窗口修改，请重新打开。');
    if(projectSwitchBlocked(id))return report('请先处理此项目中进行的设备事务。');
    if(!captureIO())return false;
    for(const [car,controllers] of draft.cars.entries()){
      for(const [slot,wiring] of controllers.entries()){
        const issue=ethernetError(controllerEthernet(wiring,project,controllerNumber(car,slot)));
        if(!issue)continue;
        carIndex=car;slotIndex=slot;pane='ethernet';
        refresh(`[data-ethernet="${issue.id}"][data-ethernet-field="${issue.field}"]`);
        root.querySelector(`[data-ethernet="${issue.id}"][data-ethernet-field="${issue.field}"]`)?.scrollIntoView({block:'nearest'});
        return report(issue.message);
      }
    }
    if(!validProjectTopology(draft)||!storeValue(topologyStore+id,draft))return report('无法保存编组配置。');
    topologyCache.set(id,draft);
    const snapshot=fleetFor(id);
    syncFleetTopology(id,snapshot);
    storeValue('fleet.'+id,snapshot);
    if(nextProtocol&&state.project===id&&draft.cars[carIndex][slotIndex]){
      state.selected=controllerNumber(carIndex,slotIndex);
      window.PrototypeStudio.openProtocol(id);
      go('protocol');
    }else render();
    notify('编组配置已保存');
    return true;
  },'保存',true);

  const root=dialog.querySelector('.project-topology-editor');
  window.PrototypeIO.bindEditor(root);
  function captureIO(){
    const wiring=draft.cars[carIndex]?.[slotIndex];
    if(pane!=='io'||!wiring)return true;
    const error=dialog.querySelector('.project-form-error');
    try{
      const io=window.PrototypeIO.collectEditor(root,wiring.io);
      if(window.PrototypeIO.isDefault(io))delete wiring.io;
      else wiring.io=io;
      error.hidden=true;
      return true;
    }catch(issue){
      error.textContent=window.PrototypeLocale.translate(issue.message,state.lang);
      error.hidden=false;
      error.scrollIntoView({block:'nearest'});
      return false;
    }
  }
  function detectorControl(wiring,port,label){
    const picked=attachedDetectors(wiring).filter(number=>port==='ring'?Object.hasOwn(canPorts,wiring.detectors[number]):wiring.detectors[number]===port);
    const options=detectorNumbers.filter(number=>!Object.hasOwn(wiring.detectors,number)).map(number=>[number,detectorName(number)]);
    return `<div class="project-detector-control">
      ${picked.length?`<div class="project-detectors">${picked.map(number=>`<button type="button" class="project-detector" data-remove="${number}" title="移除探测器" aria-label="移除 ${detectorName(number)}">${detectorName(number)}${icon('close',13)}</button>`).join('')}</div>`:'<p class="muted">未接入探测器</p>'}
      <select data-topology="${port}-detector" aria-label="${label} · 添加探测器"${options.length?'':' disabled'}>${selOptions([['','添加探测器'],...options],'')}</select></div>`;
  }
  function wiringFields(wiring,port){
    const config=connectionConfig(wiring,port);
    const attrs=field=>`data-connection="${port}" data-connection-field="${field}"`;
    return `<div class="project-connection-fields">
      <label class="field">用途说明<input type="text" ${attrs('purpose')} data-no-i18n maxlength="60" value="${esc(config.purpose)}"></label>
      ${config.terminationSwitch?`<label class="field">终端电阻（实物开关）<select ${attrs('termination')}>${selOptions(terminationOptions,config.termination)}</select></label>`:''}
      ${config.wiringMode?`<label class="field">接线方式<select ${attrs('wiringMode')}>${selOptions(networkWiringOptions,config.wiringMode)}</select></label>`:''}
      <label class="field">接线备注<input type="text" ${attrs('wiringNote')} data-no-i18n maxlength="180" value="${esc(config.wiringNote)}"></label>
      ${config.terminationSwitch?`<small class="muted">拨码开关 <code>${config.terminationSwitch}</code></small>`:''}
    </div>`;
  }
  function busPanel(wiring,port,label){
    const {pins}=connectionPorts[port];
    return `<section class="project-can-panel" aria-labelledby="bus-${port}">
      <h3 id="bus-${port}">${label}</h3><small class="muted mono">${pins}</small>
      <label class="check-label"><input type="checkbox" data-topology="${port}"${wiring[port]?' checked':''}>启用接口</label>
      ${wiringFields(wiring,port)}
      ${wiring[port]&&!(wiring.ring&&Object.hasOwn(canPorts,port))?detectorControl(wiring,port,label):''}</section>`;
  }
  function auxiliaryPanels(wiring){
    const cards=Object.entries(auxiliaryPorts).map(([port,{label,hardware}])=>{
      const {pins,enabled}=connectionConfig(wiring,port);
      return `<section class="project-can-panel" aria-labelledby="aux-${port}">
        <h3 id="aux-${port}">${label}</h3><small class="muted"><code>${pins}</code> · <span>${hardware}</span></small>
        <label class="check-label"><input type="checkbox" data-connection="${port}" data-connection-field="enabled"${enabled?' checked':''}>启用接口</label>
        ${wiringFields(wiring,port)}</section>`;
    }).join('');
    return `<div class="project-can-panels">${cards}</div><details class="project-physical-reference">
      <summary>固定硬件接口</summary><dl class="kv">
        <div><dt>P4</dt><dd>SWD 调试</dd></div><div><dt>P5</dt><dd>硬件复位</dd></div><div><dt>P6</dt><dd>USB 主机</dd></div>
      </dl></details>`;
  }
  function interfacePanels(wiring){
    if(pane==='io'){
      const options=window.PrototypeStudio.workflowEvents(id)
        .map(({id:eventId,label})=>`<option value="${esc(eventId)}" label="${esc(label)}"></option>`).join('');
      return window.PrototypeIO.renderEditor(wiring.io,{lang:state.lang})+
        `<datalist id="project-workflow-events" data-no-i18n>${options}</datalist>`;
    }
    if(pane==='aux')return auxiliaryPanels(wiring);
    if(pane==='ethernet'){
      const network=controllerEthernet(wiring,project,controllerNumber(carIndex,slotIndex));
      return `<div class="project-can-panels">${Object.entries(ethernetPorts).map(([port,{label,hardware}])=>{
        const config=network[port],disabled=config.enabled?'':' disabled';
        return `<section class="project-can-panel project-ethernet-panel" aria-labelledby="network-${port}">
          <h3 id="network-${port}">${label}</h3><small class="muted mono">${hardware} · ${connectionPorts[port].pins}</small>
          <label class="check-label"><input type="checkbox" data-ethernet="${port}" data-ethernet-field="enabled"${config.enabled?' checked':''}>启用接口</label>
          <label class="field">IPv4 地址<input type="text" inputmode="decimal" autocomplete="off" spellcheck="false" data-ethernet="${port}" data-ethernet-field="address" value="${esc(config.address)}"${disabled}></label>
          <label class="field">子网前缀长度<input type="text" inputmode="numeric" autocomplete="off" data-ethernet="${port}" data-ethernet-field="prefixLength" value="${esc(config.prefixLength)}"${disabled}></label>
          ${wiringFields(wiring,port)}</section>`;
      }).join('')}</div>`;
    }
    const serial=pane==='rs485',ports=serial?rs485Ports:canPorts;
    return `${serial?'':`<label class="check-label"><input type="checkbox" data-topology="ring"${wiring.ring?' checked':''}${wiring.can1&&wiring.can2?'':' disabled'}>CAN1 与 CAN2 连成环路</label>`}
      ${!serial&&wiring.ring?`<section class="project-can-panel"><h3>环路探测器</h3>
        <p class="muted project-can-description">两端共用一组探测器，用于检测环路中间断路。</p>
        ${detectorControl(wiring,'ring','环路探测器')}</section>`:''}
      <div class="project-can-panels">${Object.entries(ports).map(([port,label])=>busPanel(wiring,port,label)).join('')}</div>
      ${serial?'':`<label class="project-topology-row"><span>BMS 接入</span><select data-topology="bms">${selOptions([['none','未接入'],...Object.entries(canPorts).filter(([port])=>wiring[port])],wiring.bms)}</select></label>`}`;
  }
  function refresh(focus){
    const car=draft.cars[carIndex],wiring=car[slotIndex];
    root.innerHTML=`<strong class="project-topology-name"${Object.hasOwn(projectTemplates,id)?'':' data-no-i18n'}>${esc(project.name)}</strong>
      <label class="project-topology-row"><span>车厢数量</span><select data-topology="cars">${selOptions(sizeOptions(1,maxCars),draft.cars.length)}</select></label>
      <div class="project-car-picker" role="group" aria-label="选择车厢">${draft.cars.map((_,i)=>`<button type="button" class="btn" data-car-index="${i}" aria-label="${pad(i+1)} 车厢" aria-pressed="${carIndex===i}">${pad(i+1)}</button>`).join('')}</div>
      <div class="project-car-heading"><h3>${pad(carIndex+1)} 车厢</h3><label class="project-topology-row"><span>控制器数量</span><select data-topology="controllers">${selOptions(sizeOptions(0,2),car.length)}</select></label></div>
      ${wiring?`<div class="project-controller-picker" role="group" aria-label="选择控制器">${car.map((_,i)=>`<button type="button" class="btn" data-slot-index="${i}" aria-pressed="${slotIndex===i}">控制器 ${i+1}</button>`).join('')}</div>
        <div class="tabs" role="group" aria-label="选择接口类型">${Object.entries(panes).map(([key,label])=>`<button type="button" data-interface-pane="${key}" aria-pressed="${pane===key}">${label}</button>`).join('')}</div>
        ${interfacePanels(wiring)}${state.project===id?`<button type="button" class="text-btn" data-open-protocol>${icon('chevron',14)}保存并配置协议</button>`:''}`:'<p class="muted">此车厢未配置控制器。</p>'}`;
    translate(root);
    if(focus)root.querySelector(focus)?.focus({preventScroll:true});
  }
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');
    if(!button)return;
    if(button.hasAttribute('data-open-protocol')){
      if(!root.closest('form').reportValidity())return;
      openProtocol=true;
      root.closest('form').requestSubmit();
    }else if(Object.hasOwn(panes,button.dataset.interfacePane)){
      if(!captureIO())return;
      pane=button.dataset.interfacePane;
      refresh(`[data-interface-pane="${pane}"]`);
    }else if(button.dataset.carIndex!==undefined){
      if(!captureIO())return;
      carIndex=Number(button.dataset.carIndex);slotIndex=0;
      refresh(`[data-car-index="${carIndex}"]`);
    }else if(button.dataset.slotIndex!==undefined){
      if(!captureIO())return;
      slotIndex=Number(button.dataset.slotIndex);
      refresh(`[data-slot-index="${slotIndex}"]`);
    }else if(button.dataset.remove){
      const wiring=draft.cars[carIndex][slotIndex],number=button.dataset.remove;
      const assigned=wiring.detectors[number];
      const port=wiring.ring&&Object.hasOwn(canPorts,assigned)?'ring':assigned;
      delete wiring.detectors[number];
      refresh(`[data-topology="${port}-detector"]`);
    }
  });
  function applyConnection(input){
    const id=input.dataset.connection,key=input.dataset.connectionField;
    const wiring=draft.cars[carIndex][slotIndex],existing=wiring.connections?.[id]??{};
    const value=key==='enabled'?input.checked:input.value.trim();
    if(existing[key]===value)return;
    const config={...existing,[key]:value};
    if(!validConnectionConfig({[id]:config}))return;
    const connections=wiring.connections??={};
    connections[id]=config;
  }
  root.addEventListener('input',event=>{
    const input=event.target,port=input.dataset.ethernet,field=input.dataset.ethernetField;
    if(Object.hasOwn(connectionPorts,input.dataset.connection)){
      if(input.type==='text')applyConnection(input);
      return;
    }
    if(!Object.hasOwn(ethernetPorts,port))return;
    const wiring=draft.cars[carIndex][slotIndex],number=controllerNumber(carIndex,slotIndex);
    const network=wiring.ethernet??={};
    const config=network[port]??={...controllerEthernet(wiring,project,number)[port]};
    const value=input.value.trim();
    if(field==='address')config.address=value;
    else if(field==='prefixLength')config.prefixLength=/^\d{1,2}$/.test(value)?Number(value):value;
    else if(field==='enabled'){
      config.enabled=input.checked;
      if(!config.enabled){
        const previous=controllerEthernet(original.cars[carIndex]?.[slotIndex],project,number)[port];
        if(!validEthernetAddress(config.address))config.address=previous.address;
        if(!validPrefixLength(config.prefixLength))config.prefixLength=previous.prefixLength;
      }
      refresh(`[data-ethernet="${port}"][data-ethernet-field="enabled"]`);
    }
  });
  root.addEventListener('change',event=>{
    const input=event.target,key=input.dataset.topology,value=input.value;
    if(Object.hasOwn(connectionPorts,input.dataset.connection)){applyConnection(input);return;}
    if(!key)return;
    const car=draft.cars[carIndex],wiring=car[slotIndex];
    if((key==='cars'||key==='controllers')&&!captureIO()){
      input.value=key==='cars'?draft.cars.length:car.length;
      return;
    }
    if(key==='cars'){
      const count=Number(value);
      while(draft.cars.length>count)removedCars.set(draft.cars.length-1,draft.cars.pop());
      while(draft.cars.length<count)draft.cars.push(removedCars.get(draft.cars.length)||[defaultController(project)]);
      if(carIndex>=count){carIndex=count-1;slotIndex=0;}
    }else if(key==='controllers'){
      const count=Number(value);
      while(car.length>count)removedControllers.set(carIndex*2+car.length-1,car.pop());
      while(car.length<count)car.push(removedControllers.get(carIndex*2+car.length)||defaultController(project));
      slotIndex=Math.max(0,Math.min(slotIndex,count-1));
    }else if(Object.hasOwn(detectorPorts,key)){
      wiring[key]=input.checked;
      if(!input.checked){
        const isCan=Object.hasOwn(canPorts,key),other=key==='can1'?'can2':'can1';
        for(const [number,port] of Object.entries(wiring.detectors)){
          if(port!==key)continue;
          if(isCan&&wiring.ring&&wiring[other])wiring.detectors[number]=other;
          else delete wiring.detectors[number];
        }
        if(isCan)wiring.ring=false;
        if(wiring.bms===key)wiring.bms='none';
      }
    }else if(key==='ring')wiring.ring=input.checked&&wiring.can1&&wiring.can2;
    else if(key==='bms')wiring.bms=value;
    else if(key.endsWith('-detector')&&value)wiring.detectors[value]=key==='ring-detector'?'can1':key.split('-')[0];
    refresh(`[data-topology="${key}"]`);
  });
  refresh();
}
