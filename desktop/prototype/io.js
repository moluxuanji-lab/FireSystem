/* Project-level wiring and gesture settings for the simulated KZB-F407. */
(() => {
  'use strict';
  const hardware=[
    ['IN1','CN4.4','PF6','input','气瓶 A 动作反馈'],
    ['IN2','CN4.6','PE3','input','气瓶 A 欠压反馈'],
    ['IN3','CN5.4','PF7','input','气瓶 B 动作反馈'],
    ['IN4','CN5.6','PE4','input','气瓶 B 欠压反馈'],
    ['OUT1','CN4.1','PE5','output','通道 A 输出'],
    ['OUT2','CN5.1','PE6','output','通道 B 输出'],
    ['P1','P1.2','PF10','input','板载按钮']
  ].map(([id,terminal,pin,direction,title])=>Object.freeze({id,terminal,pin,direction,title}));
  const modeLabels={contact:'接点输入',status:'状态输入',button:'按钮输入',output:'继电器输出'};
  const contactWiring={no:'常开接点',nc:'常闭接点','active-low':'低电平有效'};
  const wiringLabels={...contactWiring,'relay-drive':'继电器驱动 · 高有效'};
  const gestureNames={single:'单击',double:'双击',long:'长按',multi:'多击'};
  const timing={
    debounceMs:{label:'消抖时间（ms）',min:5,max:100,initial:25},
    clickWindowMs:{label:'连击间隔（ms）',min:100,max:1000,initial:300},
    longPressMs:{label:'长按时长（ms）',min:300,max:10000,initial:800},
    multiCount:{label:'多击次数',min:3,max:8,initial:3}
  };
  const defaultLanguages={'zh-CN':'简体中文',en:'English',ru:'Русский',de:'Deutsch',fr:'Français',es:'Español'};
  const languages=()=>window.PrototypeLocale?.languages??defaultLanguages;
  const localize=(text,lang)=>window.PrototypeLocale?.translate(text,lang)??text;
  const escape=value=>String(value??'').replace(/[&<>"']/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const record=value=>Boolean(value)&&typeof value==='object'&&!Array.isArray(value);
  const text=(value,max)=>typeof value==='string'&&value===value.trim()&&value.length<=max;
  const clean=(value,max)=>typeof value==='string'?value.trim().slice(0,max):'';
  const eventId=value=>value===''||typeof value==='string'&&/^[a-zA-Z][a-zA-Z0-9_.-]{0,47}$/.test(value);
  const inRange=(number,{min,max})=>Number.isInteger(number)&&number>=min&&number<=max;
  const modeSet=port=>port.direction==='output'?['output']:port.id==='P1'?['button']:['contact','status','button'];
  const wiringSet=port=>port.direction==='output'?['relay-drive']:Object.keys(contactWiring);
  function channel(port,input={}){
    if(!record(input))input={};
    const modes=modeSet(port),wires=wiringSet(port);
    const source=input.gestures??{};
    const gestures={};
    for(const [key,rule] of Object.entries(timing))gestures[key]=inRange(source[key],rule)?source[key]:rule.initial;
    for(const kind of Object.keys(gestureNames))gestures[kind]=eventId(source[kind])?source[kind]:'';
    const labels={};
    for(const lang of Object.keys(languages())){
      const translated=clean(input.labels?.[lang],40);
      if(translated)labels[lang]=translated;
    }
    return {...port,enabled:typeof input.enabled==='boolean'?input.enabled:true,name:clean(input.name,40),labels,
      mode:modes.includes(input.mode)?input.mode:modes[0],
      wiring:wires.includes(input.wiring)?input.wiring:port.id==='P1'?'no':wires.at(-1),
      wiringNote:clean(input.wiringNote,180),gestures};
  }
  function normalize(io){
    return {
      inputs:hardware.slice(0,4).map((port,index)=>channel(port,io?.inputs?.[index])),
      outputs:hardware.slice(4,6).map((port,index)=>channel(port,io?.outputs?.[index])),
      button:channel(hardware[6],io?.button)
    };
  }
  function channels(io){
    const {inputs,outputs,button}=normalize(io);
    return [...inputs,...outputs,button];
  }
  function valid(io){
    if(!record(io)||!Array.isArray(io.inputs)||io.inputs.length!==4||!Array.isArray(io.outputs)||io.outputs.length!==2)return false;
    return [...io.inputs,...io.outputs,io.button].every((item,index)=>{
      const port=hardware[index];
      return record(item)&&item.id===port.id&&item.terminal===port.terminal&&item.pin===port.pin&&item.direction===port.direction&&
        typeof item.enabled==='boolean'&&text(item.name,40)&&text(item.wiringNote,180)&&
        modeSet(port).includes(item.mode)&&wiringSet(port).includes(item.wiring)&&record(item.labels)&&
        Object.entries(item.labels).every(([lang,value])=>Object.hasOwn(languages(),lang)&&text(value,40)&&value.length>0)&&
        record(item.gestures)&&Object.entries(timing).every(([key,rule])=>inRange(item.gestures[key],rule))&&
        Object.keys(gestureNames).every(key=>eventId(item.gestures[key]));
    });
  }
  function isDefault(io){
    return JSON.stringify(normalize(io))===JSON.stringify(normalize());
  }
  function label(item,lang){
    return item.labels?.[lang]||item.name||localize(item.title,lang);
  }
  function wiringLabel(item){
    return wiringLabels[item.wiring];
  }
  function gestureLabel(kind,config,lang){
    const name=localize(gestureNames[kind],lang);
    return kind==='multi'?name+' × '+config.multiCount:name;
  }
  function events(io,lang){
    const result=new Map();
    for(const port of channels(io)){
      if(!port.enabled||port.mode!=='button')continue;
      for(const kind of Object.keys(gestureNames)){
        const id=port.gestures[kind];
        if(id&&!result.has(id))result.set(id,label(port,lang)+' · '+gestureLabel(kind,port.gestures,lang));
      }
    }
    return [...result].map(([id,label])=>({id,label}));
  }

  // Each sequence produces at most one gesture. Short gestures settle after the
  // click window so they cannot also fire as prefixes of a longer sequence.
  function identifyGesture(port,presses,observedAt){
    if(!port?.enabled||port.mode!=='button'||!Array.isArray(presses)||!Number.isFinite(observedAt))return null;
    const config=port.gestures;
    const result=kind=>({kind,id:config[kind]||''});
    const clicks=count=>count===1?result('single'):count===2?result('double'):count===config.multiCount?result('multi'):null;
    let count=0,lastRelease=-Infinity,previousEnd=-Infinity;
    for(const press of presses){
      if(!record(press))return null;
      const {down,up}=press;
      if(!Number.isFinite(down)||down<previousEnd||(up!==null&&(!Number.isFinite(up)||up<down)))return null;
      if(down>observedAt)break;
      if(count&&down-lastRelease>=config.clickWindowMs)return clicks(count);
      const heldUntil=up===null?observedAt:Math.min(up,observedAt);
      if(heldUntil-down>=config.longPressMs)return result('long');
      if(up===null||up>observedAt)return null;
      previousEnd=up;
      if(up-down<config.debounceMs)continue;
      count++;
      lastRelease=up;
    }
    return count&&observedAt-lastRelease>=config.clickWindowMs?clicks(count):null;
  }

  function options(table,selected){
    return Object.entries(table).map(([value,name])=>
      `<option value="${value}"${value===selected?' selected':''}>${escape(name)}</option>`).join('');
  }
  function field(key,title,markup){
    return `<label class="field"><span>${escape(title)}</span>${markup.replace('{field}',`data-io-field="${key}"`)}</label>`;
  }
  function textField(key,title,value,max,attributes=''){
    return field(key,title,`<input type="text" {field} maxlength="${max}" value="${escape(value)}" ${attributes}>`);
  }
  function renderChannel(port,hidden){
    const modes=Object.fromEntries(modeSet(port).map(value=>[value,modeLabels[value]]));
    const wire=port.direction==='output'?`<p class="muted">${escape(wiringLabel(port))}</p>`:
      field('wiring','接线方式',`<select {field}>${options(contactWiring,port.wiring)}</select>`);
    const mode=Object.keys(modes).length===1?'':
      field('mode','输入类型',`<select {field}>${options(modes,port.mode)}</select>`);
    const timingInputs=Object.entries(timing).map(([key,rule])=>
      field(key,rule.label,`<input type="number" inputmode="numeric" {field} value="${port.gestures[key]}"><small class="muted">${rule.min}–${rule.max}</small>`)).join('');
    const mappings=Object.entries(gestureNames).map(([kind,title])=>
      textField(kind,title,port.gestures[kind],48,'list="project-workflow-events" spellcheck="false" autocomplete="off" placeholder="未绑定事件"')).join('');
    const translated=Object.entries(languages()).map(([lang,title])=>
      textField('label-'+lang,title,port.labels[lang],40)).join('');
    return `<section class="project-can-panel project-io-channel" data-io-panel="${port.id}"${hidden?' hidden':''}>
      <div class="io-channel-head"><h3><code>${port.id}</code></h3><code class="muted">${port.terminal} / ${port.pin}</code></div>
      <label class="check-label"><input type="checkbox" data-io-field="enabled"${port.enabled?' checked':''}>启用接口</label>
      <div class="project-io-fields">${textField('name','用途名称',port.name,40,`placeholder="${escape(port.title)}"`)}${mode}${wire}
        ${textField('wiringNote','接线备注',port.wiringNote,180)}</div>
      <details class="st-frame-more"><summary>多语言名称</summary><p class="muted">未填写时使用用途名称。</p>
        <div class="project-io-fields">${translated}</div></details>
      <div class="project-io-gestures" data-io-gestures${port.mode==='button'?'':' hidden'}>
        <h3>手势与流程事件</h3>
        <p class="muted">从列表选择流程事件，或输入新的事件标识。</p>
        <div class="project-io-fields">${mappings}</div>
        <details class="st-frame-more"><summary>手势时序</summary><div class="project-io-fields">${timingInputs}</div></details>
      </div></section>`;
  }
  function renderEditor(io,{lang='zh-CN'}={}){
    const ports=channels(io);
    return `<div class="project-io-editor">
      <div class="project-io-ports" role="group" aria-label="选择输入或输出">${ports.map((port,index)=>
        `<button type="button" class="btn" data-io-pick="${port.id}" aria-pressed="${index===0}">
          <code>${port.id}</code><small data-no-i18n>${escape(label(port,lang))}</small></button>`).join('')}</div>
      ${ports.map((port,index)=>renderChannel(port,index!==0)).join('')}</div>`;
  }
  function bindEditor(root){
    root.addEventListener('click',event=>{
      const button=event.target.closest('[data-io-pick]');
      if(!button)return;
      const editor=button.closest('.project-io-editor');
      const id=button.dataset.ioPick;
      for(const tab of editor.querySelectorAll('[data-io-pick]'))tab.setAttribute('aria-pressed',String(tab===button));
      for(const panel of editor.querySelectorAll('[data-io-panel]'))panel.hidden=panel.dataset.ioPanel!==id;
      editor.querySelector('[data-io-panel]:not([hidden]) h3')?.scrollIntoView({block:'nearest'});
    });
    root.addEventListener('change',event=>{
      const select=event.target;
      if(select.dataset.ioField!=='mode')return;
      select.closest('[data-io-panel]').querySelector('[data-io-gestures]').hidden=select.value!=='button';
    });
  }
  function collectEditor(root,previous){
    const editor=root.querySelector('.project-io-editor');
    if(!editor)return normalize(previous);
    const edited=[];
    for(const port of channels(previous)){
      const panel=editor.querySelector('[data-io-panel="'+port.id+'"]');
      const field=key=>panel.querySelector('[data-io-field="'+key+'"]');
      const name=field('name').value.trim(),wiringNote=field('wiringNote').value.trim();
      const mode=field('mode')?.value??port.mode,wiring=field('wiring')?.value??port.wiring;
      const labels=Object.fromEntries(Object.keys(languages()).map(lang=>[lang,field('label-'+lang).value.trim()]).filter(([,value])=>value));
      const enabled=field('enabled').checked;
      const gestures={...port.gestures};
      if(mode==='button'){
        for(const key of Object.keys(timing))gestures[key]=Number(field(key).value);
        for(const kind of Object.keys(gestureNames))gestures[kind]=field(kind).value.trim();
      }
      edited.push({...port,enabled,name,wiringNote,mode,wiring,labels,gestures});
    }
    const io={inputs:edited.slice(0,4),outputs:edited.slice(4,6),button:edited[6]};
    if(!valid(io))throw Error('请检查数字输入与输出配置。');
    return io;
  }

  window.PrototypeIO={normalize,channels,valid,isDefault,label,wiringLabel,gestureLabel,events,identifyGesture,renderEditor,bindEditor,collectEditor};
})();
