/* Classical CAN capture and isolated bench loopback for the prototype. */
(() => {
  'use strict';
  const transports=[['can1','CAN1'],['can2','CAN2']];
  const bitrates=[['125','125 kbit/s'],['250','250 kbit/s'],['500','500 kbit/s'],['1000','1 Mbit/s']];
  const formats=[['standard','标准帧'],['extended','扩展帧']];
  const maximumRows=200;
  const labelFor=transport=>transports.find(([key])=>key===transport)[1];
  const frameHex=bytes=>[...bytes].map(byte=>byte.toString(16).toUpperCase().padStart(2,'0')).join(' ');
  const idHex=id=>'0x'+id.toString(16).toUpperCase();
  function create(){
    return {adapter:'direct',bitrate:'250',rows:[],rx:0,tx:0,sequence:0,capturing:false,queue:[],
      filter:'',direction:'all',id:'0x321',format:'standard',bytes:'10 20 30 40'};
  }
  function validate(transport,data,ctx){
    return ctx.bench||ctx.interfaces.some(port=>port.id===transport&&port.enabled)?'':'项目未启用此 CAN 接口。';
  }
  function settings(transport,data,ctx){
    const {options,esc}=ctx,disabled=ctx.connected||!ctx.editable?' disabled':'';
    return `<label class="field">CAN 适配器<select data-can-setting="adapter"${disabled}>
      ${options([['direct','Windows 直连'],['proxy','Windows 代理']],data.adapter)}</select></label>
      <label class="field">总线速率<select data-can-setting="bitrate"${disabled}>${options(bitrates,data.bitrate)}</select></label>
      <span class="dbg-meta dbg-field-info"><code>USBCAN-2E-U</code> · ${esc(ctx.interfaces.find(port=>port.id===transport)?.pins||'')} · <span>经典 CAN</span></span>`;
  }
  function record(data,row){
    data.rows.push({...row,time:Date.now()});
    if(data.rows.length>maximumRows)data.rows.shift();
    if(row.direction==='RX')data.rx++;
    else data.tx++;
  }
  function receiveSample(transport,data,ctx){
    const protocol=window.PrototypeStudio.monitorProtocol(ctx.project,ctx.lang);
    const receiver=window.PrototypeReceive;
    const ring=ctx.interfaces.some(port=>port.id==='can-ring'&&port.enabled);
    const assigned=protocol.endpoints.filter(endpoint=>{
      const binding=receiver.interfaceId(endpoint);
      return endpoint.type==='CAN'&&endpoint.direction!=='TX'&&(binding===transport||binding==='can-ring'&&ring);
    });
    const index=data.sequence++;
    const endpoint=assigned.length?assigned[index%assigned.length]:null;
    const id=endpoint?.messageId??0x321+index%3;
    const format=endpoint?.frame?.idFormat??(id>0x7ff?'extended':'standard');
    const bytes=endpoint?protocol.codec.sample(endpoint,index):Uint8Array.of(0x10+index%12,0,0x22,1);
    const matched=receiver.ingest(ctx,protocol,transport,{id,format},bytes);
    record(data,{direction:'RX',id,format,bytes,endpoint:matched.status==='decoded'?matched.endpoint:null});
  }
  function onConnect(transport,data,ctx){
    data.capturing=true;
    receiveSample(transport,data,ctx);
  }
  function onDisconnect(transport,data){
    data.capturing=false;
    data.queue=[];
  }
  function readFrame(data){
    const id=data.id.trim(),hex=data.bytes.trim();
    const limit=data.format==='extended'?0x1fffffff:0x7ff;
    if(!/^(?:0x[0-9a-f]{1,8}|[0-9]{1,10})$/i.test(id)||Number(id)>limit)throw Error('CAN 标识超出所选帧格式的范围。');
    if(hex&&!/^[0-9a-f]{2}(?:[\s-]+[0-9a-f]{2}){0,7}$/i.test(hex))throw Error('请输入最多 8 个十六进制字节。');
    return {direction:'TX',id:Number(id),format:data.format,bytes:Uint8Array.from(hex?hex.split(/[\s-]+/).map(value=>parseInt(value,16)):[])};
  }
  function rows(data,ctx){
    const query=data.filter.trim().toUpperCase(),codec=window.PrototypeStudio.monitorProtocol(ctx.project,ctx.lang).codec;
    const items=data.rows.filter(row=>{
      if(data.direction!=='all'&&data.direction!==row.direction)return false;
      return !query||[idHex(row.id),frameHex(row.bytes)].some(value=>value.toUpperCase().includes(query));
    });
    if(!items.length)return `<div class="empty dbg-empty">${data.rows.length?'没有匹配的报文':'等待采集报文'}</div>`;
    return `<div class="table-wrap"><table class="dbg-table"><thead><tr><th>时间</th><th>方向</th><th>CAN ID</th><th>格式</th><th>DLC</th><th>数据（HEX）</th><th>匹配报文</th></tr></thead>
      <tbody>${items.slice().reverse().map(row=>`<tr><td class="mono">${ctx.esc(ctx.time(row.time))}</td><td><span class="dbg-pill dbg-dir-${row.direction.toLowerCase()}">${row.direction}</span></td>
      <td class="mono">${idHex(row.id)}</td><td>${row.format==='extended'?'扩展帧':'标准帧'}</td><td>${row.bytes.length}</td><td class="mono">${frameHex(row.bytes)||'—'}</td>
      <td data-no-i18n>${row.endpoint?ctx.esc(codec.name(row.endpoint)):'—'}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function counts(data){
    return `<span><strong>${data.rx}</strong> RX</span><span><strong>${data.tx}</strong> TX</span><span><strong>${data.rows.length}</strong> / ${maximumRows}</span>`;
  }
  function button(action,label,disabled=false,primary=false){
    return `<button class="btn${primary?' primary':''}" type="button" data-can-action="${action}"${disabled?' disabled':''}>${label}</button>`;
  }
  function render(transport,data,ctx){
    const allowSend=ctx.connected&&ctx.bench&&!ctx.maintenanceBusy;
    const {esc,options}=ctx;
    return `<div class="dbg-can"><section class="card dbg-card">
      <div class="dbg-head"><div class="dbg-actions"><h2>报文采集</h2><span class="dbg-pill">${labelFor(transport)}</span></div><div class="dbg-actions">
        ${button('capture',data.capturing?'暂停采集':'开始采集',!ctx.connected)}${button('export','导出 CSV',!data.rows.length)}${button('clear','清空报文',!data.rows.length)}</div></div>
      <div class="dbg-head"><div class="dbg-actions"><input type="search" aria-label="按 ID 或数据筛选" placeholder="按 ID 或数据筛选" data-can-filter value="${esc(data.filter)}">
        <select aria-label="收发方向" data-can-setting="direction">${options([['all','全部方向'],['RX','RX'],['TX','TX']],data.direction)}</select></div>
        <div data-can-counts class="dbg-can-counts">${counts(data)}</div></div>
      <div data-debug-output data-can-results>${rows(data,ctx)}</div></section>
      ${ctx.mode==='bench'?`<section class="card dbg-card"><div class="dbg-head"><h2>模拟报文发送</h2><span class="muted" data-can-queue></span></div>
        <div class="dbg-fields"><label class="field">帧格式<select data-can-setting="format">${options(formats,data.format)}</select></label>
        <label class="field">CAN ID<input data-can-setting="id" spellcheck="false" maxlength="12" value="${esc(data.id)}"></label>
        <label class="field">数据（HEX）<input data-can-setting="bytes" spellcheck="false" maxlength="32" value="${esc(data.bytes)}"></label></div>
        <div class="dbg-actions">${button('send','模拟发送',!allowSend,true)}${button('repeat','重复 5 帧',!allowSend)}${button('replay','回放最近发送',!allowSend||!data.rows.some(row=>row.direction==='TX'))}${button('cancel','取消序列',!data.queue.length)}</div></section>`:''}</div>`;
  }
  function update(root,data,ctx){
    const results=root.querySelector('[data-can-results]');
    const previous=results.querySelector('.table-wrap');
    const left=previous?.scrollLeft??0,top=previous?.scrollTop??0;
    results.innerHTML=rows(data,ctx);
    window.PrototypeLocale.apply(results,ctx.lang);
    const scroller=results.querySelector('.table-wrap');
    if(scroller){scroller.scrollLeft=left;scroller.scrollTop=top;}
    root.querySelector('[data-can-counts]').innerHTML=counts(data);
    const remaining=root.querySelector('[data-can-queue]');
    if(remaining)remaining.textContent=data.queue.length?'× '+data.queue.length:'';
    root.querySelector('[data-can-action="clear"]').disabled=!data.rows.length;
    root.querySelector('[data-can-action="export"]').disabled=!data.rows.length;
    const cancel=root.querySelector('[data-can-action="cancel"]');
    if(cancel)cancel.disabled=!data.queue.length;
    const replay=root.querySelector('[data-can-action="replay"]');
    if(replay)replay.disabled=!ctx.connected||!ctx.bench||ctx.maintenanceBusy||!data.rows.some(row=>row.direction==='TX');
  }
  function tick(transport,data,ctx,root){
    const queued=data.queue.length>0;
    if(queued){
      if(ctx.bench&&!ctx.maintenanceBusy)record(data,data.queue.shift());
      else data.queue=[];
    }
    if(data.capturing)receiveSample(transport,data,ctx);
    if(queued||data.capturing)update(root,data,ctx);
  }
  function bind(root,transport,data,ctx){
    root.addEventListener('input',event=>{
      const input=event.target,key=input.dataset.canSetting;
      if(key==='id'||key==='bytes')data[key]=input.value;
      else if(input.hasAttribute('data-can-filter')){
        data.filter=input.value;
        update(root,data,ctx);
      }
    });
    root.addEventListener('change',event=>{
      const {canSetting:key}=event.target.dataset;
      if(['adapter','bitrate','format','direction'].includes(key)){
        data[key]=event.target.value;
        if(key==='direction')update(root,data,ctx);
      }
    });
    root.addEventListener('click',event=>{
      const button=event.target.closest('[data-can-action]');
      if(!button||button.disabled)return;
      const action=button.dataset.canAction;
      if(action==='capture'){
        if(!ctx.connected)return;
        data.capturing=!data.capturing;
        if(data.capturing)receiveSample(transport,data,ctx);
        ctx.rerender();
        document.querySelector('[data-can-action="capture"]')?.focus({preventScroll:true});
        return;
      }
      if(action==='export'){
        const csv=['time,channel,direction,id,format,dlc,data',...data.rows.map(row=>
          [new Date(row.time).toISOString(),labelFor(transport),row.direction,idHex(row.id),row.format,row.bytes.length,frameHex(row.bytes)].join(','))].join('\r\n');
        ctx.saveFile(ctx.device.id+'-'+labelFor(transport)+'.csv',csv,'text/csv;charset=utf-8');
        return;
      }
      if(action==='clear'){data.rows=[];data.rx=0;data.tx=0;}
      else if(action==='cancel')data.queue=[];
      else {
        if(!ctx.connected||!ctx.bench||ctx.maintenanceBusy)return;
        try{
          if(action==='send')record(data,readFrame(data));
          else if(action==='repeat')data.queue=Array(5).fill(readFrame(data));
          else if(action==='replay')data.queue=data.rows.filter(row=>row.direction==='TX').slice(-5);
          ctx.audit('CAN 模拟发送',ctx.device.id,'info','诊断',labelFor(transport));
        }catch(error){return ctx.notify(error.message);}
      }
      update(root,data,ctx);
    });
  }

  window.PrototypeDebugPanes??={};
  window.PrototypeDebugPanes.can={title:'CAN',transports,create,validate,settings,render,bind,tick,onConnect,onDisconnect};
})();
