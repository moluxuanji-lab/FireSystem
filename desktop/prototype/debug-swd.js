/* SWD inspection for the offline review workbench. */
(() => {
  'use strict';

  const probes=[['jlink','J-Link'],['stlink','ST-LINK']];
  const speeds=['100','400','1000','2000','4000'];
  const attachModes=[['normal','连接运行中目标'],['reset-halt','复位后暂停']];
  const regions=[
    {id:'flash',name:'内部 Flash',start:0x08000000,bytes:512*1024},
    {id:'sram',name:'SRAM',start:0x20000000,bytes:128*1024},
    {id:'ccm',name:'CCM RAM',start:0x10000000,bytes:64*1024}
  ];
  const hex=(value,digits)=>value.toString(16).toUpperCase().padStart(digits,'0');
  const addressOf=value=>'0x'+hex(value,8);
  const coreRoom=ctx=>ctx.editable&&!ctx.maintenanceBusy;
  const operationLabels={
    halt:'暂停',resume:'继续',step:'单步',reset:'模拟复位'
  };

  function create(){
    return {probe:'jlink',speed:'1000',attach:'normal',running:false,steps:0,registers:null,log:[],
      region:'flash',address:addressOf(regions[0].start),length:'64',dump:null,error:''};
  }

  function settings(transport,data,ctx){
    const {options,connected}=ctx,locked=connected?' disabled':'';
    return `<label class="field"><span>调试探针</span><select data-swd-field="probe"${locked}>${options(probes,data.probe)}</select></label>
      <label class="field"><span>目标芯片</span><input type="text" value="STM32F407ZET6" readonly></label>
      <label class="field"><span>SWD 时钟</span><select data-swd-field="speed"${locked}>${options(speeds.map(value=>[value,value+' kHz']),data.speed)}</select></label>
      <label class="field"><span>连接方式</span><select data-swd-field="attach"${locked}>${options(attachModes,data.attach)}</select></label>`;
  }

  function validate(transport,data,ctx){
    if(!probes.some(([id])=>id===data.probe)||!speeds.includes(data.speed)||!attachModes.some(([id])=>id===data.attach)){
      return '请检查 SWD 连接参数。';
    }
    if(data.attach==='reset-halt'&&!coreRoom(ctx))return '当前目标不可执行核心控制。';
    return '';
  }

  function entry(data,label,detail=''){
    data.log.push({label,detail,at:Date.now()});
    if(data.log.length>40)data.log.shift();
  }

  function snapshot(data){
    const steps=data.steps;
    data.registers=Object.fromEntries(Array.from({length:13},(_,index)=>['R'+index,index===0?steps:0]));
    Object.assign(data.registers,{SP:0x20020000,LR:0xFFFFFFFD,PC:0x08000100+2*steps,xPSR:0x01000000});
  }

  function onConnect(transport,data){
    data.running=data.attach!=='reset-halt';
    data.steps=0;
    data.dump=null;
    data.error='';
    snapshot(data);
    entry(data,'已连接',`${data.probe==='jlink'?'J-Link':'ST-LINK'} · SWD · ${data.speed} kHz`);
    if(!data.running)entry(data,'已暂停');
  }

  function onDisconnect(transport,data){
    entry(data,'已断开');
  }

  function action(ctx,key,label,disabled=false,primary=false){
    return `<button type="button" class="btn${primary?' primary':''}" data-swd-action="${key}"${disabled?' disabled':''}>${ctx.esc(label)}</button>`;
  }

  function corePanel(data,ctx){
    const name=ctx.connected?(data.running?'运行中':'已暂停'):'未连接';
    const tone=ctx.connected?(data.running?'good':'warn'):'idle';
    const control=ctx.connected&&coreRoom(ctx);
    const registers=ctx.connected&&data.registers?
      `<dl class="dbg-swd-registers">${Object.entries(data.registers).map(([key,value])=>`<div><dt>${key}</dt><dd><code>${addressOf(value)}</code></dd></div>`).join('')}</dl>`:
      '<p class="dbg-empty">连接调试探针后查看寄存器。</p>';
    return `<section class="dbg-card"><div class="dbg-meta"><h2>核心控制</h2><span class="chip ${tone}"><i></i>${name}</span></div>
      <div class="dbg-actions">${action(ctx,'halt','暂停',!control||!data.running)}
        ${action(ctx,'resume','继续',!control||data.running)}${action(ctx,'step','单步',!control||data.running)}
        ${action(ctx,'reset','模拟复位',!control)}</div>
      ${ctx.connected&&!control?'<p class="muted">当前目标不可执行核心控制。</p>':''}
    </section>
    <section class="dbg-card"><div class="dbg-meta"><h2>寄存器</h2>${action(ctx,'registers','读取寄存器',!ctx.connected)}</div>${registers}</section>`;
  }

  function readMemory(data){
    const input=data.address.trim();
    const start=/^(?:0x)?[0-9a-f]{1,8}$/i.test(input)?Number.parseInt(input,16):NaN;
    const count=/^\d+$/.test(data.length.trim())?Number(data.length):NaN;
    if(!Number.isInteger(count)||count<1||count>256)return '读取长度须为 1–256 字节。';
    const region=regions.find(region=>start>=region.start&&start+count<=region.start+region.bytes);
    if(!region)return '地址或读取范围超出所选板型的内存区域。';
    const bytes=Uint8Array.from({length:count},(_,index)=>{
      const offset=start-region.start+index;
      return (0x5a+(offset*31)^(offset>>>5))&0xff;
    });
    data.dump={start,bytes};
    data.region=region.id;
    entry(data,'已读取模拟内存',`${addressOf(start)} · ${count} B`);
    return '';
  }

  function memoryTable(dump){
    const rows=[];
    for(let index=0;index<dump.bytes.length;index+=16){
      const bytes=Array.from(dump.bytes.slice(index,index+16));
      const ascii=bytes.map(byte=>byte>=32&&byte<127?String.fromCharCode(byte):'.').join('');
      rows.push({address:addressOf(dump.start+index),hex:bytes.map(byte=>hex(byte,2)).join(' '),ascii});
    }
    return rows;
  }

  function memoryPanel(data,ctx){
    const {esc,options,connected}=ctx;
    const results=data.dump?`<table class="dbg-table"><thead><tr><th>地址</th><th>十六进制</th><th>ASCII</th></tr></thead>
      <tbody>${memoryTable(data.dump).map(row=>`<tr><td><code>${row.address}</code></td><td><code>${row.hex}</code></td><td><code data-no-i18n>${esc(row.ascii)}</code></td></tr>`).join('')}</tbody></table>`:
      '<p class="dbg-empty">选择内存区域或输入地址以查看读回数据。</p>';
    return `<section class="dbg-card"><div class="dbg-meta"><h2>内存查看</h2>${action(ctx,'export','导出 BIN',!data.dump)}</div>
      <div class="dbg-fields">
        <label class="field"><span>内存区域</span><select data-swd-field="region">${options(regions.map(({id,name})=>[id,name]),data.region)}</select></label>
        <label class="field"><span>起始地址</span><input type="text" spellcheck="false" autocomplete="off" class="mono" maxlength="10" data-swd-field="address" value="${esc(data.address)}"></label>
        <label class="field"><span>字节数</span><input type="number" inputmode="numeric" min="1" max="256" data-swd-field="length" value="${esc(data.length)}"></label>
      </div>
      <div class="dbg-actions">${action(ctx,'read-memory','读取内存',!connected,true)}</div>
      ${data.error?`<p class="notice warn" role="alert">${esc(data.error)}</p>`:''}
      <div class="dbg-swd-memory" data-debug-output>${results}</div></section>`;
  }

  function render(transport,data,ctx){
    const {esc,time}=ctx;
    const log=data.log.length?`<ol class="dbg-log">${data.log.slice().reverse().map(row=>
      `<li><time datetime="${new Date(row.at).toISOString()}">${esc(time(row.at))}</time> <span>${esc(row.label)}</span> <code>${esc(row.detail)}</code></li>`).join('')}</ol>`:
      '<p class="dbg-empty">连接调试探针后显示操作记录。</p>';
    return `<div class="dbg-swd-grid">${corePanel(data,ctx)}</div>
      ${memoryPanel(data,ctx)}
      <section class="dbg-card"><div class="dbg-meta"><h2>操作记录</h2>${action(ctx,'upgrade','打开固件升级')}</div>${log}</section>`;
  }

  function bind(root,transport,data,ctx){
    root.addEventListener('input',event=>{
      const field=event.target.dataset.swdField;
      if(field==='address'||field==='length')data[field]=event.target.value;
    });
    root.addEventListener('change',event=>{
      const {swdField:field}=event.target.dataset;
      if(field==='region'){
        const region=regions.find(item=>item.id===event.target.value);
        if(!region)return;
        data.region=region.id;
        data.address=addressOf(region.start);
        root.querySelector('[data-swd-field="address"]').value=data.address;
      }else if(!ctx.connected&&['probe','speed','attach'].includes(field)){
        data[field]=event.target.value;
      }
    });
    root.addEventListener('click',event=>{
      const button=event.target.closest('[data-swd-action]');
      if(!button||button.disabled)return;
      const key=button.dataset.swdAction;
      if(key==='upgrade'){ctx.go('upgrade');return;}
      if(key==='export'&&data.dump){
        ctx.saveFile('SWD-'+addressOf(data.dump.start)+'.bin',data.dump.bytes,'application/octet-stream');
        return;
      }
      if(!ctx.connected)return;
      if(key==='read-memory')data.error=readMemory(data);
      else if(key==='registers'){
        snapshot(data);
        entry(data,'已读取模拟寄存器');
      }else if(Object.hasOwn(operationLabels,key)){
        if(!coreRoom(ctx)||key==='halt'&&!data.running||['resume','step'].includes(key)&&data.running)return;
        data.running=key==='resume';
        if(key==='reset')data.steps=0;
        if(key==='step')data.steps++;
        snapshot(data);
        entry(data,operationLabels[key],key==='step'?'PC '+addressOf(data.registers.PC):'');
      }else return;
      ctx.rerender();
    });
  }

  window.PrototypeDebugPanes??={};
  window.PrototypeDebugPanes.swd={title:'SWD',transports:[['swd','SWD']],create,settings,render,bind,validate,onConnect,onDisconnect};
})();
