/* Offline interaction model. Never calls the controller, network, or filesystem writers. */
window.PrototypeHandoffCopy=(()=>{
  'use strict';
  const maxBytes=768*1024, ids=new Set(['demo-a','baseline','variant','prototype-draft']), outputs=new Set();
  const idPattern=/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,47}$/;
  const pathPattern=/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,105}\.fshandoff$/i;
  const encoder=new TextEncoder();
  const validObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
  const keys=(v,names)=>validObject(v)&&Object.keys(v).length===names.length&&names.every(k=>Object.hasOwn(v,k));
  function canonical(v){
    if(Array.isArray(v))return '['+v.map(canonical).join(',')+']';
    if(validObject(v))return '{'+Object.keys(v).sort().map(k=>JSON.stringify(k)+':'+canonical(v[k])).join(',')+'}';
    return JSON.stringify(v);
  }
  async function hash(data){
    if(!crypto.subtle)throw Error('当前浏览器未提供本地完整性检查；请用现代浏览器直接打开原型。');
    const value=await crypto.subtle.digest('SHA-256',typeof data==='string'?encoder.encode(data):data);
    return Array.from(new Uint8Array(value),b=>b.toString(16).padStart(2,'0')).join('');
  }
  async function pack(project,cases){
    const scope={projectSha256:await hash(canonical(project)),graphSha256:await hash(canonical(project.workflow))};
    const scenarios={...scope,projectId:project.projectId,cases};
    return {format:'firesystem.project-handoff',version:1,project,scenarios,
      integrity:{...scope,scenariosSha256:await hash(canonical(scenarios))}};
  }
  async function check(file){
    if(!/\.fshandoff$/i.test(file.name)||!file.size||file.size>maxBytes)
      throw Error('请选择不超过 768 KiB 的本机 .fshandoff 源交接包。');
    const bytes=await file.arrayBuffer();
    let data;
    try{data=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}
    catch{throw Error('交接包损坏或不是完整 JSON。');}
    if(!keys(data,['format','version','project','scenarios','integrity'])||
       data.format!=='firesystem.project-handoff'||data.version!==1)
      throw Error('不支持的工程交接包版本或类型。');
    const {project,scenarios,integrity}=data;
    if(!validObject(project)||project.format!=='firesystem.offline-project'||project.version!==1||
       typeof project.projectId!=='string'||!idPattern.test(project.projectId)||typeof project.name!=='string'||
       !project.name.trim()||!validObject(project.workflow)||
       !keys(scenarios,['projectId','projectSha256','graphSha256','cases'])||!Array.isArray(scenarios.cases)||
       scenarios.projectId!==project.projectId||!keys(integrity,['projectSha256','graphSha256','scenariosSha256']))
      throw Error('工程或工况定义无法核对，或包内包含历史记录。');
    const expected=await pack(project,scenarios.cases);
    if(canonical(expected.scenarios)!==canonical(scenarios)||canonical(expected.integrity)!==canonical(integrity))
      throw Error('交接包摘要不匹配，文件可能已被改写。');
    return {data,file,digest:await hash(bytes)};
  }
  const render=()=>card('另存为新工程',`
    <div class="hcopy-body" id="handoff-copy">
      <p class="hcopy-explainer">离线界面演示。复制配置、流程和工况定义，不复制历史成绩。本页不写磁盘、不切换工程，也不连接设备。</p>
      <div class="hcopy-actions">
        <button class="btn primary" type="button" data-hc="choose">选择并检查源交接包</button>
        <button class="btn" type="button" data-hc="sample">使用内置模拟交接包</button>
        <input type="file" accept=".fshandoff,application/json" data-hc="source-file" hidden>
      </div>
      <div class="hcopy-source" data-hc="source" hidden><b data-hc="source-id"></b>
        <p class="hcopy-note" data-hc="source-name"></p><p class="hcopy-note" data-hc="source-digest"></p></div>
      <div class="hcopy-rows" data-hc="editor" hidden>
        <div class="hcopy-idgrid">
          <label>新工程标识<input type="text" maxlength="48" spellcheck="false" aria-describedby="handoff-id-help" data-hc="new-id"></label>
          <label>新工程名称<input type="text" maxlength="64" data-hc="new-name"></label>
        </div>
        <p class="hcopy-note" id="handoff-id-help" data-hc="rule">标识 1–48 字符，以英文字母或数字开头，可用点、下划线和短横线。不能与源标识相同。</p>
        <p class="hcopy-note">本页只检查演示标识，不扫描真实工作区。使用正式项目以前，请重新核对继承的网口及通道配置。</p>
        <div class="hcopy-actions"><button type="button" class="btn" data-hc="choose-target">选择新文件路径（模拟）</button></div>
        <div class="hcopy-target" data-hc="target" hidden></div>
        <div class="hcopy-actions"><button type="button" class="btn primary" data-hc="confirm">确认另存</button>
          <button type="button" class="btn" data-hc="cancel">取消另存</button></div>
      </div>
      <p class="hcopy-status" role="status" aria-live="polite" data-hc="status">先检查源交接包。确认另存前不会产生模拟副本。</p>
      <div class="hcopy-result" data-hc="result" hidden></div>
      <details class="hcopy-disclosure"><summary>演示异常（不影响真实文件）</summary>
        <label>确认时模拟<select data-hc="fault"><option value="">正常</option><option value="taken">目标路径刚被占用</option>
          <option value="changed">源交接包刚发生变化</option><option value="io">模拟保存失败</option></select></label>
      </details>
      <dialog class="hcopy-modal" data-hc="target-dialog" aria-label="选定新的模拟交接包路径">
        <form method="dialog">
          <h2>选定新的交接包路径</h2>
          <p class="hcopy-note">浏览器不访问实际保存目录。此名称只对应原型中的虚拟路径。</p>
          <label>目标文件名<input type="text" data-hc="target-name" maxlength="120" placeholder="example-copy.fshandoff" required></label>
          <div class="hcopy-actions"><button type="button" class="btn" data-hc="cancel-target">取消</button>
            <button type="submit" class="btn primary">使用此路径</button></div>
        </form>
      </dialog>
    </div>`,'','hcopy');

  async function sample(){
    const project={format:'firesystem.offline-project',version:1,projectId:'sample-damper',name:'模拟风门验收',
      ethernet:{mode:'dhcp'},can:{bitrate:250000,allow:[]},rs485:{baud:9600,dataBits:8,parity:'none',stopBits:1},
      workflow:{format:'firesystem.scan-graph',version:1,scanMs:100,
        inputs:[{id:'closed',physical:'DI1',kind:'digital',ttlMs:500}],outputs:[],flags:[],
        nodes:[{id:'ok',op:'eq',input:'closed',value:1}],actions:[{id:'landed',op:'log',when:'ok',code:'USER.CLAMP'}]}};
    const cases=[{id:'case-1',name:'到位后记录',endMs:500,samples:[{timeMs:300,input:'closed',physical:'DI1',value:1}],
      expectations:[{kind:'occurs',subject:'landed',code:'USER.CLAMP',fromMs:300,toMs:300}]}];
    return new File([canonical(await pack(project,cases))],'sample-damper.fshandoff',{type:'application/json'});
  }
  function bind(root){
    const host=root.querySelector('#handoff-copy');
    if(!host)return;
    const $=id=>host.querySelector('[data-hc="'+id+'"]');
    let ticket=0, source=null, target='',busy=false;
    const name=()=>$('new-name').value.trim(), newId=()=>$('new-id').value;
    const pathTo=file=>'模拟工作区 / '+file;
    const idValid=()=>!!source&&idPattern.test(newId())&&newId()!==source.data.project.projectId;
    function say(s,kind='info'){
      $('status').textContent=s;$('status').dataset.kind=kind;
    }
    function sync(){
      $('source').hidden=!source;$('editor').hidden=!source;
      $('target').hidden=!target;
      $('target').textContent=target?'写入模拟新文件：'+pathTo(target)+'\n新工程：'+name()+' · '+newId():'';
      for(const k of ['choose','sample','new-name','new-id','choose-target','cancel','fault'])$(k).disabled=busy;
      $('confirm').disabled=busy||!target||!idValid()||!name();
      $('new-id').setAttribute('aria-invalid',String(!!newId()&&!idValid()));
    }
    function clear(){
      ++ticket;source=null;target='';$('source-file').value='';$('new-id').value='';$('new-name').value='';
      $('result').hidden=true;$('result').textContent='';sync();
    }
    const alertView=()=>{
      if(host.isConnected)$('status').scrollIntoView({block:'nearest'});
    };
    async function inspect(f){
      clear();const v=ticket;busy=true;sync();say('正在读取并检查源交接包…');
      try{
        const result=await check(await f);
        if(v!==ticket||!host.isConnected)return;
        source=result;
        const p=source.data.project;
        $('source-id').textContent='来源：'+p.name+' · '+p.projectId+' · '+source.data.scenarios.cases.length+' 个工况';
        $('source-name').textContent=source.file.name+' · 浏览器不显示真实绝对路径';
        $('source-digest').textContent='源文件 SHA-256：'+source.digest;
        say('已检查文件摘要和工况归属，尚未创建新工程。真实工程规则由上位机正式校验。');
      }catch(error){if(v===ticket)say(error.message,'error');}
      finally{if(v===ticket){busy=false;sync();alertView();}}
    }
    $('choose').onclick=()=>{clear();say('尚未选择源交接包。');$('source-file').click();};
    $('sample').onclick=()=>void inspect(sample());
    $('source-file').onchange=()=>{const f=$('source-file').files[0];if(f)void inspect(f);};
    $('source-file').addEventListener('cancel',()=>{clear();say('已取消。没有写入新文件，当前工程及草稿未改动。');alertView();});
    $('choose-target').onclick=()=>{
      target='';sync();$('target-dialog').returnValue='';
      $('target-name').value=idValid()?newId()+'.fshandoff':'';
      $('target-dialog').showModal();$('target-name').focus();
    };
    $('cancel-target').onclick=()=>$('target-dialog').close();
    $('target-dialog').addEventListener('close',()=>{
      if($('target-dialog').returnValue!=='accepted'){
        say('未选定目标路径，未写入任何文件。');sync();alertView();
      }
    });
    $('target-dialog').querySelector('form').onsubmit=e=>{
      e.preventDefault();
      const f=$('target-name').value.trim();
      if(!pathPattern.test(f)){
        $('target-name').setCustomValidity('请输入文件名，以 .fshandoff 结尾；不要填真实目录。');
        $('target-name').reportValidity();return;
      }
      $('target-dialog').close('accepted');
      if(outputs.has(f.toLowerCase())||f.toLowerCase()===source.file.name.toLowerCase()){
        target='';say('目标已存在，不能覆盖，请换一个新文件名。','error');
      }else{target=f;say('已选定模拟新路径。确认另存前不会写入。');}
      sync();alertView();
    };
    $('target-name').oninput=()=>$('target-name').setCustomValidity('');
    for(const k of ['new-id','new-name'])$(k).oninput=()=>{
      sync();
      $('rule').textContent=!!source&&newId()===source.data.project.projectId?
        '新工程标识不能与源工程相同。':'标识 1–48 字符，以英文字母或数字开头，可用点、下划线和短横线。不能与源标识相同。';
    };
    $('cancel').onclick=()=>{
      clear();say('已取消。没有写入新文件，当前工程及草稿未改动。');alertView();
    };
    $('confirm').onclick=async()=>{
      if(busy||!source||!target||!idValid()||!name())return;
      const v=ticket, snapshot=source, dst=target, id=newId(), title=name(), fault=$('fault').value;
      busy=true;sync();say('正在重新检查来源并模拟保存新文件…');alertView();
      await new Promise(resolve=>setTimeout(resolve,150));
      try{
        let observed='';
        try{observed=await hash(await snapshot.file.arrayBuffer());}catch{/* Lost or changed file; require a new selection. */}
        if(fault==='changed'||observed!==snapshot.digest){
          source=null;target='';
          throw Error('检查后源交接包已变更，请重新检查；未创建新文件。');
        }
        if(ids.has(id)||Object.hasOwn(projects,id))throw Error('新标识与演示工作区已知工程或草稿冲突。');
        if(fault==='taken'||outputs.has(dst.toLowerCase())){
          target='';throw Error('目标已存在，不能覆盖，请换一个新文件名。');
        }
        if(fault==='io')throw Error('模拟保存失败；未创建新文件，当前工程未切换。');
        const cloned=await pack({...snapshot.data.project,projectId:id,name:title},snapshot.data.scenarios.cases);
        if(v!==ticket||!host.isConnected)return;
        ids.add(id);outputs.add(dst.toLowerCase());
        source=null;target='';$('result').hidden=false;
        $('result').textContent=cloned.project.name+' · '+cloned.project.projectId+' · '+cloned.scenarios.cases.length+' 个工况 · '+pathTo(dst);
        say('模拟另存完成。未写入磁盘，当前工程未切换。正式副本请在上位机另存及检查导入。','done');
      }catch(error){if(v===ticket)say(error.message,'error');}
      finally{if(v===ticket){busy=false;sync();alertView();}}
    };
    sync();
  }
  pageViews['project-handoff']=render;
  return {bind};
})();
