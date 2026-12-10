/* Local receive monitor for the HTML prototype. The caller supplies the active controller and effective protocol. */
(() => {
  'use strict';
  const portIds={CAN1:'can1',CAN2:'can2','CAN1 / CAN2':'can-ring','RS485-A':'rs485a','RS485-B':'rs485b'};
  const ethernetIds=['lan8720a','w5500'];
  const networkTypes=['UDP','TRDP PD','TRDP MD'];
  const pointLimit=25;
  const monitors=new Map();
  const subscribers=new Set();
  const portSignature=port=>JSON.stringify([port.transport,port.address,port.prefixLength]);
  const supportedEthernet=id=>ethernetIds.includes(id);
  const interfaceId=e=>Object.hasOwn(portIds,e.target)?portIds[e.target]:e.interfaceId??'w5500';
  const canFormat=e=>e.frame?.idFormat??(e.messageId>0x7ff?'extended':'standard');
  const receivePorts=ctx=>(ctx.interfaces??[]).filter(port=>port.enabled&&port.id!=='can-ring');
  const usesPort=(e,port,ctx)=>interfaceId(e)===port.id||interfaceId(e)==='can-ring'&&port.transport==='CAN'&&
    (ctx.interfaces??[]).some(item=>item.id==='can-ring'&&item.enabled);

  const supportsEndpoint=(e,port,ctx)=>e.direction!=='TX'&&usesPort(e,port,ctx)&&
    (port.transport==='Ethernet'?networkTypes.includes(e.type):e.type===port.transport);

  function candidates(endpoints,port,ctx){
    return endpoints.filter(endpoint=>supportsEndpoint(endpoint,port,ctx));
  }
  function identityMatches(e,meta){
    if(e.type==='CAN')return e.messageId===meta.id&&canFormat(e)===meta.format;
    if(e.type==='RS485')return true;
    return e.type===meta.type&&e.target===meta.address&&e.port===meta.port&&
      (e.type==='UDP'||e.messageId===meta.id);
  }
  function matchFrame(endpoints,port,ctx,meta,bytes,codec){
    const possible=port.enabled?candidates(endpoints,port,ctx).filter(e=>identityMatches(e,meta)):[];
    if(!possible.length)return {status:'unknown',detail:'此接口上没有匹配的接收报文。'};
    const decoded=[],errors=[];
    for(const endpoint of possible){
      try{
        if(endpoint.length!==bytes.length)throw Error('接收字节数与报文长度不一致。');
        decoded.push({endpoint,signals:codec.decode(endpoint,bytes)});
      }catch(error){errors.push(error.message);}
    }
    if(!decoded.length)return {status:'invalid',detail:[...new Set(errors)].join(' · ')};
    if(decoded.length>1)return {status:'conflict',detail:decoded.map(({endpoint})=>codec.name(endpoint)).join(' / ')};
    return {status:'decoded',...decoded[0]};
  }
  function sampleMetadata(endpoint){
    return {type:networkTypes.includes(endpoint.type)?endpoint.type:'UDP',id:endpoint.messageId,
      address:endpoint.target,port:endpoint.port,format:canFormat(endpoint)};
  }

  function portBinding(endpoint,ctx){
    const id=interfaceId(endpoint),port=(ctx.interfaces??[]).find(item=>item.id===id);
    const label=port?.label??(id==='can-ring'?'CAN1 / CAN2':id==='lan8720a'?'LAN8720A':id==='w5500'?'W5500':endpoint.target);
    return {label,available:Boolean(port?.enabled)};
  }

  function monitorState(ctx,protocol,ports,create=false){
    const deviceId=ctx.device?.id;
    if(!deviceId)return null;
    let devices=monitors.get(ctx.project);
    if(!devices&&create){devices=new Map();monitors.set(ctx.project,devices);}
    let state=devices?.get(deviceId);
    if(!state&&create){
      state={revision:null,definitions:new Map(),inputs:new Map(),sequence:0};
      devices.set(deviceId,state);
    }
    if(!state)return null;
    const revision=protocol.revision??protocol.endpoints;
    if(state.revision!==revision){
      const definitions=new Map(protocol.endpoints.map(endpoint=>[endpoint.id,JSON.stringify(endpoint)]));
      for(const {messages} of state.inputs.values()){
        for(const id of messages.keys()){
          if(!definitions.has(id)||state.definitions.get(id)!==definitions.get(id))messages.delete(id);
        }
      }
      state.definitions=definitions;
      state.revision=revision;
    }
    for(const [id,input] of state.inputs){
      const port=ports.find(item=>item.id===id);
      if(!port||portSignature(port)!==input.signature){state.inputs.delete(id);continue;}
      const eligible=new Set(candidates(protocol.endpoints,port,ctx).map(endpoint=>endpoint.id));
      for(const message of input.messages.keys())if(!eligible.has(message))input.messages.delete(message);
    }
    return state;
  }

  function recordFrame(ctx,protocol,state,port,meta,bytes,time){
    if(!port||!state)return {status:'unknown',detail:'此接口上没有匹配的接收报文。'};
    const result=matchFrame(protocol.endpoints,port,ctx,meta,bytes,protocol.codec);
    if(result.status!=='decoded')return result;
    let input=state.inputs.get(port.id);
    if(!input){input={signature:portSignature(port),messages:new Map()};state.inputs.set(port.id,input);}
    const message=result.endpoint.id;
    let history=input.messages.get(message);
    if(!history){history=[];input.messages.set(message,history);}
    const entry={time,values:new Map(result.signals.map(signal=>[signal.id,signal.value]))};
    history.push(entry);
    if(history.length>1&&history.at(-2).time>time)history.sort((left,right)=>left.time-right.time);
    if(history.length>pointLimit)history.splice(0,history.length-pointLimit);
    return result;
  }

  function emitReading(ctx){
    for(const listener of subscribers)listener({project:ctx.project,deviceId:ctx.device.id});
  }

  function subscribe(listener){
    subscribers.add(listener);
    return ()=>subscribers.delete(listener);
  }

  function ingest(ctx,protocol,portId,meta,bytes,time=Date.now()){
    const ports=receivePorts(ctx);
    const port=ports.find(item=>item.id===portId);
    const state=monitorState(ctx,protocol,ports,Boolean(port));
    const result=recordFrame(ctx,protocol,state,port,meta,bytes,time);
    if(result.status==='decoded')emitReading(ctx);
    return result;
  }

  function monitorRows(ctx,protocol,now=Date.now(),staleAfterMs=7200){
    const ports=receivePorts(ctx);
    const state=monitorState(ctx,protocol,ports);
    if(!ctx.device)return [];
    return protocol.endpoints.flatMap(endpoint=>{
      const sources=ports.filter(port=>supportsEndpoint(endpoint,port,ctx));
      if(!sources.length)return [];
      const portId=interfaceId(endpoint),portLabel=portBinding(endpoint,ctx).label;
      const messageLabel=protocol.codec.name(endpoint);
      const readings=sources.flatMap(port=>state?.inputs.get(port.id)?.messages.get(endpoint.id)??[]);
      if(sources.length>1)readings.sort((left,right)=>left.time-right.time);
      return endpoint.fields.map(signal=>{
        const history=readings.filter(entry=>entry.values.has(signal.id)).slice(-pointLimit)
          .map(entry=>({time:entry.time,value:entry.values.get(signal.id)}));
        const last=history.at(-1);
        const status=ctx.device.status==='offline'?'offline':!last?'waiting':
          ctx.device.status==='stale'||now-last.time>staleAfterMs?'stale':'live';
        return {key:[portId,endpoint.id,signal.id].join(':'),portId,portLabel,
          messageId:endpoint.id,messageLabel,signalId:signal.id,label:protocol.codec.signalName(signal),
          unit:signal.unit,bitLength:signal.bitLength??null,value:last?.value??null,time:last?.time??null,status,history};
      });
    });
  }

  function simulatedMonitorTick(ctx,protocol,time=Date.now()){
    if(!ctx.device?.id||['offline','stale'].includes(ctx.device.status))return 0;
    const ports=receivePorts(ctx);
    let state=monitorState(ctx,protocol,ports);
    let stored=0;
    for(const endpoint of protocol.endpoints){
      const port=ports.find(item=>supportsEndpoint(endpoint,item,ctx));
      if(!port||!endpoint.fields.length)continue;
      state??=monitorState(ctx,protocol,ports,true);
      const sample=protocol.codec.sample(endpoint,state.sequence);
      const result=recordFrame(ctx,protocol,state,port,sampleMetadata(endpoint),sample,time);
      if(result.status==='decoded')stored++;
    }
    if(stored){
      state.sequence++;
      emitReading(ctx);
    }
    return stored;
  }

  window.PrototypeReceive={interfaceId,supportedEthernet,portBinding,matchFrame,monitorRows,ingest,simulatedMonitorTick,subscribe};
})();
