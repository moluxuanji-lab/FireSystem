/* Offline design workspace. All documents are presentation models. */
(() => {
  "use strict";
  const sessions = new Map();
  const publishedProtocols = new Map();
  const types = ["CAN", "RS485", "UDP", "TRDP PD", "TRDP MD"];
  const names = {CAN:"经典 CAN", RS485:"RS485", UDP:"UDP", "TRDP PD":"TRDP PD", "TRDP MD":"TRDP MD"};
  const usages={detector:"探测器",bms:"BMS",general:"通用报文"};
  const directions={RX:"接收",TX:"发送","RX/TX":"收发"};
  const canTargets=["CAN1","CAN2"];
  const serialTargets=["RS485-A","RS485-B"];
  const ringTarget="CAN1 / CAN2";
  const baudRates=[9600,19200,38400,57600,115200];
  const parityModes=[["none","无校验"],["even","偶校验"],["odd","奇校验"]];
  const defaultSerial={baudRate:19200,dataBits:8,parity:"none",stopBits:1};
  const checksums={none:["无",0],sum8:["SUM-8",1],xor8:["XOR-8",1],crc16modbus:["CRC-16/MODBUS",2]};
  const maxPayload=type=>type==="CAN"?8:type==="RS485"?256:64;
  const frameUsage=e=>e.frame?.usage??(e.type==="CAN"&&e.id==="detectorRing"?"detector":e.type==="CAN"&&e.id==="bmsState"?"bms":"general");
  const frameOf=e=>({usage:frameUsage(e),idFormat:e.messageId>0x7ff?"extended":"standard",fixedBytes:"",checksum:"none",...e.frame});
  const messageLabels={detectorRing:"探测器数据",bmsState:"BMS 状态",smokeData:"烟雾数据",assistStatus:"支援状态"};
  const signalLabels={temperature:"温度",smoke:"烟雾浓度",state:"状态",nodeAddress:"设备地址"};
  const localize=(text,lang)=>window.PrototypeLocale?.translate(text,lang)??text;
  const languages=()=>window.PrototypeLocale?.languages??{};
  function displayLabel(item,builtIn,lang){
    if(lang&&Object.hasOwn(item?.labels??{},lang))return item.labels[lang];
    return item?.label||localize(builtIn,lang);
  }
  const displayMessage=(e,lang)=>displayLabel(e.frame,Object.hasOwn(messageLabels,e.id)?messageLabels[e.id]:e.id,lang);
  const displaySignal=(f,lang)=>displayLabel(f,Object.hasOwn(signalLabels,f.id)?signalLabels[f.id]:f.id,lang);
  const escape = value => String(value ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const idOK = value => typeof value === "string" && /^[a-zA-Z][a-zA-Z0-9_.-]{0,47}$/.test(value);
  const integer = (value, low, high) => Number.isInteger(value) && value >= low && value <= high;
  const within = (value, low, high) => Number.isFinite(value) && value >= low && value <= high;
  const ipv4 = value => typeof value === "string" && /^(?:\d{1,3}\.){3}\d{1,3}$/.test(value) && value.split(".").every(v => +v < 256);
  const unique = list => new Set(list).size === list.length;
  const txt = (value, max = 60) => typeof value === "string" && value.trim().length > 0 && value.length <= max;
  function checkLabels(labels){
    if(labels!==undefined&&(!labels||typeof labels!=="object"||Array.isArray(labels)||
      Object.entries(labels).some(([lang,label])=>!Object.hasOwn(languages(),lang)||!txt(label,40)))){
      throw Error("请检查多语言名称，每项最多 40 个字符。");
    }
  }
  const led = (word, mood="") => `<span class="st-pill ${mood}">${escape(word)}</span>`;
  const btn = (label, action, strong=false, disabled=false, data="") => `<button type="button" class="btn${strong?" primary":""}" data-st="${action}" ${disabled?"disabled":""} ${data}>${escape(label)}</button>`;
  const options = (list, current) => list.map(option => {
    const [value, label] = Array.isArray(option) ? option : [option, option];
    return `<option ${String(value)===String(current)?"selected":""} value="${escape(value)}">${escape(label)}</option>`;
  }).join("");
  function field(key, label, value, choice, hint="", attributes="", localized=false) {
    const ident = `data-f="${key}"`;
    const control = Array.isArray(choice) ? `<select ${ident} ${attributes}>${options(choice,value)}</select>` :
      `<input ${ident} type="${choice||"text"}" value="${escape(value)}" ${attributes}>`;
    return `<label class="st-field"><span${localized?" data-no-i18n":""}>${escape(label)}</span>${control}${hint?`<small>${escape(hint)}</small>`:""}</label>`;
  }
  const tile = (label,id,active,detail="",localized=false) => `<button type="button" data-st="pick" data-key="${escape(id)}" class="st-item ${active?"chosen":""}"><strong${localized?" data-no-i18n":""}>${escape(label)}</strong>${detail?`<small>${escape(detail)}</small>`:""}</button>`;
  function localizedNames(name,entry,lock){
    const items=Object.entries(languages());
    if(!items.length)return "";
    return `<details class="st-frame-more"><summary>多语言名称</summary><p class="muted">未填写时使用显示名称。</p>
      <div class="st-fields two">${items.map(([lang,label])=>field(name+"-"+lang,label,entry?.labels?.[lang]??"","text","",`maxlength="40" ${lock}`,true)).join("")}</div></details>`;
  }
  function formLabels(input,name){
    const entries=Object.keys(languages()).map(lang=>[lang,input(name+"-"+lang).trim()]);
    return Object.fromEntries(entries.filter(([,label])=>label));
  }
  const tabs = (active, list) => `<div class="st-tabs" role="group" aria-label="视图">${list.map(([id,label])=>`<button type="button" data-st="tab" data-key="${id}" aria-pressed="${active===id}">${label}</button>`).join("")}</div>`;
  const projectKey = project => "firesystem.proto.studio.v1."+project;
  const journalKey = project => projectKey(project)+".transactions";
  function writeJournal(project,s){
    const active=s.stage>0&&s.stage<4;
    const entry={tx:s.tx,stage:s.stage,applied:s.applied,candidate:active?s.source:null};
    localStorage.setItem(journalKey(project),JSON.stringify(entry));
  }
  const scalarDefault = (key, value) => ({id:key, type:"int16", offset:0, endian:"big", scale:0.1, unit:value});
  function endpoint(id, type, target, port=0) {
    return {id, type, target, port, direction:"RX", messageId:type==="CAN"?1024:2010, length:4, fields:[scalarDefault("temperature","°C")]};
  }
  function seed(project) {
    const variant=project.template==="variant";
    const endpoints = [endpoint("detectorRing","CAN","CAN1"),endpoint("bmsState","CAN","CAN2")];
    endpoints[1].messageId=768;
    if(variant) {
      const pd=endpoint("smokeData","TRDP PD","233.252.0.21",17224);
      pd.fields=[{...scalarDefault("smoke","%"),type:"uint16"}];
      const md=endpoint("assistStatus","TRDP MD","203.0.113.51",17226);
      md.messageId=3012; md.fields=[{...scalarDefault("state","raw"),type:"uint8",scale:1}];
      endpoints.push(pd,md);
    }
    const states=[["ARMED","监测待命"],["VERIFY","事件核验"],["RECORD","记录结果"],["REVIEW","等待复核"]];
    const edges=[
      ["ARMED","VERIFY","SAMPLE","样本有效","记录事件",0],
      ["VERIFY","RECORD","CONFIRMED","样本有效","记录结果",0],
      ["VERIFY","REVIEW","TIMEOUT","任意","记录超时",500],
      ["REVIEW","ARMED","ACK","任意","记录确认",0]
    ];
    if(variant) {
      states[1]=["RESERVE","支援预约"]; states[2]=["TRACK","结果跟踪"]; states[3]=["UNKNOWN","结果待查"];
      edges[0][1]="RESERVE"; edges[1]=["RESERVE","TRACK","READY","样本有效","记录结果",0];
      edges[2]=["RESERVE","UNKNOWN","TIMEOUT","任意","记录超时",500]; edges[3][0]="UNKNOWN";
    }
    return {schema:"firesystem.ui-review/1",deployable:false,project:project.key,parameters:{
      samplePeriodMs:100,staleAfterMs:variant?600:500, maintenanceAddress:variant?"198.51.100.30":"192.0.2.20",businessAddress:variant?"203.0.113.30":"203.0.113.20",
      smokeAlarm:variant,assistance:variant,smokePercent:35
    },endpoints,workflow:{initial:"ARMED",states:states.map(([id,name])=>({id,name})),transitions:edges.map(([from,to,event,guard,action,delayMs])=>({from,to,event,guard,action,delayMs}))}};
  }
  // Retain token offsets for surgical form edits and diagnostic source positions.
  function parseSource(source) {
    const matcher=/\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|"(?:\\[\s\S]|[^"\\\u0000-\u001f])*"|-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?|true|false|null|[{}\[\],:]/y;
    const tokens=[];
    const ranges=new Map();
    const fail=(at,message)=>{throw new Error(`第 ${source.slice(0,at).split("\n").length} 行 · ${message}`);};
    for(let pos=0;pos<source.length;){
      matcher.lastIndex=pos;
      const match=matcher.exec(source);
      if(!match)fail(pos,"无法识别的字符或未闭合的注释");
      if(!/^(?:\s|\/)/.test(match[0]))tokens.push({s:match[0],pos});
      pos=matcher.lastIndex;
    }
    let i=0;
    function get(path, depth) {
      const t=tokens[i++];
      if(!t || depth>28)fail(t?.pos??source.length,"结构不完整或嵌套过深");
      let value;
      if(t.s==="{" || t.s==="["){
        const arr=t.s==="[", close=arr?"]":"}";
        value=arr?[]:Object.create(null);
        while(tokens[i]?.s!==close){
          let key=arr?value.length:null;
          if(!arr){
            const keyToken=tokens[i++];
            if(!keyToken?.s.startsWith('"'))fail(keyToken?.pos??source.length,"缺少属性名");
            key=JSON.parse(keyToken.s);
            if(Object.hasOwn(value,key))fail(keyToken.pos,`属性 ${key} 重复`);
            if(tokens[i++]?.s!==":")fail(keyToken.pos,"属性后缺少冒号");
          }
          value[key]=get([...path,key],depth+1);
          if(tokens[i]?.s===close)break;
          if(tokens[i++]?.s!==",")fail(tokens[i-1]?.pos??source.length,"元素间缺少逗号");
        }
        i++;
      } else {
        try{value=JSON.parse(t.s);}catch{fail(t.pos,"无效的 JSON 值");}
      }
      ranges.set(JSON.stringify(path),[t.pos,tokens[i-1].pos+tokens[i-1].s.length]);
      return value;
    }
    const model=get([],0);
    if(i!==tokens.length)fail(tokens[i].pos,"文档尾部有多余内容");
    return {model,ranges};
  }
  const fieldTypes={uint8:[1,0,255,"Uint8"],int16:[2,-32768,32767,"Int16"],uint16:[2,0,65535,"Uint16"],uint32:[4,0,4294967295,"Uint32"]};
  const isBitSignal=f=>Object.hasOwn(f,"bitOffset")||Object.hasOwn(f,"bitLength");
  const signalStart=f=>f.offset*8+(f.bitOffset??0);
  const signalWidth=f=>f.bitLength??fieldTypes[f.type][0]*8;
  const signalByteRange=(_e,f)=>[f.offset,Math.floor((signalStart(f)+signalWidth(f)-1)/8)];
  const signalTypes=[["uint8","整数（1 字节）"],["uint16","整数（2 字节）"],["int16","可为负数（2 字节）"],["uint32","整数（4 字节）"]];
  const signalPresets={temperature:{label:"温度",type:"int16",unit:"°C",scale:0.1},
    smoke:{label:"烟雾浓度",type:"uint16",unit:"%",scale:0.1},nodeAddress:{label:"设备地址",type:"uint8",unit:"raw",scale:1}};
  const byteLabels={fixed:"固定值",signal:"信号",checksum:"校验",empty:"空白"};
  function fixedBytes(text){
    if(typeof text!=="string")throw Error("固定字节请填写两位十六进制或 ??。");
    const tokens=text.trim()?text.trim().split(/\s+/):[];
    if(tokens.some(token=>!/^([0-9a-f]{2}|\?\?)$/i.test(token)))throw Error("固定字节请填写两位十六进制或 ??。");
    return tokens.map(token=>token==="??"?null:parseInt(token,16));
  }
  function reservedBytes(e){
    const frame=frameOf(e),fixed=fixedBytes(frame.fixedBytes);
    if(!Object.hasOwn(checksums,frame.checksum)||fixed.length>e.length)throw Error("固定字节或帧尾校验超出报文长度。");
    const suffix=checksums[frame.checksum][1];
    if(suffix>=e.length)throw Error("帧尾校验超出报文长度。");
    const used=new Map();
    fixed.forEach((value,i)=>{if(value!==null)used.set(i,"固定字节");});
    for(let i=e.length-suffix;i<e.length;i++){
      if(used.has(i))throw Error("固定字节与帧尾校验重叠。");
      used.set(i,"帧尾校验");
    }
    return used;
  }
  function check(m, fallbackProject) {
    if(!m||m.schema!=="firesystem.ui-review/1"||m.project!==fallbackProject||m.deployable!==false)throw Error("草稿格式或项目标识不匹配");
    const p=m.parameters;
    if(!p||!integer(p.samplePeriodMs,50,1000)||!integer(p.staleAfterMs,200,2000)||p.staleAfterMs<=p.samplePeriodMs)throw Error("时效阈值应大于采样周期，请检查参数范围");
    if((p.maintenanceAddress!==undefined||p.businessAddress!==undefined)&&
      (!ipv4(p.maintenanceAddress)||!ipv4(p.businessAddress)||p.maintenanceAddress===p.businessAddress))throw Error("请输入两个不同的有效 IPv4 地址");
    if(typeof p.smokeAlarm!=="boolean"||typeof p.assistance!=="boolean"||!integer(p.smokePercent,10,80))throw Error("业务选项或烟感预警阈值超出范围");
    if(!Array.isArray(m.endpoints)||m.endpoints.length<1||m.endpoints.length>24||!unique(m.endpoints.map(e=>e.id)))throw Error("端点数量应为 1–24 个，标识必须唯一");
    if(m.serialPorts!==undefined&&(!m.serialPorts||Array.isArray(m.serialPorts)||typeof m.serialPorts!=="object"||
      Object.entries(m.serialPorts).some(([id,settings])=>!serialTargets.includes(id)||!settings||!baudRates.includes(settings.baudRate)||
        settings.dataBits!==8||!parityModes.some(([mode])=>mode===settings.parity)||![1,2].includes(settings.stopBits))))throw Error("RS485 接口参数无效。");
    for(const e of m.endpoints){
      if(!idOK(e.id)||!types.includes(e.type)||!["RX","TX","RX/TX"].includes(e.direction)||!integer(e.length,1,maxPayload(e.type)))throw Error("请检查端点标识、协议、方向和长度");
      const frame=frameOf(e);
      if(frame.label!==undefined&&frame.label!==""&&!txt(frame.label,40))throw Error("显示名称最多 40 个字符。");
      checkLabels(frame.labels);
      if(!Object.hasOwn(usages,frame.usage)||frame.usage==="bms"&&e.type!=="CAN")throw Error("BMS 报文须使用 CAN 接口。");
      if(e.type==="CAN"){
        if(!["standard","extended"].includes(frame.idFormat)||!integer(e.messageId,0,frame.idFormat==="standard"?0x7ff:0x1fffffff))throw Error("CAN ID 超出所选帧格式的范围。");
        if(!canTargets.includes(e.target)&&!(e.target===ringTarget&&frame.usage==="detector"))throw Error("请选择有效的 CAN 接口。");
      }else if(e.type==="RS485"){
        if(!serialTargets.includes(e.target))throw Error("请选择有效的 RS485 接口。");
      }else{
        if(!integer(e.messageId,0,0xffffffff))throw Error("报文标识超出范围");
        if(!ipv4(e.target)||!integer(e.port,1,65535))throw Error("请填写有效总线或 IPv4 地址及端口");
        if(e.interfaceId!==undefined&&!window.PrototypeReceive.supportedEthernet(e.interfaceId))throw Error("请选择有效的本机以太网接口。");
      }
      if(!Array.isArray(e.fields)||e.fields.length>16||!unique(e.fields.map(f=>f.id)))throw Error("每条报文最多 16 个字段，字段标识须唯一。");
      const used=new Set();
      for(const byte of reservedBytes(e).keys())for(let bit=0;bit<8;bit++)used.add(byte*8+bit);
      for(const f of e.fields){
        const info=Object.hasOwn(fieldTypes,f.type)&&fieldTypes[f.type];
        if(!info||!idOK(f.id)||!integer(f.offset,0,e.length-1)||!within(f.scale,0.000001,100000)||!["big","little"].includes(f.endian)||!txt(f.unit,12))throw Error("字段标识、偏移、缩放或端序无效");
        if(f.label!==undefined&&f.label!==""&&!txt(f.label,40))throw Error("显示名称最多 40 个字符。");
        checkLabels(f.labels);
        if(isBitSignal(f)&&(!integer(f.bitOffset,0,7)||!integer(f.bitLength,1,32)||f.signed!==undefined&&typeof f.signed!=="boolean"))throw Error("请填写 0–7 的起始位和 1–32 的位长度。");
        const first=signalStart(f),end=first+signalWidth(f);
        if(end>e.length*8)throw Error("字段超出报文长度。");
        for(let bit=first;bit<end;bit++){
          if(used.has(bit))throw Error("字段、固定字节或帧尾校验发生重叠。");
          used.add(bit);
        }
      }
    }
    const w=m.workflow;
    if(!w||!Array.isArray(w.states)||!w.states.length||w.states.length>16||!unique(w.states.map(s=>s.id))||w.states.some(s=>!idOK(s.id)||!txt(s.name,24)))throw Error("流程应包含 1–16 个标识唯一且具名的状态");
    const ids=w.states.map(s=>s.id);
    if(!ids.includes(w.initial)||!Array.isArray(w.transitions)||w.transitions.length>32)throw Error("初始状态或转移数量无效");
    const pairs=[];
    for(const e of w.transitions){
      if(!ids.includes(e.from)||!ids.includes(e.to)||!idOK(e.event)||!["样本有效","样本过期","任意"].includes(e.guard)||!txt(e.action,36)||!integer(e.delayMs,0,60000))throw Error("请检查转移状态、事件标识、条件和等待时间");
      pairs.push(JSON.stringify([e.from,e.event,e.guard]));
    }
    if(!unique(pairs))throw Error("同一状态下存在重复的事件与条件");
  }
  function storedDraft(project){
    try{return localStorage.getItem(projectKey(project));}catch{return null;}
  }
  function readSavedDraft(raw,projectId){
    try{
      const entry=JSON.parse(raw);
      if(!entry?.source)return null;
      const model=parseSource(entry.source).model;
      check(model,projectId);
      return {...entry,model};
    }catch{return null;}
  }
  function getSession(project){
    if(sessions.has(project))return sessions.get(project);
    const d=seed(projects[project]);
    const entry=readSavedDraft(storedDraft(project),d.project);
    const source=entry?.source??"// 工程评审草稿 · 仅用于界面仿真\n"+JSON.stringify(d,null,2);
    const s={source,model:entry?.model??d,saved:entry?.saved??"",dirty:false,draftText:null,cfgTab:"form",fieldGroup:"timing",filter:"",end:0,wireTab:"layout",byte:0,bit:0,layoutUnit:"byte",bytePanel:"",codec:null,
      wfTab:"graph",node:0,edge:0,breaks:new Set(),run:null,checks:"",tx:null,stage:0,applied:{},projectId:d.project};
    try{
      const entry=JSON.parse(localStorage.getItem(journalKey(project)));
      if(entry&&Number.isInteger(entry.stage)&&entry.stage>=0&&entry.stage<=4){
        const active=entry.stage>0&&entry.stage<4;
        if(active){
          const candidate=parseSource(entry.candidate).model;
          check(candidate,d.project);
          s.dirty=entry.candidate!==s.source;s.source=entry.candidate;s.model=candidate;
        }
        if(!entry.stage||(entry.tx&&typeof entry.tx.target==="string")){
          s.tx=entry.tx;s.stage=entry.stage;s.applied=entry.applied||{};
        }
      }
    }catch{/* A saved draft can still be reviewed if the browser has no transaction journal. */}
    sessions.set(project,s);
    return s;
  }
  function replaceSource(s,source){
    if(source.length>220000)throw Error("草稿超过 220 KB 上限");
    const parsed=parseSource(source);
    check(parsed.model,s.projectId);
    s.source=source;s.model=parsed.model;s.draftText=null;s.dirty=true;s.checks="";s.stage=0;s.tx=null;s.run=null;s.codec=null;
    s.end=Math.min(s.end,s.model.endpoints.length-1);
    s.byte=Math.min(s.byte,s.model.endpoints[s.end].length-1);
    s.node=Math.min(s.node,s.model.workflow.states.length-1);s.edge=Math.max(0,Math.min(s.edge,s.model.workflow.transitions.length-1));
  }
  function patchSource(s, edits, additions=[]) {
    if(s.draftText!==null)throw Error("请先在 JSONC 视图应用或撤销源码修改");
    const {ranges}=parseSource(s.source);
    const editsWithRanges=edits.map(([path,value])=>{
      const [start,end]=ranges.get(JSON.stringify(path))??[];
      if(start===undefined)throw Error("属性已更改，请重新载入此视图");
      const indent=s.source.slice(0,start).split("\n").pop().match(/^\s*/)[0];
      return {start,end,text:JSON.stringify(value,null,2).replace(/\n/g,"\n"+indent)};
    });
    for(const [path,key,value] of additions){
      const [start]=ranges.get(JSON.stringify(path));
      const indent=s.source.slice(0,start).split("\n").pop().match(/^\s*/)[0]+"  ";
      const entry=JSON.stringify(value,null,2).replace(/\n/g,"\n"+indent);
      editsWithRanges.push({start:start+1,end:start+1,text:`\n${indent}${JSON.stringify(key)}: ${entry},`});
    }
    editsWithRanges.sort((a,b)=>b.start-a.start);
    let source=s.source;
    for(const edit of editsWithRanges) source=source.slice(0,edit.start)+edit.text+source.slice(edit.end);
    replaceSource(s,source);
  }
  const at = (key, obj, newObj) => Object.keys(newObj).filter(k=>obj[k]!==newObj[k]).map(k=>[[...key,k],newObj[k]]);
  function saveFrame(s,e,frame,edits=[],additions=[]){
    const path=["endpoints",s.end];
    if(Object.hasOwn(e,"frame"))edits.push([[...path,"frame"],frame]);
    else additions.push([path,"frame",frame]);
    patchSource(s,edits,additions);
  }
  const hasDraft = s => s.dirty || s.draftText!==null;
  function meta(s,ctx,page) {
    const version=ctx.template.version;
    const protocol=page==="protocol";
    const monitorLink=protocol?`<button class="btn" type="button" data-action="open-live-monitor">查看设备监控</button>`:"";
    return `<div class="st-meta"><div class="st-tags"><span class="st-glyph" aria-hidden="true"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M3 8V6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8Zm0 1h18"/></svg></span><b>${escape(s.projectId)}</b><span class="st-version">v${version}</span>${led(hasDraft(s)?"有未保存修改":s.saved?"已保存草稿":"模板基线",hasDraft(s)?"amber":"")}</div><div class="st-actions">${monitorLink}${btn("校验草稿","validate")}${btn(protocol?"保存并同步监控":"保存草稿","save",true,!ctx.canEdit)}</div></div>`;
  }
  const groups=[["timing","采样与时效","采样周期、陈旧阈值"],["features","项目能力","烟感报警、支援握手"],["network","网络接口","维护网、业务网"]];
  function params(s,ctx){
    const p=s.model.parameters, lock=ctx.canEdit?"":"disabled";
    const network=s.fieldGroup==="network";
    let body="";
    if(s.fieldGroup==="timing") body=field("samplePeriodMs","采样周期（ms）",p.samplePeriodMs,"number","设备层覆盖 · 50–1,000 ms",`min="50" max="1000" ${lock}`)+field("staleAfterMs","数据陈旧阈值（ms）",p.staleAfterMs,"number","站点层覆盖 · 200–2,000 ms",`min="200" max="2000" ${lock}`);
    if(network)body=ctx.device?kv(ctx.interfaces.filter(port=>port.transport==="Ethernet").map(port=>
      [port.label,port.enabled?`${port.address}/${port.prefixLength}`:"停用"])):empty("当前项目未配置控制器。");
    if(s.fieldGroup==="features")body=field("smokeAlarm","烟感报警",p.smokeAlarm,[["true","参与报警"],["false","只采集与记录"]],"模板能力",lock)+field("assistance","项目支援",p.assistance,[["true","启用预约与查询"],["false","关闭"]],"模板能力",lock)+field("smokePercent","烟感预警阈值（%）",p.smokePercent,"number",p.smokeAlarm?"模拟阈值 · 10–80%":"当前项目未使用",`min="10" max="80" ${!p.smokeAlarm?"disabled":lock}`);
    const group=groups.find(g=>g[0]===s.fieldGroup);
    const sourceKey=s.fieldGroup==="timing"?"samplePeriodMs":"smokeAlarm";
    const pos=network?0:parseSource(s.source).ranges.get(JSON.stringify(["parameters",sourceKey]))[0];
    const hint=network?escape(ctx.device?.id??"未选择设备"):`parameters · JSONC 第 ${s.source.slice(0,pos).split("\n").length} 行`;
    const actions=network?(ctx.canEdit?actionBtn("配置以太网",`edit-topology:${ctx.project}:${ctx.device?.number??""}:ethernet`,"network",true):""):
      btn("应用到草稿","params",true,!ctx.canEdit);
    return `<div class="st-split"><section class="card st-picker"><h3>参数分类</h3><input type="search" data-search aria-label="搜索参数" placeholder="搜索参数" value="${escape(s.filter)}">${groups.map(([id,n,sub])=>`<div data-find="${n}${sub}${id}${({timing:"samplePeriodMs staleAfterMs",features:"smokeAlarm assistance smokePercent",network:"maintenanceAddress businessAddress LAN8720A W5500 Ethernet"})[id]}">${tile(n,id,s.fieldGroup===id,sub)}</div>`).join("")}<small data-none hidden>没有匹配的参数</small></section><section class="card st-detail"><div class="st-head"><div><h3>${group[1]}</h3><small>${hint}</small></div>${!network?led(ctx.canEdit?"可编辑":"只读"):""}</div><div class="st-fields">${body}</div>${actions?`<div class="st-foot">${actions}</div>`:""}</section></div>`;
  }
  function config(s,ctx){
    let view;
    if(s.cfgTab==="form")view=params(s,ctx);
    if(s.cfgTab==="source")view=`<section class="card st-detail"><div class="st-head"><h3>project.review.jsonc</h3>${led("UTF-8")}</div><textarea class="st-code" data-source aria-label="JSONC 源码" spellcheck="false" ${ctx.canEdit?"":"readonly"}>${escape(s.draftText??s.source)}</textarea><div class="st-foot">${btn("撤销源码修改","discardSource",false,s.draftText===null)}${btn("应用源码","source",true,!ctx.canEdit)}</div></section>`;
    if(s.cfgTab==="publish")view=publication(s,ctx);
    return tabs(s.cfgTab,[["form","参数表单"],["source","JSONC 源码"],["publish","下发与发布"]])+view;
  }
  const blocked = d=>!d||d.running||d.bypassed||d.bottles?.some(b=>b.state==="maintenance")||["offline","stale","fire"].includes(d.status);
  function reviewJson(s,project){
    const layout=projectTopology(project);
    const cars=layout.cars.map((car,index)=>car.map((wiring,slot)=>({
      ...wiring,ethernet:controllerEthernet(wiring,projects[project],controllerNumber(index,slot))
    })));
    const parameters={...s.model.parameters};
    const network=cars[0]?.[0]?.ethernet;
    if(network&&network.lan8720a.address!==network.w5500.address){
      parameters.maintenanceAddress=network.lan8720a.address;
      parameters.businessAddress=network.w5500.address;
    }else{
      delete parameters.maintenanceAddress;
      delete parameters.businessAddress;
    }
    return JSON.stringify({...s.model,parameters,topology:{cars}},null,2);
  }
  function publication(s,ctx){
    const target=ctx.device?.id??"未选择"; const stage=s.tx?.target===target?s.stage:0;
    const checkpoints=["预检查","模拟暂存","激活配置","确认结果"];
    const pending=s.draftText!==null;
    const other=s.stage>0&&s.stage<4&&s.tx?.target!==target;
    const stop=!ctx.canDeploy||ctx.maintenanceBusy||blocked(ctx.device)||pending||other;
    return `<div class="st-split wide"><section class="card st-detail"><div class="st-head"><div><h3>配置事务</h3><small>目标设备 · ${escape(target)}</small></div>${led("本地模拟")}</div><ol class="st-steps">${checkpoints.map((p,i)=>`<li class="${stage>i?"done":stage===i?"now":""}"><i>${stage>i?"✓":i+1}</i><div><b>${p}</b><small>${["检查草稿引用、设备状态与权限","保存候选配置，保留当前活动版本","演示候选版本切换","记录最终配置代次与事务结果"][i]}</small></div></li>`).join("")}</ol><div class="st-message">${!ctx.canDeploy?"当前角色缺少配置下发授权":ctx.maintenanceBusy||blocked(ctx.device)?"当前设备状态不允许下发":pending?"请先应用 JSONC 修改":stage===4?`本地演示代次 ${s.applied[target]} 已确认`:`事务 ${escape(s.tx?.target===target?s.tx.id:"尚未开始")}`}</div><div class="st-foot">${btn("取消事务","cancelTx",false,!ctx.canDeploy||!stage||stage===4)}${btn(stage===4?"新建事务":checkpoints[stage],"nextTx",true,stop)}</div></section><section class="card st-detail"><div class="st-head"><div><h3>标准 JSON 预览</h3><small>包含编组、接线和协议草稿</small></div></div><pre class="st-code short">${escape(reviewJson(s,ctx.project))}</pre><div class="st-foot">${btn("导出评审 JSON","export")}</div></section></div>`;
  }
  function serialFields(s,target,lock){
    const settings=s.model.serialPorts?.[target]??defaultSerial;
    return `${field("baudRate","波特率",settings.baudRate,baudRates,"同一接口的报文共用串口参数。",lock)}
      ${field("parity","串口校验",settings.parity,parityModes,"",lock)}${field("stopBits","停止位",settings.stopBits,[1,2],"",lock)}`;
  }
  function transportFields(s,e,lock,ctx){
    const frame=frameOf(e),can=e.type==="CAN",serial=e.type==="RS485";
    if(!can&&!serial){
      const interfaces=[["lan8720a","维护网 · LAN8720A"],["w5500","业务网 · W5500"]].map(([id,label])=>[id,ctx.interfaces?.find(port=>port.id===id)?.label??label]);
      return `${field("interfaceId","本机以太网接口",window.PrototypeReceive.interfaceId(e),interfaces,"",lock)}
        ${field("target","对端或组播地址",e.target,"text","",lock)}${field("port","对端端口",e.port,"number","",lock)}
        ${field("messageId",e.type.startsWith("TRDP")?"ComID":"报文标识",e.messageId,"number",
          e.type==="UDP"?"UDP 接收按地址、端口和报文内容匹配。":"",lock)}`;
    }
    const usageOptions=Object.entries(usages).filter(([key])=>can||key!=="bms");
    const targets=can?[...canTargets,...(frame.usage==="detector"?[ringTarget]:[])]:serialTargets;
    const selected=targets.includes(e.target)?e.target:targets[0];
    return `${field("usage","报文用途",frame.usage,usageOptions,"",lock)}${field("target","通信接口",selected,targets,"",lock)}
      ${can?`${field("idFormat","CAN 帧格式",frame.idFormat,[["standard","标准帧（11 位）"],["extended","扩展帧（29 位）"]],"",lock)}
        ${field("messageId","CAN ID",e.messageId,"text","支持十进制或 0x 十六进制",lock)}`:
        `<div class="st-serial-fields" data-serial-fields>${serialFields(s,selected,lock)}</div>`}`;
  }
  function endpointView(s,ctx){
    const e=s.model.endpoints[s.end],frame=frameOf(e),lock=ctx.canEdit?"":"disabled";
    return `<div class="st-fields two">
      ${field("messageLabel","显示名称",frame.label||displayMessage(e),"text","",`maxlength="40" ${lock}`)}
      ${field("type","协议类型",e.type,types,"",lock)}
      ${field("direction","方向",e.direction,Object.entries(directions),"",lock)}
      ${field("length","报文长度（字节）",e.length,"number","",`min="1" max="${maxPayload(e.type)}" ${lock}`)}
      <div class="st-transport-fields" data-transport-fields>${transportFields(s,e,lock,ctx)}</div></div>
      ${localizedNames("messageLabel",frame,lock)}
      <details class="st-frame-more"><summary>高级设置</summary>${field("id","报文标识",e.id,"text","",lock)}</details>
      <div class="st-foot">${btn("移除报文","deleteEnd",false,!ctx.canEdit||s.model.endpoints.length===1)}${btn("应用通信设置","endpoint",true,!ctx.canEdit)}</div>`;
  }
  function bitLayout(e){
    const frame=frameOf(e),fixed=fixedBytes(frame.fixedBytes),[checksum,width]=checksums[frame.checksum];
    const bits=Array.from({length:e.length*8},(_,position)=>{
      const byte=Math.floor(position/8);
      if(byte>=e.length-width)return {kind:"checksum",text:checksum};
      if(fixed[byte]!=null)return {kind:"fixed",text:hexSample([fixed[byte]]),value:(fixed[byte]>>(position%8))&1};
      return {kind:"empty",text:"＋"};
    });
    for(const [index,signal] of e.fields.entries()){
      const first=signalStart(signal),end=first+signalWidth(signal);
      for(let position=first;position<end;position++)bits[position]={kind:"signal",text:displaySignal(signal),index};
    }
    return bits;
  }
  function byteLayout(e){
    const bits=bitLayout(e);
    return Array.from({length:e.length},(_,byte)=>{
      const group=bits.slice(byte*8,byte*8+8),signals=group.filter(bit=>bit.kind==="signal");
      if(!signals.length)return group[0];
      const count=new Set(signals.map(bit=>bit.index)).size;
      if(count>1)return {kind:"signal",text:`${count} 个信号`,packed:true};
      return {...signals[0],packed:isBitSignal(e.fields[signals[0].index])};
    });
  }
  function selectedCell(e,s){
    return s.layoutUnit==="bit"?bitLayout(e)[s.byte*8+s.bit]:byteLayout(e)[s.byte];
  }
  function bitGrid(e,s,ctx){
    const bits=bitLayout(e),selected=bits[s.byte*8+s.bit],rows=16;
    const first=Math.floor(s.byte/rows)*rows,end=Math.min(first+rows,e.length);
    const label=window.PrototypeLocale?.translate("字节/位",ctx.lang)??"字节/位";
    const positions=[7,6,5,4,3,2,1,0];
    const row=byte=>`<span class="st-bit-coordinate">${byte+1}</span>${positions.map(bit=>{
      const index=byte*8+bit,b=bits[index];
      const active=index===s.byte*8+s.bit||b.kind===selected.kind&&(b.kind==="checksum"||b.kind==="signal"&&b.index===selected.index);
      const signal=b.kind==="signal";
      const title=signal?displaySignal(e.fields[b.index],ctx.lang):localize(b.kind==="empty"?"空白":b.text,ctx.lang);
      return `<button type="button" class="st-bit-cell st-byte-${b.kind}"${signal?` data-tone="${b.index%5}" data-no-i18n`:""} data-st="bit" data-key="${index}" aria-pressed="${active}" title="${escape(title)}" aria-label="${byte+1} · ${bit} · ${escape(title)}"><strong>${escape(b.value??(b.kind==="checksum"?"校验":signal?title:b.text))}</strong></button>`;
    }).join("")}`;
    return `<div class="st-bit-wrap"><div class="st-bit-grid" role="group" aria-label="报文位图"><span class="st-bit-coordinate">${escape(label)}</span>${positions.map(bit=>`<span class="st-bit-coordinate">${bit}</span>`).join("")}
      ${Array.from({length:end-first},(_,i)=>row(first+i)).join("")}</div></div>${e.length>rows?`<div class="st-bit-pages">
      ${btn("上一组字节","bitPage",false,first===0,`data-key="${Math.max(0,first-rows)}"`)}<span>${first+1}–${end} / ${e.length}</span>${btn("下一组字节","bitPage",false,end===e.length,`data-key="${end}"`)}</div>`:""}`;
  }
  function byteGrid(e,s,ctx,sample=null){
    const bytes=byteLayout(e),selected=bytes[s.byte];
    return `<div class="st-frame-grid" aria-label="报文字节图" role="group" style="--bytes:${Math.min(e.length,8)}">${bytes.map((byte,i)=>{
      const active=!sample&&(s.bytePanel==="checksum"?byte.kind==="checksum":i===s.byte||
        byte.kind===selected.kind&&(byte.kind==="checksum"||byte.kind==="signal"&&byte.index!==undefined&&byte.index===selected.index));
      const label=localize(byteLabels[byte.kind],ctx.lang);
      const titleText=byte.kind==="signal"&&byte.index!==undefined?displaySignal(e.fields[byte.index],ctx.lang):localize(byte.text,ctx.lang);
      const title=label+(byte.kind==="empty"?"":" · "+titleText);
      const text=escape(sample?sample[i]:byte.kind==="checksum"&&byte.text==="CRC-16/MODBUS"?"CRC-16":titleText);
      const body=`<span class="st-byte-number">${i+1}</span><strong>${text}</strong>`;
      return sample?`<span class="st-frame-byte st-byte-${byte.kind}" title="${escape(title)}" data-no-i18n>${body}</span>`:
        `<button type="button" class="st-frame-byte st-byte-${byte.kind}" data-st="byte" data-key="${i}" title="${escape(title)}" aria-label="${i+1} · ${escape(title)}" aria-pressed="${active}" data-no-i18n>${body}</button>`;
    }).join("")}</div>`;
  }
  function newSignal(e,offset,bit){
    const id=freeId("signal",e.fields.map(signal=>signal.id));
    return {id,label:"",type:"uint8",offset,endian:"big",scale:1,unit:"raw",...(bit===undefined?{}:{bitOffset:bit,bitLength:1,signed:false})};
  }
  function signalEditor(signal,creating,locked,byBit){
    const lock=locked?"disabled":"";
    const signed=signal.signed??(!isBitSignal(signal)&&fieldTypes[signal.type][1]<0);
    return `${creating?field("signalPreset","信号用途","",[["","自定义"],...Object.entries(signalPresets).map(([id,s])=>[id,s.label])],"",lock):""}
      <div class="st-fields two">${field("signalLabel","显示名称",creating?"":displaySignal(signal),"text","",`maxlength="40" ${lock}`)}
      ${byBit?field("signed","数值类型",signed?"signed":"unsigned",[["unsigned","无符号整数"],["signed","有符号整数"]],"",lock):field("signalType","数值类型",signal.type,signalTypes,"",lock)}
      ${field("unit","单位",signal.unit==="raw"?"":signal.unit,"text","",`maxlength="12" placeholder="°C / %" ${lock}`)}
      ${field("scale","数值换算",signal.scale,"number","例如填 0.1，原始值 250 显示为 25。",`step="any" ${lock}`)}
      ${byBit?field("bitOffset","起始位（0–7）",signal.bitOffset??0,"number","",`min="0" max="7" ${lock}`)+
        field("bitLength","位长度（1–32）",signalWidth(signal),"number","从起始位向较高位延伸，满一字节后继续到下一字节。",`min="1" max="32" ${lock}`):""}</div>
      <details class="st-frame-more"><summary>高级设置</summary><div class="st-fields two">${field("signalId","字段标识",signal.id,"text","",lock)}
      ${field("offset","起始字节",signal.offset+1,"number","",`min="1" ${lock}`)}
      ${field("endian","字节顺序",signal.endian,[["big","高字节在前"],["little","低字节在前"]],byBit?"跨字节时，此选项决定哪段占高位。":"",lock)}</div></details>
      ${localizedNames("signalLabel",signal,lock)}
      <div class="st-inspector-actions">${creating?"":btn("移除信号","deleteField",false,locked)}${btn("应用信号","fieldApply",true,locked)}</div>`;
  }
  function frameInspector(e,s,ctx){
    const byte=selectedCell(e,s),panel=s.bytePanel||byte.kind,locked=!ctx.canEdit,byBit=s.layoutUnit==="bit";
    const lock=locked?"disabled":"";
    if(!byBit&&byte.packed&&panel!=="checksum")return `<section class="st-frame-inspector" aria-label="选中项设置"><div class="st-head"><h3>第 ${s.byte+1} 字节</h3>${btn("展开位布局","layoutUnit",false,false,'data-key="bit"')}</div><p class="muted">这一个字节含有位信号。</p></section>`;
    const signal=byte.kind==="signal"?e.fields[byte.index]:null;
    const title=panel==="checksum"?"帧尾校验":signal?displaySignal(signal,ctx.lang):byBit?`第 ${s.byte+1} 字节 · 位 ${s.bit}`:`第 ${s.byte+1} 字节`;
    const [first,last]=signal?signalByteRange(e,signal).map(byte=>byte+1):[0,0];
    let body="";
    if(panel==="fixed")body=(byBit?'<p class="muted">此字节的固定值可在按字节视图中修改。</p>':"")+field("byteValue","固定值（十六进制）",byte.kind==="fixed"?byte.text:"","text","",`maxlength="2" placeholder="AA" ${byBit?"disabled":lock}`)+
      (byBit?"":`<div class="st-inspector-actions">${byte.kind!=="fixed"?"":btn("清除固定值","byteClear",false,locked)}${btn("应用固定值","byteApply",true,locked)}</div>`);
    if(panel==="signal")body=signalEditor(signal??newSignal(e,s.byte,byBit?s.bit:undefined),!signal,locked,byBit);
    if(panel==="checksum")body=field("checksum","校验方式",frameOf(e).checksum,Object.entries(checksums).map(([key,[name]])=>[key,name]),
      "校验结果放在报文末尾，占用最后 1 或 2 个字节。",lock)+`<div class="st-inspector-actions">${btn("应用校验","checksumApply",true,locked)}</div>`;
    if(panel==="empty"&&byBit)body=locked?'<p class="muted">此位为空白。</p>':btn("添加位信号","bytePanel",true,false,' data-key="signal"');
    if(panel==="empty"&&!byBit)body=locked?'<p class="muted">此字节为空白。</p>':`<div class="st-byte-choices">
      <button type="button" data-st="bytePanel" data-key="signal">${icon("sensor",18)}<strong>添加信号</strong><small>用来读取温度、地址等数值</small></button>
      <button type="button" data-st="bytePanel" data-key="fixed">${icon("grid",18)}<strong>设为固定值</strong><small>用在帧头或固定命令</small></button></div>`;
    return `<section class="st-frame-inspector" aria-label="选中项设置"><div class="st-head"><div><h3${signal&&panel!=="checksum"?' data-no-i18n':''}>${escape(title)}</h3>
      ${signal&&panel==="signal"?`<small>${byBit?`第 ${first} 字节 · 位 ${signal.bitOffset??0} · ${signalWidth(signal)} 位`:`第 ${first===last?first:`${first}–${last}`} 字节`}</small>`:""}</div>
      ${panel==="checksum"?"":led(byteLabels[panel])}</div>${body}</section>`;
  }
  function frameView(s,ctx) {
    const e=s.model.endpoints[s.end],usage=frameUsage(e),peer=usage==="general"?"对端设备":usages[usage];
    const controller=`<span class="st-route-device">${icon("board",17)}<span>控制器</span></span>`;
    const external=`<span class="st-route-device">${icon(usage==="detector"?"sensor":"network",17)}<span>${peer}</span></span>`;
    const sending=e.direction==="TX";
    return `<div class="st-frame-route">${sending?controller:external}<div class="st-route-line"><span>${escape(e.target)}</span><i class="${e.direction==="RX/TX"?"bidirectional":""}"></i></div>${sending?external:controller}</div>
      <div class="st-frame-head"><div><h3>报文结构</h3><small>${s.layoutUnit==="bit"?"点选单个位。每个字节的第 0 位是最低位。":"点击字节，查看或修改它的用途。"}</small></div>
        <div class="st-frame-tools"><div class="st-tabs" role="group" aria-label="布局单位">${[["byte","按字节"],["bit","按位"]].map(([unit,label])=>`<button type="button" data-st="layoutUnit" data-key="${unit}" aria-pressed="${s.layoutUnit===unit}">${label}</button>`).join("")}</div>
          ${btn(ctx.canEdit?"设置校验":"查看校验","bytePanel",false,false,'data-key="checksum"')}</div></div>
      <div class="st-frame-ruler"><strong>${e.length} 字节</strong><div>${Object.entries(byteLabels).map(([kind,label])=>`<span class="st-byte-${kind}"><i></i>${label}</span>`).join("")}</div></div>
      ${s.layoutUnit==="bit"?bitGrid(e,s,ctx):byteGrid(e,s,ctx)}${frameInspector(e,s,ctx)}`;
  }
  function codecView(s,ctx) {
    const e=s.model.endpoints[s.end],c=s.codec;
    return `<div class="st-head"><h3>样本验证</h3>${led("本地样本")}</div>
      ${c?byteGrid(e,s,ctx,c.hex.split(" ")):""}
      <div class="st-fields">${field("hex","十六进制报文",c?.hex??"","text",`输入 ${e.length} 个字节，以空格分隔`, 'placeholder="AA 03 00"')}
      ${btn("读取样本","decode",true)}</div>
      <details class="st-frame-more"${c?.mode==="encode"?' open':''}><summary>生成样本</summary>
        <div class="st-fields two">${e.fields.map((f,i)=>field(`value${i}`,displaySignal(f,ctx.lang),c?.values[i]??0,"number",f.unit==="raw"?"":f.unit,'step="any"',true)).join("")}
        ${btn("生成样本","encode")}</div></details>
      ${c?`<div class="st-sample-result" role="status"><strong>${c.mode==="encode"?"样本已生成":"样本校验通过"}</strong>
        ${c.mode==="decode"&&e.fields.length?`<dl>${e.fields.map((f,i)=>`<div><dt data-no-i18n>${escape(displaySignal(f,ctx.lang))}</dt><dd>${c.values[i]} ${f.unit==="raw"?"":escape(f.unit)}</dd></div>`).join("")}</dl>`:""}</div>`:""}`;
  }
  const framePresets=[["can-detector","CAN 探测器"],["rs485-detector","RS485 探测器"],["can-bms","CAN BMS"],["udp","UDP / TRDP"]];
  function protocol(s,ctx) {
    const caption=e=>[usages[frameUsage(e)],names[e.type]].map(label=>window.PrototypeLocale?.translate(label,ctx.lang)??label).join(" · ");
    const e=s.model.endpoints[s.end];
    const binding=window.PrototypeReceive.portBinding(e,ctx);
    return `<div class="st-split st-protocol"><section class="card st-picker"><div class="st-head"><h3>通信报文</h3>${led(s.model.endpoints.length)}</div>
      <div class="st-frame-list">${s.model.endpoints.map((item,i)=>tile(displayMessage(item,ctx.lang),i,s.end===i,`${caption(item)} · ${window.PrototypeReceive.portBinding(item,ctx).label}`,true)).join("")}</div>
      ${ctx.canEdit?`<div class="st-add-frame">${field("frameKind","新建报文",s.frameKind??"can-detector",framePresets)}${btn("添加报文","addEnd",false,s.model.endpoints.length===24)}</div>`:''}</section>
      <section class="card st-detail"><div class="st-frame-title"><h2 data-no-i18n>${escape(displayMessage(e,ctx.lang))}</h2>${led(directions[e.direction],"blue")}</div>
      ${tabs(s.wireTab,[["layout","结构图"],["endpoint","通信设置"],["codec","样本验证"]])}
      <div class="st-binding"><span>绑定接口 <b>${escape(binding.label)}</b></span>${led(binding.available?"当前设备可用":"当前设备未启用",binding.available?"blue":"amber")}</div>
      ${s.wireTab==="endpoint"?endpointView(s,ctx):s.wireTab==="codec"?codecView(s,ctx):frameView(s,ctx)}</section></div>`;
  }
  const keyAttr=(key)=>`data-key="${escape(key)}"`;
  function diagram(s){
    const w=s.model.workflow,count=w.states.length;
    const cols=Math.min(count,2), rows=Math.ceil(count/cols);
    const box=(i)=>({x:24+(i%cols)*220,y:25+Math.floor(i/cols)*97});
    // SVG connectors share the HTML node grid's coordinate system.
    let links="";
    for(const [i,e] of w.transitions.entries()){
      const ai=w.states.findIndex(n=>n.id===e.from),bi=w.states.findIndex(n=>n.id===e.to);
      const a=box(ai),b=box(bi);
      let d;
      if(ai===bi)d=`M${a.x+113} ${a.y} q-5 -18 -28 -16 t-26 16`;
      else if(a.x===b.x){const down=b.y>a.y;d=`M${a.x+83} ${a.y+(down?53:0)} V${b.y+(down?-4:57)}`;}
      else if(a.y===b.y){const right=b.x>a.x;d=`M${a.x+(right?164:0)} ${a.y+26} H${b.x+(right?-4:168)}`;}
      else {const down=b.y>a.y, ay=a.y+(down?53:0),by=b.y+(down?-4:57),mid=(ay+by)/2;d=`M${a.x+110} ${ay} V${mid} H${b.x+52} V${by}`;}
      links+=`<path d="${d}" fill="none" stroke="currentColor" stroke-width="1.6" marker-end="url(#st-arrow)" opacity="${i===s.edge?1:0.65}"/>`;
    }
    const width=cols===2?432:212,height=rows*97+6;
    return `<div class="st-canvas"><svg role="group" aria-label="可编辑的流程状态图" viewBox="0 0 ${width} ${height}" style="min-width:${cols===2?326:170}px" xmlns="http://www.w3.org/2000/svg"><defs><marker id="st-arrow" orient="auto" refX="4" refY="4" markerWidth="6" markerHeight="8"><path d="M0 0l5 4-5 4z" fill="currentColor"/></marker></defs>${links}${w.states.map((node,i)=>{
      const a=box(i), initial=node.id===w.initial,active=s.run?.current===node.id;
      return `<g tabindex="0" role="button" aria-label="选择状态 ${escape(node.name)}" data-st="node" data-key="${i}" transform="translate(${a.x} ${a.y})" class="st-node ${i===s.node?"sel":""} ${active?"live":""}"><rect width="164" height="53" rx="6"/><rect class="st-accent" width="4" height="35" rx="2" x="1" y="9"/><text x="15" y="22" class="st-node-title">${escape(node.name.length>9?node.name.slice(0,8)+"…":node.name)}</text><text x="15" y="40" class="st-node-id">${escape(node.id.length>16?node.id.slice(0,15)+"…":node.id)}</text>${initial?'<circle cx="150" cy="13" r="3.5" class="st-initial"/>':""}${s.breaks.has(node.id)?'<circle cx="151" cy="40" r="4" fill="#c33947"/>':""}</g>`;
    }).join("")}</svg></div>`;
  }
  function nodeForm(s,ctx){
    const w=s.model.workflow,n=w.states[s.node],lock=ctx.canEdit?"":"disabled";
    const linked=w.transitions.filter(e=>e.from===n.id||e.to===n.id).length;
    return `<div class="st-head"><div><h3>状态属性</h3><small>${escape(n.id)}</small></div></div><div class="st-fields">${field("name","显示名称",n.name,"text","",lock)}
    ${field("id","状态标识",n.id,"text","引用会随标识同步更新",lock)}
    <label class="st-check"><input data-f="initial" type="checkbox" ${n.id===w.initial?"checked disabled":lock}> 设为初始状态</label>
    <label class="st-check"><input data-break type="checkbox" ${s.breaks.has(n.id)?"checked":""}> 进入此状态时暂停</label>
    <small>关联 ${linked} 条转移</small></div><div class="st-foot">${btn("移除状态","deleteNode",false,!ctx.canEdit||linked>0||n.id===w.initial,'title="可移除没有关联转移的非初始状态"')}${btn("应用状态","nodeApply",true,!ctx.canEdit)}</div>`;
  }
  function workflowEventNames(ctx){
    const io=ctx.wiring?.io;
    if(!io)return new Map();
    const events=window.PrototypeIO?.events?.(io,ctx.lang)??[];
    return new Map(events.map(({id,label})=>[id,label]));
  }
  function transitions(s,ctx){
    const w=s.model.workflow,e=w.transitions[s.edge],stateOpts=w.states.map(n=>[n.id,n.name]),lock=ctx.canEdit?"":"disabled";
    const inputEvents=workflowEventNames(ctx),list="workflow-input-events";
    const suggestions=inputEvents.size?'<datalist id="'+list+'" data-no-i18n>'+
      [...inputEvents].map(([id,label])=>'<option value="'+escape(id)+'">'+escape(label)+'</option>').join("")+'</datalist>':"";
    return `<div class="st-split wide"><section class="card st-detail"><div class="st-head"><h3>事件转移</h3>${btn("添加转移","addEdge",false,!ctx.canEdit)}</div><div class="st-edge-list">${w.transitions.map((t,i)=>tile(inputEvents.get(t.event)??t.event,i,s.edge===i,`${t.from} → ${t.to}`,inputEvents.has(t.event))).join("")||"<p>当前没有转移。</p>"}</div></section><section class="card st-detail"><div class="st-head"><h3>转移属性</h3></div>${!e?"选择或添加一条转移。":`<div class="st-fields two">${field("from","源状态",e.from,stateOpts,"",lock)}${field("to","目标状态",e.to,stateOpts,"",lock)}${field("event","触发事件",e.event,"text","",suggestions?lock+' list="'+list+'"':lock)}${suggestions}${field("guard","条件",e.guard,["样本有效","样本过期","任意"],"",lock)}${field("action","记录动作",e.action,"text","",lock)}${field("delayMs","等待时间（ms）",e.delayMs,"number","0–60,000 ms",lock)}</div><div class="st-foot">${btn("移除转移","deleteEdge",false,!ctx.canEdit)}${btn("应用转移","edgeApply",true,!ctx.canEdit)}</div>`}</section></div>`;
  }
  const getRun=s=>s.run??(s.run={current:s.model.workflow.initial,time:0,trace:[],visited:new Set(),quality:"样本有效",event:"",message:"等待输入"});
  function sim(s,ctx){
    const w=s.model.workflow,r=getRun(s);
    const available=w.transitions.filter(e=>e.from===r.current);
    const matching=available.filter(e=>e.guard==="任意"||e.guard===r.quality);
    if(!available.some(e=>e.event===r.event))r.event=matching[0]?.event??available[0]?.event??"";
    const n=w.states.find(n=>n.id===r.current);
    const inputEvents=workflowEventNames(ctx);
    const events=[...new Set(available.map(e=>e.event))].map(id=>[id,inputEvents.get(id)??id]);
    return `<div class="st-split wide"><section class="card st-detail"><div class="st-head"><div><h3>事件仿真</h3><small>${escape(r.message)}</small></div>${led(n.name,"blue")}</div>${diagram(s)}<div class="st-fields two">${field("event","下一输入事件",r.event,events,"","data-no-i18n")}${field("quality","输入数据质量",r.quality,["样本有效","样本过期"])}</div><div class="st-foot">${btn("重新开始","resetRun")}${btn("单步","step",false,!available.length)}${btn("运行至断点","run",true,!matching.length)}</div></section><section class="card st-detail"><div class="st-head"><div><h3>执行轨迹</h3><small>虚拟时钟 · ${r.time} ms</small></div>${led(`${r.visited.size}/${w.transitions.length} 路径`)}</div>${r.trace.length?`<ol class="st-trace">${r.trace.slice(-25).reverse().map(t=>`<li><small>${t.time} ms · ${escape(t.event)}</small><b>${escape(t.from)} → ${escape(t.to)}</b><small>${escape(t.action)}</small></li>`).join("")}</ol>`:"<p class='st-message'>选择输入事件后单步执行，可查看状态、记录动作和虚拟时间。</p>"}</section></div>`;
  }
  function workflow(s,ctx) {
    const w=s.model.workflow;
    const graph=`<div class="st-split wide"><section class="card st-detail"><div class="st-head"><div><h3>流程状态图</h3><small>${w.states.length} 个状态 · ${w.transitions.length} 条转移</small></div>${btn("添加状态","addNode",false,!ctx.canEdit)}</div>${diagram(s)}<small class="st-canvas-key"><i></i> 初始状态 <i></i> 断点</small></section><section class="card st-detail">${nodeForm(s,ctx)}</section></div>`;
    return tabs(s.wfTab,[["graph","状态图"],["edges","转移表"],["sim","断点仿真"]])+(s.wfTab==="graph"?graph:s.wfTab==="edges"?transitions(s,ctx):sim(s,ctx));
  }
  function render(page,ctx){
    const s=getSession(ctx.project);
    const content=page==="config"?config(s,ctx):page==="protocol"?protocol(s,ctx):workflow(s,ctx);
    const issue=s.checks?`<p class="st-message ${s.error?"problem":""}" role="status">${escape(s.checks)}</p>`:"";
    return `<div class="st-root" data-studio="${escape(page)}">${meta(s,ctx,page)}${issue}${s.stage>0&&s.stage<4?`<p class="st-message">模拟配置事务进行中 · ${escape(s.tx.target)} ${btn("取消事务","cancelTx",false,!ctx.canDeploy)}</p>`:""}${content}</div>`;
  }
  function alterList(s,path,index,added){
    if(s.draftText!==null)throw Error("请先应用或撤销 JSONC 修改");
    const {ranges}=parseSource(s.source);
    if(added!==undefined){
      const start=ranges.get(JSON.stringify(path))[0]+1;
      const remainder=s.source.slice(start);
      const indent=s.source.slice(0,start).split("\n").pop().match(/^\s*/)[0]+"  ";
      const element=JSON.stringify(added,null,2).replace(/\n/g,"\n"+indent);
      const inserted="\n"+indent+element+",";
      replaceSource(s,s.source.slice(0,start)+inserted+remainder);
    }else{
      const [start,end]=ranges.get(JSON.stringify([...path,index]));
      const after=s.source.slice(end);
      const delimiter=after.match(/^((?:\s|\/\/[^\r\n]*(?:\r?\n|$)|\/\*[\s\S]*?\*\/)*)[,]?/);
      const skip=delimiter[0].length;
      replaceSource(s,s.source.slice(0,start)+delimiter[1]+after.slice(skip));
    }
  }
  function freeId(prefix,ids){
    let n=1;while(ids.includes(prefix+n))n++;
    return prefix+n;
  }
  const hexSample=buf=>Array.from(buf,byte=>byte.toString(16).toUpperCase().padStart(2,"0")).join(" ");
  function checksumValue(buf,algorithm){
    const data=buf.subarray(0,buf.length-checksums[algorithm][1]);
    if(algorithm==="none")return [];
    if(algorithm==="sum8")return [data.reduce((sum,byte)=>(sum+byte)&255,0)];
    if(algorithm==="xor8")return [data.reduce((xor,byte)=>xor^byte,0)];
    let crc=0xffff;
    for(const byte of data){
      crc^=byte;
      for(let bit=0;bit<8;bit++)crc=(crc>>>1)^(crc&1?0xa001:0);
    }
    return [crc&255,crc>>>8];
  }
  function stampFrame(e,buf){
    const frame=frameOf(e);
    fixedBytes(frame.fixedBytes).forEach((value,i)=>{if(value!==null)buf[i]=value;});
    const tail=checksumValue(buf,frame.checksum);
    buf.set(tail,buf.length-tail.length);
    return buf;
  }
  function verifyFrame(e,buf){
    const frame=frameOf(e);
    if(fixedBytes(frame.fixedBytes).some((value,i)=>value!==null&&buf[i]!==value))throw Error("样本的固定字节不匹配。");
    const tail=checksumValue(buf,frame.checksum);
    if(tail.some((value,i)=>value!==buf[buf.length-tail.length+i]))throw Error("样本的帧尾校验失败。");
  }
  // Physical bits advance LSB-first within each byte, then to the next byte.
  // Chunks are returned in most-significant-first order for either byte order.
  function bitChunks(f){
    const chunks=[];
    let remaining=f.bitLength;
    for(let byte=f.offset,bit=f.bitOffset;remaining>0;byte++,bit=0){
      const width=Math.min(remaining,8-bit);
      chunks.push({byte,bit,width});remaining-=width;
    }
    return f.endian==="little"?chunks.reverse():chunks;
  }
  function readSignal(f,buf,data){
    if(!isBitSignal(f))return data["get"+fieldTypes[f.type][3]](f.offset,f.endian==="little");
    let value=0;
    for(const {byte,bit,width} of bitChunks(f)){
      const range=2**width;
      value=value*range+((buf[byte]>>>bit)&(range-1));
    }
    return f.signed&&value>=2**(f.bitLength-1)?value-2**f.bitLength:value;
  }
  function writeSignal(f,buf,data,value){
    if(!isBitSignal(f)){
      data["set"+fieldTypes[f.type][3]](f.offset,value,f.endian==="little");
      return;
    }
    let remaining=value<0?value+2**f.bitLength:value;
    for(const {byte,bit,width} of bitChunks(f).reverse()){
      const range=2**width,mask=(range-1)<<bit;
      buf[byte]=(buf[byte]&~mask)|((remaining%range)<<bit);
      remaining=Math.floor(remaining/range);
    }
  }
  function signalBounds(f){
    if(!isBitSignal(f))return fieldTypes[f.type].slice(1,3);
    return f.signed?[-(2**(f.bitLength-1)),2**(f.bitLength-1)-1]:[0,2**f.bitLength-1];
  }
  function decodeSample(e,bytes,lang){
    if((!Array.isArray(bytes)&&!ArrayBuffer.isView(bytes))||bytes.length!==e.length||!Array.from(bytes).every(byte=>integer(byte,0,255)))throw Error(`请输入 ${e.length} 个十六进制字节`);
    const buf=Uint8Array.from(bytes),data=new DataView(buf.buffer);
    verifyFrame(e,buf);
    return e.fields.map(f=>({id:f.id,label:displaySignal(f,lang),unit:f.unit,value:Number((readSignal(f,buf,data)*f.scale).toPrecision(12))}));
  }
  function encodeSample(e,values){
    const buf=new Uint8Array(e.length),data=new DataView(buf.buffer);
    for(const [i,f] of e.fields.entries()){
      const [min,max]=signalBounds(f),value=values[i];
      const raw=value/f.scale,num=Math.round(raw);
      if(!Number.isFinite(value)||!within(num,min,max)||Math.abs(raw-num)>1e-8)throw Error(displaySignal(f)+" · 工程值超过量程或无法用此比例精确表示");
      writeSignal(f,buf,data,num);
    }
    return stampFrame(e,buf);
  }
  function codec(s,mode,input) {
    const e=s.model.endpoints[s.end];
    if(mode==="encode"){
      const values=e.fields.map((_,i)=>{const text=input(`value${i}`).trim();return text?Number(text):NaN;});
      s.codec={mode,values,hex:hexSample(encodeSample(e,values))};
    }else{
      const bytes=input("hex").trim().split(/\s+/);
      if(bytes.length!==e.length||!bytes.every(x=>/^[\da-f]{2}$/i.test(x)))throw Error(`请输入 ${e.length} 个十六进制字节`);
      const buf=bytes.map(byte=>parseInt(byte,16));
      s.codec={mode,values:decodeSample(e,buf).map(signal=>signal.value),hex:hexSample(buf)};
    }
  }
  function initialTarget(ctx,type,usage){
    const wiring=ctx.wiring;
    if(type==="RS485")return wiring?.rs485a||!wiring?.rs485b?serialTargets[0]:serialTargets[1];
    if(type!=="CAN")return "233.252.0.20";
    if(usage==="bms"&&wiring?.bms!=="none"&&wiring?.bms)return canPorts[wiring.bms];
    if(usage==="detector"&&wiring?.ring)return ringTarget;
    return wiring?.can1||!wiring?.can2?canTargets[0]:canTargets[1];
  }
  function advance(s,runAll) {
    const r=getRun(s),w=s.model.workflow;
    for(let step=0;step<(runAll?100:1);step++){
      const exits=w.transitions.filter(e=>e.from===r.current);
      if(!exits.length){r.message="已到达终止状态";return;}
      const enabled=exits.filter(e=>e.guard==="任意"||e.guard===r.quality);
      const e=step===0?enabled.find(e=>e.event===r.event):enabled[0];
      if(!e){r.message="当前输入未满足转移条件";return;}
      r.current=e.to;r.time+=e.delayMs;r.visited.add(w.transitions.indexOf(e));
      r.trace.push({time:r.time,event:e.event,from:e.from,to:e.to,action:e.action});
      if(r.trace.length>250)r.trace.shift();
      r.event="";r.message="已完成一次状态转移";
      if(s.breaks.has(e.to)){r.message=`命中断点 · ${e.to}`;return;}
      if(!w.transitions.some(t=>t.from===e.to)){r.message="已到达终止状态";return;}
    }
    if(runAll)r.message="达到本轮 100 步仿真预算";
  }
  function simulatedReception(e,sequence=0){
    const values=e.fields.map((f,i)=>{
      if(!sequence)return 0;
      const [min,max]=signalBounds(f);
      const raw=min===-1&&max===0?-(sequence+i)%2:(sequence+i)%(Math.min(max,7)+1);
      return raw*f.scale;
    });
    return encodeSample(e,values);
  }
  function monitorProtocol(project,lang="zh-CN"){
    const raw=storedDraft(project);
    let published=publishedProtocols.get(project);
    if(!published||published.raw!==raw){
      const template=projects[project];
      const endpoints=readSavedDraft(raw,template.key)?.model.endpoints??seed(template).endpoints;
      const signature=JSON.stringify(endpoints);
      if(published?.signature===signature)published.raw=raw;
      else{
        published={raw,signature,endpoints,revision:(published?.revision??0)+1,snapshots:new Map()};
        publishedProtocols.set(project,published);
      }
    }
    if(!published.snapshots.has(lang)){
      const codec=Object.freeze({decode:(e,bytes)=>decodeSample(e,bytes,lang),
        name:endpoint=>displayMessage(endpoint,lang),signalName:signal=>displaySignal(signal,lang),
        sample:simulatedReception,range:signalByteRange});
      published.snapshots.set(lang,{revision:published.revision,endpoints:published.endpoints,codec});
    }
    return published.snapshots.get(lang);
  }
  const mutating=new Set(["params","source","save","endpoint","addEnd","deleteEnd","fieldApply","deleteField","byteApply","byteClear","checksumApply","nodeApply","addNode","deleteNode","addEdge","deleteEdge","edgeApply"]);
  function bind(page,ctx){
    const host=document.querySelector(`[data-studio="${page}"]`);
    if(!host||host.dataset.bound==="yes")return;
    host.dataset.bound="yes";
    const s=getSession(ctx.project);
    const input=key=>host.querySelector(`[data-f="${key}"]`)?.value??"";
    const refresh=()=>ctx.refresh();
    const notify=(msg)=>ctx.notify(msg);
    const mark=msg=>{s.checks=msg;s.error=false;};
    function action(which,key){
      const w=s.model.workflow,e=s.model.endpoints[s.end];
      if(mutating.has(which)&&!ctx.canEdit)throw Error("当前角色只允许查看草稿");
      if(mutating.has(which)&&s.stage>0&&s.stage<4)throw Error("请先确认或取消进行中的配置事务");
      if(which==="tab"){
        if(page==="config")s.cfgTab=key;
        if(page==="protocol")s.wireTab=key;
        if(page==="workflow")s.wfTab=key;
      }
      if(which==="pick"){
        if(page==="config")s.fieldGroup=key;
        if(page==="protocol"){s.end=+key;s.byte=0;s.bit=0;s.bytePanel="";s.codec=null;s.checks="";}
        if(page==="workflow")s.edge=+key;
      }
      if(which==="validate"){
        const parsed=parseSource(s.draftText??s.source);
        check(parsed.model,s.projectId);
        mark(`校验通过 · ${parsed.model.endpoints.length} 个端点、${parsed.model.workflow.states.length} 个状态，引用与范围均有效`);
      }
      if(which==="save"){
        if(s.draftText!==null)replaceSource(s,s.draftText);
        const saved=new Date().toISOString();
        try{localStorage.setItem(projectKey(ctx.project),JSON.stringify({saved,source:s.source}));}catch{throw Error("浏览器未能保存草稿，请从下发与发布页面导出副本");}
        const notice=page==="protocol"?"协议已保存并同步到设备监控。":"草稿已保存在此浏览器";
        s.saved=saved;s.dirty=false;mark(notice);ctx.audit("已保存工程草稿 · "+s.projectId);notify(page==="protocol"?notice:"工程草稿已保存");
      }
      if(which==="export"){ctx.saveFile(s.projectId+".review.json",reviewJson(s,ctx.project),"application/json");notify("已导出评审模型");}
      if(which==="source"){replaceSource(s,s.draftText??s.source);mark("JSONC 已同步到参数、协议和流程视图");}
      if(which==="discardSource"){s.draftText=null;mark("源码修改已撤销");}
      if(which==="params"){
        const p=s.model.parameters;
        let changed={};
        if(s.fieldGroup==="timing")changed={samplePeriodMs:+input("samplePeriodMs"),staleAfterMs:+input("staleAfterMs")};
        if(s.fieldGroup==="features")changed={smokeAlarm:input("smokeAlarm")==="true",assistance:input("assistance")==="true",smokePercent:+input("smokePercent")};
        patchSource(s,at(["parameters"],p,changed));notify("参数已应用到草稿");
      }
      if(which==="cancelTx"){
        if(!ctx.canDeploy)throw Error("当前角色缺少配置下发授权");
        s.stage=0;s.tx=null;writeJournal(ctx.project,s);ctx.audit("已取消模拟配置事务");mark("配置事务已取消");
      }
      if(which==="nextTx"){
        if(!ctx.canDeploy||ctx.maintenanceBusy||blocked(ctx.device))throw Error("当前权限或设备状态不满足模拟下发条件");
        if(s.draftText!==null)throw Error("请先应用 JSONC 修改");
        if(s.stage===4){s.stage=0;s.tx=null;}
        if(s.tx&&s.tx.target!==ctx.device.id)throw Error("请先完成当前设备事务");
        if(!s.tx){check(s.model,s.projectId);s.tx={id:"CFG-"+Date.now().toString(36).toUpperCase(),target:ctx.device.id};}
        s.stage++;
        if(s.stage===4){
          s.applied[ctx.device.id]=(s.applied[ctx.device.id]??0)+1;
          ctx.device.configGeneration=s.applied[ctx.device.id];
          ctx.device.appliedParameters={...s.model.parameters};
        }
        writeJournal(ctx.project,s);
        const phase=["","预检查完成","候选已暂存","已模拟激活","已确认结果"][s.stage];
        ctx.audit(`${s.tx.id} · ${s.tx.target} · ${phase}`);mark(phase);
      }
      if(which==="addEnd"){
        const preset=input("frameKind");
        const type=preset==="udp"?"UDP":preset==="rs485-detector"?"RS485":"CAN";
        const usage=preset==="can-bms"?"bms":type==="UDP"?"general":"detector";
        const id=freeId(usage==="general"?"endpoint":usage,s.model.endpoints.map(item=>item.id));
        const added=endpoint(id,type,initialTarget(ctx,type,usage),type==="UDP"?16000:0);
        if(type!=="UDP"){
          const name=framePresets.find(([key])=>key===preset)?.[1]??"通信报文";
          added.frame={label:`${window.PrototypeLocale?.translate(name,ctx.lang)??name} ${id.match(/\d+$/)[0]}`,usage,idFormat:"standard",fixedBytes:"",checksum:"none"};
          added.fields=[];
          if(usage==="bms")added.messageId=768;
          if(type==="RS485"){added.messageId=0;added.length=8;}
        }
        alterList(s,["endpoints"],0,added);
        s.frameKind=preset;s.end=0;s.byte=0;s.bit=0;s.bytePanel="";s.wireTab="layout";notify("已添加报文");
      }
      if(which==="deleteEnd"){alterList(s,["endpoints"],s.end);s.byte=0;s.bit=0;s.bytePanel="";notify("报文已从草稿移除");}
      if(which==="endpoint"){
        const type=input("type"),target=input("target"),serial=type==="RS485",can=type==="CAN";
        const rawId=input("messageId").trim();
        if(can&&!/^(?:\d+|0x[\da-f]+)$/i.test(rawId))throw Error("请输入十进制或 0x 十六进制 CAN ID。");
        const next={id:input("id").trim(),type,target,port:can||serial?0:+input("port"),direction:input("direction"),
          messageId:serial?0:Number(rawId),length:+input("length")};
        const frame={...frameOf(e),usage:input("usage")||"general",idFormat:input("idFormat")||"standard"};
        const label=input("messageLabel").trim(),labels=formLabels(input,"messageLabel");
        if(frame.label||label!==displayMessage(e))frame.label=label;
        if(frame.labels||Object.keys(labels).length)frame.labels=labels;
        const path=["endpoints",s.end],edits=at(path,e,next),additions=[];
        if(!can&&!serial){
          const binding=input("interfaceId");
          if(Object.hasOwn(e,"interfaceId"))edits.push([[...path,"interfaceId"],binding]);
          else additions.push([path,"interfaceId",binding]);
        }
        if(serial){
          const settings={baudRate:+input("baudRate"),dataBits:8,parity:input("parity"),stopBits:+input("stopBits")};
          const ports=s.model.serialPorts;
          if(ports?.[target])edits.push(...at(["serialPorts",target],ports[target],settings));
          else if(ports&&Object.keys(ports).length)additions.push([["serialPorts"],target,settings]);
          else if(ports)edits.push([["serialPorts"],{[target]:settings}]);
          else additions.push([[],"serialPorts",{[target]:settings}]);
        }
        saveFrame(s,e,frame,edits,additions);s.wireTab="layout";s.bytePanel="";notify("报文已应用到草稿");
      }
      if(which==="layoutUnit"){s.layoutUnit=key;s.bytePanel="";s.checks="";}
      if(which==="byte"){
        s.byte=+key;s.bit=0;s.bytePanel="";s.checks="";
        if(byteLayout(e)[s.byte].packed){
          const first=s.byte*8;
          s.bit=bitLayout(e).slice(first,first+8).findIndex(bit=>bit.kind==="signal");s.layoutUnit="bit";
        }
      }
      if(which==="bit"){s.byte=Math.floor(+key/8);s.bit=+key%8;s.bytePanel="";s.checks="";}
      if(which==="bitPage"){s.byte=+key;s.bit=0;s.bytePanel="";s.checks="";}
      if(which==="bytePanel"){s.bytePanel=key;s.checks="";}
      if(which==="byteApply"||which==="byteClear"){
        const frame=frameOf(e),fixed=fixedBytes(frame.fixedBytes),text=input("byteValue").trim();
        if(which==="byteApply"&&!/^[\da-f]{2}$/i.test(text))throw Error("请输入两位十六进制，例如 AA。");
        fixed[s.byte]=which==="byteApply"?parseInt(text,16):null;
        while(fixed.length&&fixed.at(-1)==null)fixed.pop();
        frame.fixedBytes=Array.from(fixed,value=>value==null?"??":hexSample([value])).join(" ");
        saveFrame(s,e,frame);s.bytePanel="";
      }
      if(which==="checksumApply"){
        const frame={...frameOf(e),checksum:input("checksum")};
        saveFrame(s,e,frame);
        if(frame.checksum!=="none"){s.byte=e.length-checksums[frame.checksum][1];s.bit=0;}
        s.bytePanel="";
      }
      if(which==="fieldApply"){
        const byte=selectedCell(e,s),path=["endpoints",s.end,"fields"],current=e.fields[byte.index];
        const byBit=s.layoutUnit==="bit";
        const next={id:input("signalId").trim(),label:input("signalLabel").trim(),type:byBit?current?.type??"uint32":input("signalType"),offset:+input("offset")-1,
          endian:input("endian"),scale:+input("scale"),unit:input("unit").trim()||"raw",
          ...(byBit?{bitOffset:Number(input("bitOffset")||NaN),bitLength:+input("bitLength"),signed:input("signed")==="signed"}:{})};
        if(!next.label)throw Error("请输入信号名称。");
        const labels=formLabels(input,"signalLabel");
        if(current?.labels||Object.keys(labels).length)next.labels=labels;
        if(current&&!current.label&&next.label===displaySignal(current))delete next.label;
        if(current){
          const signalPath=[...path,byte.index],edits=[],additions=[];
          for(const [name,value] of Object.entries(next)){
            if(Object.hasOwn(current,name)){if(current[name]!==value)edits.push([[...signalPath,name],value]);}
            else additions.push([signalPath,name,value]);
          }
          patchSource(s,edits,additions);
        }else alterList(s,path,0,next);
        s.byte=next.offset;s.bit=next.bitOffset??0;s.bytePanel="";notify("字段已应用到草稿");
      }
      if(which==="deleteField"){alterList(s,["endpoints",s.end,"fields"],selectedCell(e,s).index);s.bytePanel="";notify("字段已移除");}
      if(which==="encode"||which==="decode"){codec(s,which,input);s.checks="";}
      if(which==="node"){s.node=+key;if(s.wfTab==="sim")s.wfTab="graph";}
      if(which==="addNode"){
        alterList(s,["workflow","states"],0,{id:freeId("STATE",w.states.map(n=>n.id)),name:"新状态"});
        s.node=0;notify("已添加状态");
      }
      if(which==="deleteNode"){
        const n=w.states[s.node];
        if(w.initial===n.id||w.transitions.some(e=>e.from===n.id||e.to===n.id))throw Error("请先移除关联转移并指定其他初始状态");
        alterList(s,["workflow","states"],s.node);s.breaks.delete(n.id);notify("状态已移除");
      }
      if(which==="nodeApply"){
        const node=w.states[s.node],id=input("id").trim();
        const edits=at(["workflow","states",s.node],node,{id,name:input("name").trim()});
        if(host.querySelector('[data-f="initial"]').checked&&w.initial!==id)edits.push([["workflow","initial"],id]);
        w.transitions.forEach((edge,i)=>{for(const k of ["from","to"])if(id!==node.id&&edge[k]===node.id)edits.push([["workflow","transitions",i,k],id]);});
        patchSource(s,edits);
        if(s.breaks.delete(node.id))s.breaks.add(id);
        notify("状态已应用到草稿");
      }
      if(which==="addEdge"){
        const i=w.states[s.node].id;
        alterList(s,["workflow","transitions"],0,{from:i,to:w.states[(s.node+1)%w.states.length].id,event:freeId("EVENT",w.transitions.map(e=>e.event)),guard:"任意",action:"记录事件",delayMs:0});
        s.edge=0;notify("已添加转移");
      }
      if(which==="deleteEdge"){alterList(s,["workflow","transitions"],s.edge);notify("转移已移除");}
      if(which==="edgeApply"){
        const next={from:input("from"),to:input("to"),event:input("event").trim(),guard:input("guard"),action:input("action").trim(),delayMs:+input("delayMs")};
        patchSource(s,at(["workflow","transitions",s.edge],w.transitions[s.edge],next));notify("转移已应用到草稿");
      }
      if(which==="resetRun"){s.run=null;getRun(s);}
      if(which==="run"||which==="step"){const r=getRun(s);r.event=input("event");r.quality=input("quality");advance(s,which==="run");}
      refresh();
    }
    function activate(target){
      const {st,key}=target.dataset;
      const previousGrid=host.querySelector(".st-frame-grid,.st-bit-wrap"),scroll=previousGrid?.scrollTop;
      try{
        action(st,key);
        const live=document.querySelector(`[data-studio="${page}"]`);
        if(page==="protocol"&&["layoutUnit","bit","bitPage","byte","bytePanel","byteApply","byteClear","checksumApply","fieldApply","deleteField"].includes(st)){
          const grid=live?.querySelector(".st-frame-grid,.st-bit-wrap");
          if(grid?.className===previousGrid?.className&&st!=="bitPage"&&scroll!==undefined)grid.scrollTop=scroll;
          if(st==="bytePanel"&&key!=="checksum")live?.querySelector('.st-frame-inspector input:not([disabled])')?.focus({preventScroll:true});
          else if(st==="bytePanel")live?.querySelector('[data-f="checksum"]')?.focus({preventScroll:true});
          else grid?.querySelector(`[data-key="${s.layoutUnit==="bit"?s.byte*8+s.bit:s.byte}"]`)?.focus({preventScroll:true});
        }
      }
      catch(err){s.checks=err.message;s.error=true;notify(err.message);
        let result=host.querySelector("[data-st-error]");
        if(!result){result=document.createElement("p");result.dataset.stError="";result.className="st-message problem";result.setAttribute("role","alert");host.querySelector(".st-meta").after(result);}
        result.textContent=window.PrototypeLocale?.translate(err.message,ctx.lang)??err.message;
      }
    }
    host.addEventListener("click",ev=>{const t=ev.target.closest("[data-st]");if(t&&!t.disabled)activate(t);});
    host.addEventListener("keydown",ev=>{if((ev.key==="Enter"||ev.key===" ")&&ev.target.matches("g[data-st]")){ev.preventDefault();activate(ev.target);}});
    host.addEventListener("input",ev=>{
      if(ev.target.matches("[data-source]")&&ctx.canEdit){
        s.draftText=ev.target.value===s.source?null:ev.target.value;
        host.querySelector('[data-st="discardSource"]').disabled=s.draftText===null;
        const badge=host.querySelector(".st-tags .st-pill");badge.textContent=hasDraft(s)?"有未保存修改":s.saved?"已保存草稿":"模板基线";badge.classList.toggle("amber",hasDraft(s));
      }
      if(ev.target.matches("[data-search]")){s.filter=ev.target.value;doFilter();}
    });
    host.addEventListener("change",ev=>{
      if(ev.target.matches("[data-break]")){const id=s.model.workflow.states[s.node].id;ev.target.checked?s.breaks.add(id):s.breaks.delete(id);refresh();}
      if(page==="protocol"&&ev.target.matches('[data-f="signalPreset"]')&&Object.hasOwn(signalPresets,ev.target.value)){
        const preset=signalPresets[ev.target.value];
        const [size,min]=fieldTypes[preset.type];
        const values={signalLabel:preset.label,signalType:preset.type,unit:preset.unit==="raw"?"":preset.unit,scale:preset.scale,
          bitLength:size*8,signed:min<0?"signed":"unsigned"};
        for(const [key,value] of Object.entries(values)){
          const control=host.querySelector(`[data-f="${key}"]`);
          if(control)control.value=value;
        }
      }
      if(page==="protocol"&&s.wireTab==="endpoint"&&ev.target.matches('[data-f="type"]')){
        const type=ev.target.value,e=s.model.endpoints[s.end];
        const usage=type==="CAN"?frameUsage(e):type==="RS485"&&frameUsage(e)!=="general"?"detector":"general";
        const target=type===e.type?e.target:initialTarget(ctx,type,usage);
        const panel=host.querySelector('[data-transport-fields]');
        panel.innerHTML=transportFields(s,{...e,type,target,port:e.port||16000,frame:{...frameOf(e),usage}},"",ctx);
        host.querySelector('[data-f="length"]').max=maxPayload(type);
        window.PrototypeLocale?.apply(panel,ctx.lang);
      }
      if(page==="protocol"&&s.wireTab==="endpoint"&&ev.target.matches('[data-f="usage"]')&&input("type")==="CAN"){
        const target=host.querySelector('[data-f="target"]'),usage=input("usage"),current=target.value;
        const targets=usage==="detector"?[...canTargets,ringTarget]:canTargets;
        target.innerHTML=options(targets,targets.includes(current)?current:initialTarget(ctx,"CAN",usage));
      }
      if(page==="protocol"&&ev.target.matches('[data-f="target"]')&&input("type")==="RS485"){
        const panel=host.querySelector('[data-serial-fields]');
        panel.innerHTML=serialFields(s,ev.target.value,"");
        window.PrototypeLocale?.apply(panel,ctx.lang);
      }
      if(page==="workflow"&&s.wfTab==="sim"&&ev.target.matches('[data-f="quality"]')){const r=getRun(s);r.quality=ev.target.value;r.event="";refresh();}
      if(page==="workflow"&&s.wfTab==="sim"&&ev.target.matches('[data-f="event"]'))getRun(s).event=ev.target.value;
    });
    function doFilter(){
      const rows=[...host.querySelectorAll("[data-find]")];if(!rows.length)return;
      const q=s.filter.trim().toLowerCase();
      rows.forEach(row=>row.hidden=!row.dataset.find.toLowerCase().includes(q));
      host.querySelector("[data-none]").hidden=rows.some(row=>!row.hidden);
    }
    doFilter();
  }
  window.PrototypeStudio={
    render,bind,monitorProtocol,
    openProtocol(project){getSession(project).wireTab="layout";},
    workflowEvents(project){
      const events=new Map();
      for(const transition of getSession(project).model.workflow.transitions){
        if(!events.has(transition.event))events.set(transition.event,transition.action);
      }
      return [...events].map(([id,label])=>({id,label:label||id}));
    },
    legacyEthernetAddresses(project){
      const session=getSession(project);
      if(!session.saved)return null;
      const {maintenanceAddress,businessAddress}=session.model.parameters;
      return {lan8720a:maintenanceAddress,w5500:businessAddress};
    },
    decodeSample,encodeSample,signalByteRange,
    projectFeatures(project){
      const {smokeAlarm,assistance}=getSession(project).model.parameters;
      return {smokeAlarm,assistance};
    },
    openProjectFeatures(project){
      const session=getSession(project);
      session.cfgTab='form';session.fieldGroup='features';
    },
    hasActiveTransaction(project,deviceId){
      const s=getSession(project);
      return !!s&&s.stage>0&&s.stage<4&&(!deviceId||s.tx.target===deviceId);
    },
    hasUnsavedDraft(project){const s=sessions.get(project);return !!s&&hasDraft(s);}
  };
})();
