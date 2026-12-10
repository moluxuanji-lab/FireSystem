/* Zephyr MCUmgr command and response views for the local HTML simulation. */
(() => {
  'use strict';
  const transports=[['smp-udp','UDP'],['smp-uart','UART'],['smp-cdc','USB CDC ACM']];
  const rates=[9600,19200,38400,57600,115200,230400,460800,921600].map(rate=>[String(rate),String(rate)]);
  const framing=[['console','控制台帧（Base64）'],['raw','原始二进制']];
  const groups=[['transport','transport'],['application','application']];
  const commands={
    echo:{label:'Echo 回显',group:0,id:0,op:2,ms:42},
    info:{label:'OS／应用信息',group:0,id:7,op:0,ms:76},
    boot:{label:'引导加载程序',group:0,id:8,op:0,ms:65},
    images:{label:'固件槽位',group:1,id:0,op:0,ms:115},
    statList:{label:'统计组列表',group:2,id:1,op:0,ms:54},
    stats:{label:'读取统计组',group:2,id:0,op:0,ms:68}
  };
  const settingKeys=new Set(['host','port','endpoint','baud','framing','timeout']);
  const defaultPort=45100;
  const traceLimit=48;
  const echoLimit=256;

  function create(transport,ctx){
    const address=ctx.device?.ip;
    return {host:address&&address!=='—'?address:'',port:String(defaultPort),
      endpoint:transport==='smp-cdc'?'COM4':'COM3',baud:'115200',framing:'console',timeout:'1500',
      command:'echo',echo:'FireSystem',statGroup:groups[0][0],sequence:0,requests:0,replies:0,trace:[],inspection:null};
  }
  const whole=(value,min,max)=>typeof value==='string'&&/^\d+$/.test(value.trim())&&+value>=min&&+value<=max;
  function hostValid(value){
    const host=value.trim();
    if(!host||host.length>253||/[\s/\\%?#@]/.test(host))return false;
    if(host.startsWith('[')&&!/^\[[^\]]+\]$/.test(host))return false;
    if(/^[\d.]+$/.test(host))return host.split('.').length===4&&host.split('.').every(part=>whole(part,0,255));
    try{
      const address=host.includes(':')&&!host.startsWith('[')?'['+host+']':host;
      const parsed=new URL('http://'+address);
      return Boolean(parsed.hostname)&&!parsed.port;
    }catch{return false;}
  }
  function validate(transport,data){
    if(!whole(data.timeout,100,30000))return '超时范围为 100–30000 ms。';
    if(transport==='smp-udp'){
      if(!hostValid(data.host))return '请输入有效的主机名或 IP 地址。';
      if(!whole(data.port,1,65535))return '端口范围为 1–65535。';
    }else if(!/^(?:COM[1-9]\d*|\/dev\/[\w./-]+)$/i.test(data.endpoint.trim()))return '请输入有效的串口名称。';
    return '';
  }

  function settings(transport,data,ctx){
    const {esc,options}=ctx;
    const disabled=ctx.connected||!ctx.editable?' disabled':'';
    const input=(key,label,attr='')=>`<label class="field"><span>${label}</span><input data-smp-setting="${key}"
      value="${esc(data[key])}" ${attr}${disabled}></label>`;
    const select=(key,label,choices)=>`<label class="field"><span>${label}</span>
      <select data-smp-setting="${key}"${disabled}>${options(choices,data[key])}</select></label>`;
    const timeout=input('timeout','超时（ms）','type="number" min="100" max="30000" step="1"');
    if(transport==='smp-udp'){
      return input('host','主机名或 IP','spellcheck="false" autocomplete="off" maxlength="253"')+
        input('port','UDP 端口','type="number" min="1" max="65535" step="1"')+timeout;
    }
    return input('endpoint','串口名称','spellcheck="false" autocomplete="off" maxlength="64"')+
      (transport==='smp-uart'?select('baud','波特率',rates):'')+select('framing','SMP 封装',framing)+timeout;
  }
  function imagePayload(ctx){
    const active=fleet().jobs.find(job=>job.device===ctx.device.id&&firmwareJobActive(job));
    const {running,backup}=firmwareDeviceImages(ctx.device,active);
    const pending=['reboot','reconnect'].includes(active?.stage);
    const images=[running,backup].flatMap((image,slot)=>image?.version?[{
      image:0,slot,version:image.version,bootable:true,active:slot===0,confirmed:image.confirmed??!image.jobId,
      pending:slot===1&&pending,...(image.imageHash?{hash:image.imageHash}:{})
    }]:[]);
    return {images,splitStatus:0};
  }
  function payloads(command,data,ctx){
    switch(command){
      case 'echo':return [{d:data.echo},{r:data.echo}];
      case 'info':return [{format:'snmpi'},{output:`Zephyr ${ctx.device.id} arm cortex-m4 kzb_f407`}];
      case 'boot':return [{},{bootloader:'MCUboot'}];
      case 'images':return [{},imagePayload(ctx)];
      case 'statList':return [{},{stat_list:groups.map(([key])=>key)}];
      case 'stats':{
        const fields=data.statGroup==='transport'?{rx_requests:data.requests,tx_replies:data.replies,rx_errors:0}:
          {config_generation:ctx.device.configGeneration??0,maintenance_active:ctx.maintenanceBusy?1:0};
        return [{name:data.statGroup},{name:data.statGroup,fields}];
      }
    }
  }
  function run(transport,data,ctx){
    if(!ctx.connected||!ctx.editable||!ctx.device)return false;
    const command=commands[data.command];
    if(!command)return false;
    if(data.command==='echo'&&new TextEncoder().encode(data.echo).length>echoLimit){
      ctx.notify('Echo 内容最多 256 字节。');
      return false;
    }
    const elapsed=command.ms+(transport==='smp-uart'?28:transport==='smp-cdc'?12:0);
    const timeout=elapsed>+data.timeout;
    data.requests++;
    if(!timeout)data.replies++;
    const [request,reply]=payloads(data.command,data,ctx);
    const header={version:2,op:command.op,group:command.group,id:command.id,sequence:data.sequence};
    data.sequence=(data.sequence+1)%256;
    const response=timeout?null:{header:{...header,op:header.op+1},payload:reply};
    const record={key:data.requests,when:Date.now(),transport,command:data.command,elapsed:timeout?+data.timeout:elapsed,
      request:{header,payload:request},response};
    data.trace.unshift(record);
    if(data.trace.length>traceLimit)data.trace.pop();
    data.inspection=record.key;
    return true;
  }

  function operationView(data,ctx){
    const {esc,icon,options}=ctx;
    const active=commands[data.command];
    const parameter=data.command==='echo'?
      `<label class="field"><span>回显内容</span><input data-smp-argument="echo" value="${esc(data.echo)}" maxlength="${echoLimit}"></label>`:
      data.command==='stats'?`<label class="field"><span>统计组</span><select data-smp-argument="statGroup">${options(groups,data.statGroup)}</select></label>`:'';
    const blocked=!ctx.connected||!ctx.editable;
    return `<section class="card dbg-card">
      <div class="dbg-head"><h2>MCUmgr 命令</h2></div>
      <div class="dbg-smp-commands" role="group" aria-label="MCUmgr 命令">
        ${Object.entries(commands).map(([key,{label,group,id}])=>
          `<button type="button" class="btn" data-smp-action="select" data-smp-key="${key}" aria-pressed="${data.command===key}">
            <span>${label}</span><code>${group} / ${id}</code></button>`).join('')}
      </div>
      <div class="dbg-smp-arguments">
        <div class="dbg-fields">${parameter}</div>
        <div class="dbg-actions">
          ${data.command==='images'?`<button type="button" class="btn" data-smp-action="upgrade">${icon('up',16)}固件升级</button>`:''}
          <button type="button" class="btn primary" data-smp-action="run"${blocked?' disabled':''}>
            ${icon('play',16)}${active.op===2?'发送回显':'读取'}
          </button>
        </div>
      </div>
    </section>`;
  }
  function imageView(record,ctx){
    const images=record.response?.payload.images;
    if(!images?.length)return '';
    const {esc}=ctx;
    return `<div class="dbg-log"><table class="dbg-table">
      <thead><tr><th scope="col">槽位</th><th scope="col">版本</th><th scope="col">镜像状态</th></tr></thead>
      <tbody>${images.map(row=>{
        const status=[row.active?'运行中':'',row.confirmed?'已确认':'',row.pending?'待启动':''].filter(Boolean);
        return `<tr><td><code>${row.slot}</code></td><td><code>${esc(row.version)}</code></td>
          <td>${status.length?status.map(item=>`<span class="dbg-pill">${item}</span>`).join(''):'—'}</td></tr>`;
      }).join('')}</tbody>
    </table></div>`;
  }
  function inspect(record,ctx){
    const {esc}=ctx;
    return `${record.command==='images'?imageView(record,ctx):''}
      <div class="dbg-smp-packets">
        <div><h3>请求</h3><pre translate="no"><code>${esc(JSON.stringify(record.request,null,2))}</code></pre></div>
        <div><h3>响应</h3>${record.response?
          `<pre translate="no"><code>${esc(JSON.stringify(record.response,null,2))}</code></pre>`:'<div class="dbg-empty">未收到响应</div>'}</div>
      </div>`;
  }
  function historyView(data,ctx){
    const record=data.trace.find(entry=>entry.key===data.inspection);
    const disabled=data.trace.length?'':' disabled';
    return `<section class="card dbg-card">
      <div class="dbg-head">
        <h2>SMP 记录</h2>
        <div class="dbg-actions">
          <button type="button" class="btn" data-smp-action="export"${disabled}>导出记录</button>
          <button type="button" class="btn" data-smp-action="clear"${disabled}>清空记录</button>
        </div>
      </div>
      <div class="dbg-log" data-debug-output>${data.trace.length?`<table class="dbg-table">
        <thead><tr><th scope="col">时间</th><th scope="col">序号</th><th scope="col">命令</th><th scope="col">耗时</th><th scope="col">结果</th></tr></thead>
        <tbody>${data.trace.map(entry=>`<tr><td><time datetime="${new Date(entry.when).toISOString()}">${ctx.esc(ctx.time(entry.when))}</time></td>
          <td><code>${entry.request.header.sequence}</code></td>
          <td><button type="button" class="text-btn" data-smp-action="inspect" data-smp-key="${entry.key}"
            aria-pressed="${entry.key===data.inspection}">${commands[entry.command].label}</button></td>
          <td><code>${entry.elapsed} ms</code></td><td>${entry.response?'已响应':'超时'}</td></tr>`).join('')}</tbody></table>`:'<div class="dbg-empty">暂无 SMP 记录</div>'}</div>
      ${record?inspect(record,ctx):''}
    </section>`;
  }
  function render(transport,data,ctx){
    return `<div class="dbg-smp">${operationView(data,ctx)}${historyView(data,ctx)}</div>`;
  }
  function bind(root,transport,data,ctx){
    const change=event=>{
      const field=event.target;
      if(settingKeys.has(field.dataset.smpSetting)&&!ctx.connected&&ctx.editable)data[field.dataset.smpSetting]=field.value;
      if(field.dataset.smpArgument==='echo')data.echo=field.value;
      if(field.dataset.smpArgument==='statGroup'&&groups.some(([key])=>key===field.value))data.statGroup=field.value;
    };
    const onKey=event=>{
      if(event.key==='Enter'&&event.target.dataset.smpArgument==='echo'){
        event.preventDefault();
        root.querySelector('[data-smp-action="run"]')?.click();
      }
    };
    const onClick=event=>{
      const trigger=event.target.closest('[data-smp-action]');
      if(!trigger)return;
      const {smpAction:action,smpKey:key}=trigger.dataset;
      if(action==='upgrade'){ctx.go('upgrade');return;}
      if(action==='export'){
        if(data.trace.length)ctx.saveFile('smp-trace.json',JSON.stringify({simulated:true,device:ctx.device?.id,records:data.trace},null,2),'application/json');
        return;
      }
      switch(action){
        case 'run':if(!run(transport,data,ctx))return;break;
        case 'select':if(!Object.hasOwn(commands,key))return;data.command=key;break;
        case 'inspect':if(!data.trace.some(entry=>entry.key===Number(key)))return;data.inspection=Number(key);break;
        case 'clear':data.trace=[];data.inspection=null;break;
        default:return;
      }
      ctx.rerender();
      const selector=`[data-smp-action="${action}"]${key?'[data-smp-key="'+key+'"]':''}`;
      document.querySelector(selector)?.focus({preventScroll:true});
    };
    root.addEventListener('input',change);
    root.addEventListener('change',change);
    root.addEventListener('keydown',onKey);
    root.addEventListener('click',onClick);
  }

  window.PrototypeDebugPanes??={};
  window.PrototypeDebugPanes.smp={title:'SMP',transports,create,settings,render,bind,validate};
})();
