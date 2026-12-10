'use strict';
const pages={
  operations:['运行监控','pulse','',''],
  overview:['运行总览','grid','operations','查看当前编组的设备、告警与保护资源。'],
  monitor:['设备监控','pulse','operations','查看控制板身份、实时信号与数据质量。'],
  alarms:['告警中心','bell','operations','查看活动告警，追踪设备与处理状态。'],
  engineering:['工程配置','sliders','',''],
  config:['参数配置','sliders','engineering','编辑项目参数和 JSONC 草稿，预览模拟配置事务。'],
  protocol:['协议设计','network','engineering',''],
  workflow:['流程设计','flow','engineering','编辑业务状态与转移，在本地运行仿真。'],
  projects:['项目选择','folder','engineering',''],
  'project-review':['版本比对','folder','engineering','使用同一个左基准工况比较两份内置交接包。'],
  'project-handoff':['工程交接','folder','engineering','从交接包另存独立项目。此处仅为离线模拟。'],
  maintenance:['维护工具','settings','',''],
  controls:['控制与气瓶','bottle','maintenance','查看控制条件，登记换瓶并追踪维护记录。'],
  upgrade:['固件升级','up','maintenance',''],
  logs:['日志与审计','log','maintenance','按设备和事件检索运行记录与操作轨迹。'],
  terminal:['调试工具','terminal','maintenance',''],
  settings:['设置','settings','',''],
  'settings-accounts':['账号','user','settings',''],
  'settings-license':['许可证','key','settings',''],
  'settings-templates':['项目模板','folder','settings',''],
  'settings-general':['通用','sliders','settings',''],
  'settings-about':['关于','help','settings',''],
  help:['帮助','help','','查找操作手册、字段说明与故障排查。'],
  login:['登录','user','','']
};
const helpKeys={engineering:'config_jsonc_workflow',config:'config_jsonc_workflow',workflow:'config_jsonc_workflow',protocol:'config_jsonc_workflow',maintenance:'control_bottles',controls:'control_bottles',upgrade:'upgrade_recovery',logs:'logs_audit',terminal:'terminal_can_proxy','settings-license':'activation','settings-accounts':'admin_recovery','settings-about':'version_compat_notices',settings:'language_help',login:'activation',alarms:'troubleshooting_errors'};
const sidebarSections=['operations','engineering','maintenance'];
const childrenOf=parent=>Object.keys(pages).filter(page=>pages[page][2]===parent);
const settingsSections=childrenOf('settings');
const servicePages=[...sidebarSections,'settings',...settingsSections,'login','help'];
const legacyReviewPages={admin:'settings',access:'settings'};
const sidebar=document.querySelector('#sidebar'),topbar=document.querySelector('#topbar'),content=document.querySelector('#content'),dialog=document.querySelector('#dialog');
state.lang=window.PrototypeLocale?.languages?.[prefs.lang]?prefs.lang:'zh-CN';
const systemTheme=window.matchMedia('(prefers-color-scheme: dark)');
let modalSubmit=null,timerToast=null;
function translate(root){window.PrototypeLocale?.apply(root,state.lang);}
function notify(message){const box=document.querySelector('#toast');box.textContent=window.PrototypeLocale?.translate(String(message),state.lang)||message;box.classList.add('shown');clearTimeout(timerToast);timerToast=setTimeout(()=>box.classList.remove('shown'),3200);}
function syncTheme(){
  document.documentElement.dataset.theme=state.theme==='system'?(systemTheme.matches?'dark':'light'):state.theme;
}
systemTheme.addEventListener('change',syncTheme);
function saveAppearance({theme=state.theme,lang=state.lang}){
  if(!Object.hasOwn(themeOptions,theme)||!Object.hasOwn(window.PrototypeLocale.languages,lang)||!savePrefs({theme,lang}))return false;
  state.theme=theme;state.lang=lang;
  return true;
}
function setAccess(){
  const user=window.PrototypeAccounts.current();
  if(state.role!==user?.role||!user)window.PrototypeDebug.release(true);
  state.role=user?.role||null;state.signedIn=Boolean(user);
  state.licensed=window.PrototypeOfflineFiles.licenseStatus().licensed;
  if(!state.signedIn||!state.licensed){
    for(const f of Object.values(state.fleets)){
      for(const j of f.jobs)if(firmwareUploadStages.includes(j.stage))j.stage='paused';
    }
    if(dialog.open)dialog.close();
    persist();
    if(!pageAvailable(state.page))return go(accessLanding(),true);
  }
  render();
}
function context(){
  const device=dev();
  const wiring=device?controllerWiring(device):null;
  const interfaces=wiring?controllerInterfaces(wiring,project(),device.number):[];
  return {project:state.project,template:projectTemplates[project().template],device,wiring,interfaces,detectorCount:wiring?attachedDetectors(wiring).length:0,maintenanceBusy:device&&(hasUpdate(device)||hasFire(device)),role:state.role,signedIn:state.signedIn,licensed:state.licensed,canEdit:permitted('edit'),canDeploy:permitted('deploy'),refresh:render,notify,audit:addEvent,saveFile,go,setAccess,helpTopic:state.helpTopic,theme:state.theme,lang:state.lang,themeOptions,saveAppearance,icon,
    childLinks:()=>childrenOf(state.page).filter(pageAvailable).map(page=>({page,label:pages[page][0],glyph:pages[page][1]}))};
}
function debugContext(){
  const ctx=context();
  return {...ctx,canDiagnose:permitted('diagnose'),maintenanceBusy:ctx.maintenanceBusy||ctx.device&&hasConfig(ctx.device)};
}
function unlocked(){return state.licensed&&state.signedIn&&!!window.PrototypeAccounts.current();}
function accessLanding(){return state.licensed?'login':'settings-license';}
function pageAvailable(name){
  return unlocked()||['login','help','settings','settings-accounts','settings-license','settings-general','settings-about'].includes(name);
}
function openHeaderMenu(){return topbar.querySelector('.profile-menu[open],.project-menu[open]');}
function go(name,replace=false){
  if(name==='admin')name='settings';
  if(name==='access')name=unlocked()?'settings':accessLanding();
  if(!Object.hasOwn(pages,name))name='overview';
  const menu=openHeaderMenu();
  if(menu)menu.open=false;
  if(!pageAvailable(name)){name=accessLanding();if(window.PrototypeAccounts.initialized())notify(state.licensed?'请先登录':'请激活模拟许可');}
  if(name!=='terminal'&&state.page==='terminal')window.PrototypeDebug.leave();
  if(name!=='monitor')delete state.tab.monitorSimulated;
  if(name==='help'&&state.page!=='help')state.helpTopic=helpKeys[state.page]||'monitor_time';
  if(dialog.open)dialog.close();
  state.page=name;document.body.classList.remove('mobile-nav');
  if(location.hash!=='#'+name)history[replace?'replaceState':'pushState'](null,'','#'+name);
  render();content.scrollTop=0;
}
function brand(){
  return `<svg class="brand-mark" width="33" height="35" viewBox="0 0 36 38" aria-hidden="true"><defs><linearGradient id="brandblue" x1="0" x2="1" y2="1"><stop stop-color="#3d86e4"/><stop offset="1" stop-color="#1657ac"/></linearGradient></defs><path d="M18 1.5 33.4 7v11.2c0 8.1-6.2 14.2-15.4 18.2C8.8 32.4 2.6 26.3 2.6 18.2V7Z" fill="url(#brandblue)"/><path d="m18.6 6.5 1.9 8.5 3.2-2.6c2 3.8 3.6 7.5 1.4 11.6-1.2 2.3-3.2 3.8-5.2 4.6 1.2-2 .8-4.4-.7-6.6l-1-2.3c-.7 2.4-3.6 4.4-3.4 7.6-3.4-1.8-5.4-5-4.5-8.9.7-3 3-5.1 4.5-7.1l.6 4c1.9-2.6 3.3-5.8 3.2-8.8Z" fill="#fff"/></svg>`;
}
function profileControl(){
  const actor=window.PrototypeAccounts.current();
  if(!actor)return `<button class="profile profile-login" data-profile="login"><span class="avatar">${icon('user',15)}</span><span>登录</span></button>`;
  const id=esc(actor.id);
  const item=(target,glyph,label)=>`<button data-profile="${target}">${icon(glyph,16)}<span>${label}</span></button>`;
  return `<details class="profile-menu"><summary class="profile" title="${id}" aria-controls="profile-actions">
    <span class="avatar avatar-initial" aria-hidden="true">${esc(actor.id[0].toUpperCase())}</span>
    <span class="profile-identity"><strong data-no-i18n>${id}</strong><small>${roles[actor.role]}</small></span>${icon('expand',12)}
    </summary><div id="profile-actions" class="profile-actions">
    ${item('switch','user','切换账号')}
    ${item('accounts','settings','账号设置')}
    ${item('signout','signout','退出登录')}</div></details>`;
}
function projectEntries(){
  return Object.entries(projects).sort(([a,x],[b,y])=>Number(b===state.project)-Number(a===state.project)||(y.createdAt||0)-(x.createdAt||0));
}
function projectControl(){
  const name=(id,p)=>`<span${Object.hasOwn(projectTemplates,id)?'':' data-no-i18n'}>${esc(p.name)}</span>`;
  const projectRows=projectEntries().map(([id,p])=>{
    const current=id===state.project;
    return `<button type="button" data-action="quick-project:${esc(id)}"${current?' aria-current="true"':''}>${icon('folder',16)}${name(id,p)}${current?icon('check',16):''}</button>`;
  }).join('');
  return `<details class="project-menu"><summary class="project-select" aria-label="快速切换项目" title="${esc(project().name)}" aria-controls="project-actions">
    ${icon('folder',16)}${name(state.project,project())}${icon('expand',13)}</summary>
    <div id="project-actions" class="project-actions"><p>切换项目</p><div class="project-switch-list">${projectRows}</div>
    <button class="project-menu-link" type="button" data-go="projects">${icon('grid',16)}<span>项目选择</span>${icon('chevron',14)}</button></div></details>`;
}
let previousHeader='';
function renderShell(){
  const al=unlocked()?alarms().filter(a=>!a.ack).length:0;
  const header=`<button class="icon-btn menu-toggle" data-action="menu" aria-label="切换导航">${icon('menu')}</button><button class="brand" data-go="overview" aria-label="FireSystem 运行总览">${brand()}<strong>FireSystem</strong></button><span class="brand-sep"></span><span class="product-name">轨道消防上位机 · 离线原型</span><div class="top-spacer"></div>
    ${unlocked()?projectControl():''}
    <button class="icon-btn header-review" data-action="review" title="评审记录" aria-label="评审记录">${icon('review',17)}<span>评审记录</span></button><button class="icon-btn" data-action="search" title="页面搜索 (Ctrl+K)" aria-label="页面搜索">${icon('search',18)}</button><span class="brand-sep right"></span>
    ${profileControl()}`;
  if(header!==previousHeader){topbar.innerHTML=header;previousHeader=header;}
  const navLink=(id)=>{
    const [label,glyph]=pages[id];
    const active=state.page===id||id==='settings'&&settingsSections.includes(state.page);
    return `<button class="nav-item ${active?'active':''}" data-go="${id}" ${active?'aria-current="page"':''} title="${label}">${icon(glyph,18)}<span>${label}</span>${id==='alarms'&&al?`<small class="nav-count">${al}</small>`:''}</button>`;
  };
  const sectionGroup=id=>`<section class="nav-group"><h2><button type="button" class="nav-group-link" data-go="${id}"${state.page===id?' aria-current="page"':''}>${pages[id][0]}</button></h2>
    ${childrenOf(id).map(navLink).join('')}</section>`;
  sidebar.innerHTML=`<div class="nav-content">${unlocked()?sidebarSections.map(sectionGroup).join(''):state.signedIn?'':`<section class="nav-group"><h2>工作站</h2>${navLink('login')}</section>`}</div>
    <div class="nav-bottom">${navLink('settings')}${navLink('help')}<div class="env-footer"><span class="sim-mark">${icon('layer',16)}</span><div><b>本地仿真</b><small>SIMULATION</small></div><i></i></div></div>`;
  syncTheme();document.documentElement.lang=state.lang;
  document.body.classList.toggle('compact',state.compact);
}
function render(){
  const page=state.page,[label,,section,description]=pages[page];
  const title=page==='login'&&state.signedIn?'切换账号':label;
  document.title=window.PrototypeLocale.translate(title,state.lang)+' · FireSystem';
  const savedScroll=content.scrollTop;renderShell();
  const needsController=['monitor','controls','upgrade','terminal'].includes(page)&&!dev();
  if(page==='terminal'&&needsController)window.PrototypeDebug.leave();
  const headingActions=page==='overview'?`<span class="refresh-age">${icon('clock',14)}<span id="fresh-time">${localTime(state.lastRefresh)}</span></span>${actionBtn('刷新数据','refresh','refresh',true)}`:page==='monitor'&&!needsController? actionBtn('模拟工况','scenario','sliders')+actionBtn('刷新数据','refresh','refresh'):page==='projects'&&permitted('edit')?actionBtn('新建项目','new-project','plus',true):['config','protocol','workflow','terminal'].includes(page)?targetSelect():'';
  const parent=section?`<button type="button" class="crumb-link" data-go="${section}">${pages[section][0]}</button>`:'';
  const breadcrumbHome=unlocked()?'overview':accessLanding();
  const subtitle=page==='overview'?`<span${Object.hasOwn(projectTemplates,state.project)?'':' data-no-i18n'}>${esc(project().name)}</span><span class="middle-dot">·</span>${localTime(Date.now(),true)}<span class="middle-dot">·</span>模拟数据`:description;
  content.innerHTML=`<div class="canvas"><div class="crumb"><button class="crumb-link" data-go="${breadcrumbHome}">FireSystem</button>${icon('chevron',11)}${parent?parent+icon('chevron',11):''}<b aria-current="page">${title}</b></div>
  <div class="page-head"><div><div class="title-line"><h1>${title}</h1>${page==='overview'?`<span class="live-tag"><i></i>监控中</span>`:''}</div>${subtitle?`<p>${subtitle}</p>`:''}</div><div class="head-actions">${headingActions}</div></div>
  <div id="page-body">${needsController?card('控制器',empty('当前项目未配置控制器。'),withNav('projects','项目选择')):pageViews[page]?pageViews[page]():page==='workflow'?window.PrototypeGraphRewire.layout(window.PrototypeStudio.render(page,context())):['config','protocol'].includes(page)?window.PrototypeStudio.render(page,context()):window.PrototypeService.render(page,context())}</div></div>`;
  if(['config','protocol','workflow'].includes(page))window.PrototypeStudio.bind(page,context());
  if(page==='workflow')window.PrototypeGraphRewire.bind(content,context());
  if(page==='terminal'&&!needsController)window.PrototypeDebug.bind(debugContext());
  if(page==='project-review')window.PrototypeScenarioCompare.bind(content);
  if(page==='project-handoff')window.PrototypeHandoffCopy.bind(content);
  if(!needsController&&servicePages.includes(page))window.PrototypeService.bind(page,context());
  if(page==='settings-license'&&state.signedIn&&!state.licensed){
    const ownJobs=fleet().jobs.filter(j=>j.owner===state.role&&j.submittedBy===currentActor());
    if(ownJobs.length)document.querySelector('#page-body').insertAdjacentHTML('beforeend',taskSummary('授权到期前的升级事务',ownJobs));
  }
  translate(topbar);translate(sidebar);translate(content);
  content.scrollTop=savedScroll;
}
function showDialog(title,body,onSubmit=null,submitLabel='确认',wide=false){
  if(dialog.open)dialog.close();
  modalSubmit=onSubmit;dialog.className=wide?'wide':'';
  document.querySelector('#dialog-body').innerHTML=`<form id="local-form"><div class="modal-head"><h2 id="modal-title">${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="关闭">${icon('close',18)}</button></div><div class="modal-content">${body}</div><div class="modal-foot"><button type="button" class="btn" data-close>${onSubmit?'取消':'关闭'}</button>${onSubmit?`<button type="submit" class="btn primary">${esc(submitLabel)}</button>`:''}</div></form>`;
  dialog.setAttribute('aria-labelledby','modal-title');translate(dialog);dialog.showModal();
}
function reviewDialog(){
  const list=state.review.filter(n=>(legacyReviewPages[n.page]||n.page)===state.page&&n.project===state.project);
  const notes=list.length?`<ol class="review-notes">${list.map(n=>`<li><small>${localTime(n.time,true)} ${localTime(n.time)}</small><p data-no-i18n>${esc(n.note)}</p></li>`).join('')}</ol>`:'';
  showDialog('页面评审',`<div class="review-context">${icon('review',19)}<strong>${pages[state.page][0]}</strong><span>${esc(project().name)}</span></div>${notes}<label class="field">修改意见<textarea required maxlength="2000" name="note" rows="4" placeholder="记录希望调整的字段、布局或操作步骤"></textarea></label><div class="toolbar">${actionBtn('导出全部意见（'+state.review.length+'）','export-notes','down',false,state.review.length?'':'尚无意见')}</div>`,data=>{
    const value=data.get('note').trim();if(!value){notify('请填写修改意见');return false;}
    const nextNotes=[...state.review,{page:state.page,project:state.project,time:Date.now(),note:value}];
    if(!storeValue('notes',nextNotes)){notify('浏览器无法保存意见，请检查存储权限');return false;}
    state.review=nextNotes;notify('评审意见已保存');return true;
  },'保存意见');
}
function searchDialog(){
  const list=q=>{
    const query=q.toLowerCase();
    const results=Object.entries(pages).filter(([id])=>pageAvailable(id)).map(([id,[title,glyph,parent]])=>
      ({id,title,glyph,section:pages[parent]?.[0]||''}));
    return results.filter(({id,title,section})=>[id,title,section, ...[title,section].map(text=>window.PrototypeLocale.translate(text,state.lang))]
      .join(' ').toLowerCase().includes(query)).map(({id,title,glyph,section})=>
      `<button type="button" class="search-result" data-go="${id}">${icon(glyph,17)}<strong>${title}</strong>${section?`<span>${section}</span>`:''}</button>`).join('')||empty('未找到页面');
  };
  showDialog('搜索页面',`<label class="searchbox">${icon('search',16)}<input autofocus placeholder="输入页面名称" id="page-search"></label><div id="search-results">${list('')}</div>`);
  document.querySelector('#page-search').oninput=e=>{const r=document.querySelector('#search-results');r.innerHTML=list(e.target.value);translate(r);};
}
function showAlarm(id){
  const a=alarms().find(a=>a.id===id);if(!a)return;
  showDialog(a.title,kv([['设备',a.d.id+' · '+a.d.location],['错误码',a.code],['状态',a.ack?'已确认':'待确认'],['处置',a.detail]])+(a.ack?'':note('确认表示已查看此记录，告警将随故障条件解除。')),!a.ack&&permitted('ack')?()=>{
    fleet().acks[id]=true;addEvent('已确认告警 · '+a.title,a.d.id,'info','审计',a.code);render();notify('已记录确认');return true;
  }:null,'确认已查看');
}
function cmdDialog(cmd){
  const d=dev(),block=commandBlock(d,cmd);if(block)return notify(block);
  const readonly=cmd==='self';
  showDialog(commands[cmd],kv([['目标设备',d.id+' · '+d.location],['当前状态',statusNames[d.status]],['操作模式',readonly?'只读诊断':'本地控制仿真']])+(readonly?'':`<label class="field">操作原因<input required name="reason" maxlength="100" placeholder="填写本次模拟操作的原因"></label>`),data=>{
    const recheck=commandBlock(d,cmd);if(recheck){notify(recheck);return false;}
    if(cmd==='start')d.running=true;if(cmd==='stop')d.running=false;if(cmd==='bypass')d.bypassed=true;if(cmd==='unbypass')d.bypassed=false;
    const id=stamp('OP');addEvent(readonly?'只读自检通过':commands[cmd]+'已完成（模拟）',d.id,'good',readonly?'诊断':'控制',id+' · '+(data.get('reason')||'身份、通信与反馈检查完成'));render();notify(readonly?'自检通过，已写入诊断记录':'模拟操作已记录');return true;
  },readonly?'运行自检':'确认模拟操作');
}
function bottleDialog(n){
  const d=dev(),b=d.bottles.find(v=>v.number===Number(n)),g=b.generation,blocked=bottleBlock(d);if(blocked)return notify(blocked);
  if(b.state!=='maintenance'){
    showDialog('进入换瓶维护',kv([['目标',d.id+' · 气瓶 '+(b.number===1?'A':'B')],['旧瓶编号',b.serial],['当前代次','G'+g]])+note('进入维护后，目标通道退出可用资源集合。','warn'),()=>{
      if(bottleBlock(d)||b.generation!==g){notify('设备状态已变化');return false;}
      b.before=b.state;b.state='maintenance';addEvent('开始换瓶维护',d.id,'warn','维护',b.serial+' · G'+g);render();setTimeout(()=>bottleDialog(n),0);return true;
    },'开始维护');return;
  }
  showDialog('登记新瓶',kv([['设备 / 通道',d.id+' / '+(n==1?'A':'B')],['旧瓶',b.serial],['自动检查','模拟设备空闲，通道输出已关闭']])+`<label class="field">新瓶编号<input name="serial" required maxlength="40" placeholder="输入与旧瓶不同的编号"></label><label class="field">更换原因<input name="reason" required maxlength="120"></label><label class="check-label"><input type="checkbox" required>已模拟完成更换，并复核压力与动作反馈</label>`,data=>{
    const serial=data.get('serial').trim(),reason=data.get('reason').trim();
    if(!serial||!reason||d.bottles.some(other=>other.serial===serial)){notify('请填写不同的新瓶编号和更换原因');return false;}
    if(bottleBlock(d)||b.generation!==g||b.state!=='maintenance'){notify('状态或气瓶代次已变化，提交已停止');return false;}
    const old=b.serial;b.generation++;b.serial=serial;b.state='ready';b.last='未喷放';delete b.before;
    if(d.status==='warn'&&d.bottles.every(x=>x.state==='ready'))d.status='online';delete fleet().acks[d.id+'-BOTTLE_USED'];
    addEvent('换瓶登记完成',d.id,'good','维护',`${old} → ${serial} · G${g} → G${b.generation} · ${reason}`);render();notify('新代次气瓶已可用');return true;
  },'确认换瓶');
}
function createJob(){
  const d=dev();
  const packageId=firmwareSampleId();
  const pkg=selectedFirmwarePackage();
  const policy=firmwarePolicy();
  const reason=firmwareStartBlock(d,pkg,packageId,policy);
  if(reason){notify(reason);return;}
  const version='v'+d.firmware+' → v'+pkg.version;
  const summary=[['目标设备',d.id+' · '+d.location],['版本',version]];
  if(permitted('configureUpdate'))summary.push(['升级策略',firmwareStrategies[policy.strategy].name]);
  showDialog('确认维护窗口',kv(summary)+`<label class="check-label"><input type="checkbox" required>已确认本次模拟维护窗口</label>`,()=>{
    const currentPolicy=firmwarePolicy();
    if(Object.keys(policy).some(key=>policy[key]!==currentPolicy[key])){
      notify('升级策略已变更，请重新开始。');return false;
    }
    const block=firmwareStartBlock(d,pkg,packageId,currentPolicy);
    if(block){notify(block);return false;}
    if(selectedFirmwarePackage()!==pkg){notify('固件选择已变更，请重新开始。');return false;}
    const job={id:stamp('FW'),device:d.id,packageId,imageHash:firmwareVerification(pkg,packageId).imageHash,strategy:policy.strategy,
      autoRetry:policy.autoRetry,simFault:permitted('configureUpdate')?state.tab.firmwareFault||'none':'none',
      owner:state.role,submittedBy:currentActor(),stage:'upload',progress:0};
    if(pkg.source)job.package=pkg;
    delete d.firmwareBackup;
    fleet().jobs.unshift(job);state.tab.firmwareJob=job.id;
    addEvent('已建立模拟升级任务',d.id,'info','升级',job.id+' · '+version);
    render();return true;
  },'开始上传');
}
function editFirmwareSource(){
  if(!permitted('update'))return;
  showDialog('修改 GitHub 来源',
    `<label class="field">GitHub 仓库或发布页<input name="repository" required value="${esc(firmwareRepository())}" placeholder="owner/repo"></label>`,
    data=>{
      if(!permitted('update'))return false;
      const repo=normalizeFirmwareRepository(data.get('repository'));
      if(!repo){notify('请输入 GitHub 仓库名或公开发布页地址。');return false;}
      if(!storeValue(firmwareRepositoryStore,repo)){notify('无法保存固件来源。');return false;}
      void loadFirmwareCatalog();
      return true;
    },'保存');
}
function jobAction(action,id){
  const j=fleet().jobs.find(j=>j.id===id),d=fleet().devices.find(d=>d.id===j?.device);if(!j||!d||!permitted('update'))return;
  const act=()=>{
    if(!permitted('update'))return false;
    const block=action==='install'?firmwareInstallBlock(d,j):upgradeBlock(d);
    if(!['pause','cancel'].includes(action)&&block){notify(block);return false;}
    if(action==='cancel'&&['ready','paused'].includes(j.stage)){
      if(d.firmwareBackup?.jobId===j.id)delete d.firmwareBackup;
      firmwareTransition(d,j,'failed');
    }else if(action==='pause'&&['upload','retry'].includes(j.stage)){
      firmwareTransition(d,j,'paused');
    }else if(action==='resume'&&j.stage==='paused'){
      firmwareResume(d,j);
    }else if(action==='install'&&(j.stage==='ready'||j.stage==='staged'&&d.firmwareBackup?.jobId===j.id&&!hasUpdate(d))){
      if(j.stage==='staged')j.strategy='test';
      firmwareTransition(d,j,'reboot');
    }else if(action==='health'&&j.stage==='trial'){
      firmwareConfirm(d,j);
    }else if(action==='rollback'&&j.stage==='trial'){
      delete d.firmwareBackup;
      firmwareTransition(d,j,'rollback');
    }else return false;
    render();return true;
  };
  if(action==='install')showDialog('安装模拟固件',kv([['设备',d.id],['事务',j.id],['目标版本','v'+firmwarePackageFor(j).version],['影响','模拟安装与试启动期间，控制服务暂时中断。']]),act,'确认安装');else act();
}
function eraseFirmwareBackup(){
  if(!permitted('configureUpdate'))return;
  const device=dev();
  const backup=device.firmwareBackup;
  if(!backup||hasUpdate(device)||upgradeBlock(device))return;
  showDialog('清除备用固件',kv([['目标设备',device.id],['备用固件','v'+backup.version]])+
    '<p class="muted">清除后，设备将无法再安装这一备用镜像。</p>',()=>{
      if(!permitted('configureUpdate')||device.firmwareBackup!==backup||hasUpdate(device)||upgradeBlock(device))return false;
      delete device.firmwareBackup;
      addEvent('已清除备用固件',device.id,'info','升级','v'+backup.version);
      render();return true;
    },'确认清除');
}
const projectBusyMessage='请先处理进行中的设备事务，再切换项目';
function projectSwitchBlocked(id=state.project){
  const snapshot=fleetFor(id);
  return snapshot.jobs.some(firmwareJobActive)||snapshot.devices.some(d=>d.running||d.bottles.some(b=>b.state==='maintenance'))||window.PrototypeStudio.hasActiveTransaction(id);
}
function activateProject(id,page,event){
  if(projectSwitchBlocked()){notify(projectBusyMessage);return false;}
  if(!savePrefs({project:id})){notify('无法保存当前项目。');return false;}
  if(state.page==='terminal')window.PrototypeDebug.release();
  state.project=id;state.selected=1;state.filters={};state.tab={};
  addEvent(event,'工作站','info','审计',project().name);
  go(page);
  return true;
}
function switchProject(id,page='overview'){
  if(!Object.hasOwn(projects,id))return;
  const openFeatures=()=>{if(page==='config')window.PrototypeStudio.openProjectFeatures(id);};
  if(id===state.project){openFeatures();return go(page);}
  if(projectSwitchBlocked())return notify(projectBusyMessage);
  showDialog('切换项目',kv([['当前项目',project().name],['目标项目',projects[id].name],['本地草稿','保留在原项目中']]),
    ()=>{openFeatures();return activateProject(id,page,'已切换至'+projects[id].name);},'切换项目');
}
function newProjectDialog(){
  if(!permitted('edit'))return;
  const options=Object.entries(projectTemplates).map(([id,template])=>[id,template.name]);
  showDialog('新建项目',`<label class="field">项目名称<input name="name" required autofocus maxlength="60"></label>
    <label class="field">项目模板<select name="template" required>${selOptions(options,project().template)}</select></label>
    <p class="project-form-error" role="alert" hidden></p>`,data=>{
    if(!permitted('edit'))return false;
    const error=message=>{
      const status=dialog.querySelector('.project-form-error');
      status.hidden=false;status.textContent=window.PrototypeLocale.translate(message,state.lang);
      return false;
    };
    const name=String(data.get('name')||'').trim(),template=data.get('template');
    if(!name||name.length>60)return error('请输入项目名称。');
    if(!Object.hasOwn(projectTemplates,template))return error('请选择项目模板。');
    readLocalProjects();
    if(Object.values(projects).some(row=>row.name.toLowerCase()===name.toLowerCase()))return error('项目名称已存在。');
    const id='prj-'+crypto.randomUUID(),createdAt=Date.now();
    if(!storeValue(projectRecordPrefix+id,{name,template,createdAt}))return error('无法保存新项目。');
    projects[id]={...projectTemplates[template],name,key:'sim.'+id,createdAt};
    if(projectSwitchBlocked()){
      go('projects');notify('项目已创建，当前事务结束后可切换。');
    }else if(activateProject(id,'engineering','项目已创建')){
      notify('项目已创建');
    }else{
      go('projects');
    }
    return true;
  },'创建项目');
}
function scenarioDialog(){
  const d=dev();
  if(!d)return;
  const choices=[['online','正常在线'],['stale','探测器数据过期'],['offline','维护网络断开'],['fire','自动火警成立']];
  if(hasFire(d))choices.push(['clear','模拟解除火警']);
  if(controllerWiring(d).ring)choices.push(d.canRingBroken?['ring-restore','恢复 CAN 环路']:['ring-break','模拟 CAN 环路断开']);
  showDialog('模拟设备工况',`<p class="muted">切换 ${esc(d.id)} 的模拟输入，检查总览、告警与操作联锁。</p><label class="field">工况<select name="scenario">${selOptions(choices,d.status==='warn'?'online':d.status)}</select></label>`,data=>{
    const next=data.get('scenario');
    if(!choices.some(([key])=>key===next))return false;
    if(next==='ring-break'||next==='ring-restore'){
      if(!fleet().devices.includes(d)||!controllerWiring(d).ring)return false;
      d.canRingBroken=next==='ring-break';
      delete fleet().acks[d.id+'-CAN_RING_BREAK'];
      addEvent(d.canRingBroken?'CAN 环路断开':'CAN 环路已恢复',d.id,d.canRingBroken?'warn':'info','通信',d.canRingBroken?'CAN1 与 CAN2 分段接收探测器数据。':'CAN1 与 CAN2 共用环路探测器。');
      render();return true;
    }
    const previous=alarms().filter(a=>a.d===d);
    d.fireActive=next==='fire'||(hasFire(d)&&next!=='clear');
    const previousLink=['stale','offline'].includes(d.status)?d.status:'online';
    const link=next==='clear'?previousLink:next==='fire'?'online':next;
    d.status=link==='online'?(d.fireActive?'fire':d.bottles.some(b=>b.state!=='ready')?'warn':'online'):link;
    const ids=new Set(alarms().map(a=>a.id));for(const a of previous)if(!ids.has(a.id))delete fleet().acks[a.id];
    if(!available(d)||!liveDevice(d))for(const j of fleet().jobs)if(j.device===d.id&&firmwareUploadStages.includes(j.stage))firmwareTransition(d,j,'paused','工况变化，升级许可已撤回');
    addEvent('模拟工况 · '+statusNames[d.status],d.id,d.status==='fire'?'fire':d.status==='offline'?'error':d.status==='stale'?'warn':'info','运行');
    render();notify('模拟设备工况已更新');return true;
  },'应用工况');
}
function showEvent(id){
  const e=fleet().events.find(e=>e.id===id);if(e)showDialog(e.title,kv([['设备',e.device],['时间',localTime(e.time,true)+' '+localTime(e.time)],['等级',severityNames[e.level]],['类别',e.type],['详情',e.detail],['记录 ID',e.id],['操作人',e.actor||'模拟设备']]));
}
function currentActor(){return window.PrototypeService.actorId(state.role);}
function discoverDevices(){
  const devices=fleet().devices.filter(d=>d.status!=='offline');
  state.lastRefresh=Date.now();
  showDialog('发现设备',table(['设备编号','位置','维护地址','运行状态'],devices.map(d=>`<tr><td><button type="button" class="text-btn" data-device="${d.number}">${d.id}</button></td><td>${d.location}</td><td class="mono">${d.ip}</td><td>${statusChip(d)}</td></tr>`).join('')),null,'',true);
}
function dispatch(action){
  const [key,a,b,c]=action.split(':');
  if(key==='review')return reviewDialog();if(key==='search')return searchDialog();
  if(key==='menu'){if(innerWidth<=760)document.body.classList.toggle('mobile-nav');else{state.compact=!state.compact;render();}return;}
  if(key==='export-notes'){saveFile('FireSystem-页面评审.json',JSON.stringify(state.review.map(n=>({...n,page:pages[legacyReviewPages[n.page]||n.page]?.[0]||n.page,project:projects[n.project]?.name||n.project,at:new Date(n.time).toISOString()})),null,2),'application/json');return;}
  if(!unlocked())return go(accessLanding());
  if(key==='refresh'){state.lastRefresh=Date.now();render();notify('模拟快照已刷新');}
  else if(key==='scenario')scenarioDialog();
  else if(key==='discover')discoverDevices();
  else if(key==='open-alarms')go('alarms');
  else if(key==='open-bottles'){state.tab.controls='bottles';go('controls');}
  else if(key==='online-devices'||key==='open-sensors'){state.tab.monitor=key==='open-sensors'?'live':'identity';go('monitor');}
  else if(key==='alarm')showAlarm(a);else if(key==='bottle')bottleDialog(a);else if(key==='cmd')cmdDialog(a);
  else if(key==='project')switchProject(a,'engineering');else if(key==='new-project')newProjectDialog();else if(key==='edit-topology')topologyEditor(a,Number(b),c);else if(key==='new-job')createJob();else if(key==='job')jobAction(a,b);
  else if(key==='quick-project'&&Object.hasOwn(projects,a)){
    if(a!==state.project)activateProject(a,state.page,'已切换至'+projects[a].name);
    const picker=topbar.querySelector('.project-menu');
    if(picker){picker.open=false;picker.querySelector('summary').focus({preventScroll:true});}
  }
  else if(key==='open-live-monitor'){
    state.tab.monitor='live';
    go('monitor');
  }
  else if((key==='simulate-io-readings'||key==='test-io-gesture')&&state.page==='monitor'&&state.tab.monitor==='io'){
    const device=dev();
    if(!device||!liveDevice(device))return;
    if(key==='simulate-io-readings')simulateIoReadings(device);
    else testIoGesture(device,a,b);
    render();
    content.querySelector('[data-action="'+CSS.escape(action)+'"]')?.focus({preventScroll:true});
  }
  else if(key==='monitor-simulation'&&state.page==='monitor'){
    const ctx=context();
    if(!ctx.device)return;
    if(state.tab.monitorSimulated===ctx.device.id)delete state.tab.monitorSimulated;
    else{
      if(['offline','stale'].includes(ctx.device.status)||!protocolMonitorRows(ctx).length)return;
      state.tab.monitorSimulated=ctx.device.id;
      tickProtocolMonitor(ctx);
    }
    render();
    content.querySelector('[data-action="monitor-simulation"]')?.focus({preventScroll:true});
  }
  else if(key==='open-protocol'){
    window.PrototypeStudio.openProtocol(state.project);
    go('protocol');
  }
  else if(key==='project-features'&&permitted('edit'))switchProject(a,'config');
  else if(key==='overview-controller'){
    const device=fleet().devices.find(d=>d.number===Number(a));
    if(device){state.selected=device.number;render();content.querySelector(`[data-action="overview-controller:${device.number}"]`)?.focus({preventScroll:true});}
  }
  else if(key==='firmware-source')switchFirmwareSource(a);
  else if(key==='firmware-refresh')void loadFirmwareCatalog();
  else if(key==='firmware-edit-source')editFirmwareSource();
  else if(key==='firmware-download')void downloadGitHubFirmware();
  else if(key==='firmware-import-downloaded')openFirmwareFilePicker('github');
  else if(key==='firmware-browse')openFirmwareFilePicker('local');
  else if(key==='firmware-erase')eraseFirmwareBackup();
  else if(key==='firmware-job'){
    const job=fleet().jobs.find(row=>row.id===a);
    const device=job&&fleet().devices.find(row=>row.id===job.device);
    if(!device)return;
    state.selected=device.number;state.tab.firmwareJob=job.id;
    render();document.querySelector('#firmware-progress')?.scrollIntoView({block:'start'});
  }
  else if(key==='export-logs'&&permitted('export')){const entries=filteredLogs();saveFile('FireSystem-模拟日志.json',JSON.stringify({project:project().key,simulation:true,entries},null,2),'application/json');addEvent('已导出日志快照','工作站','info','审计',entries.length+' 条');render();notify('快照已导出');}
}
document.addEventListener('click',e=>{
  const menu=openHeaderMenu();
  if(menu&&!menu.contains(e.target))menu.open=false;
  const t=e.target.closest('button,a');if(!t)return;
  if(t.dataset.profile){
    if(menu)menu.open=false;
    window.PrototypeService.openAccount(t.dataset.profile,context());
  }
  else if(t.matches('[data-close]'))dialog.close();
  else if(t.dataset.go)go(t.dataset.go);
  else if(t.dataset.action)dispatch(t.dataset.action);
  else if(t.dataset.car){
    const car=Number(t.dataset.car);
    state.tab.overviewCar=car;
    const device=fleet().devices.find(d=>(d.number-1)%maxCars+1===car);
    if(device)state.selected=device.number;
    render();content.querySelector(`[data-car="${car}"]`)?.focus({preventScroll:true});
  }
  else if(t.dataset.device){selectTargetDevice(t.dataset.device);delete state.tab.overviewCar;state.tab.monitor='live';go('monitor');}
  else if(t.dataset.tabKey){state.tab[t.dataset.tabKey]=t.dataset.tab;render();}
  else if(t.dataset.event)showEvent(t.dataset.event);
});
document.addEventListener('focusin',e=>{
  const menu=openHeaderMenu();
  if(menu&&!menu.contains(e.target))menu.open=false;
});
function selectTargetDevice(number){
  if(state.selected!==Number(number)){
    if(state.page==='terminal')window.PrototypeDebug.release();
    delete state.tab.monitorSimulated;
    delete state.tab.monitorInterface;
  }
  state.selected=Number(number);
}
document.addEventListener('change',e=>{
  if(e.target.id==='target-device'){selectTargetDevice(e.target.value);delete state.tab.firmwareJob;render();document.querySelector('#target-device')?.focus({preventScroll:true});}
  else if(e.target.id==='firmware-package'){
    state.tab.firmwarePackage=e.target.value;
    render();document.querySelector('#firmware-package')?.focus({preventScroll:true});
  }
  else if(e.target.id==='firmware-local-file'){
    const file=e.target.files?.[0];
    e.target.value='';
    void selectLocalFirmware(file);
  }
  else if(e.target.id==='firmware-release-version'||e.target.id==='firmware-release-asset'){
    if(e.target.id==='firmware-release-version'){firmwareCatalog.release=Number(e.target.value);firmwareCatalog.asset=0;}
    else firmwareCatalog.asset=Number(e.target.value);
    resetGitHubFirmwareSelection();
    render();document.getElementById(e.target.id)?.focus({preventScroll:true});
  }
  else if(e.target.name==='firmware-strategy'&&permitted('configureUpdate')&&Object.hasOwn(firmwareStrategies,e.target.value)){
    if(!saveFirmwarePolicy({strategy:e.target.value}))notify('无法保存升级策略。');
    render();document.querySelector('[name="firmware-strategy"]:checked')?.focus({preventScroll:true});
  }
  else if(['firmware-higher-only','firmware-auto-retry'].includes(e.target.id)&&permitted('configureUpdate')){
    const setting=e.target.id==='firmware-higher-only'?'higherVersionOnly':'autoRetry';
    if(!saveFirmwarePolicy({[setting]:e.target.checked}))notify('无法保存升级策略。');
    render();document.getElementById(e.target.id)?.focus({preventScroll:true});
  }
  else if(e.target.id==='firmware-fault'&&permitted('configureUpdate')&&Object.hasOwn(firmwareFaults,e.target.value))state.tab.firmwareFault=e.target.value;
  else if(e.target.id==='monitor-interface'){state.tab.monitorInterface=e.target.value;refreshProtocolMonitor();}
  else if(e.target.dataset.filter){state.filters[e.target.dataset.filter]=e.target.value;render();}
});
content.addEventListener('toggle',event=>{
  const section=event.target;
  if(section.isConnected&&section.dataset.fwDetails)state.tab['firmware-'+section.dataset.fwDetails]=section.open;
},true);
document.addEventListener('input',e=>{
  if(e.target.id==='log-query'){state.filters.logQuery=e.target.value;const r=document.querySelector('#log-results');r.innerHTML=logRows();translate(r);}
});
dialog.addEventListener('submit',e=>{if(e.target.id!=='local-form')return;e.preventDefault();if(modalSubmit&&modalSubmit(new FormData(e.target))!==false&&dialog.open)dialog.close();});
document.addEventListener('keydown',e=>{
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();searchDialog();}
  if(e.key==='F1'){e.preventDefault();go('help');}
  if(e.key==='Escape'){
    document.body.classList.remove('mobile-nav');
    const menu=openHeaderMenu();
    if(menu){menu.open=false;menu.querySelector('summary').focus();}
    else if(!dialog.open&&state.page==='terminal'&&window.PrototypeDebug.exitExpanded())e.preventDefault();
  }
});
window.addEventListener('storage',event=>{
  if(event.key?.startsWith(reviewStorePrefix+topologyStore)){
    const id=event.key.slice((reviewStorePrefix+topologyStore).length);
    if(Object.hasOwn(projects,id)){
      topologyCache.delete(id);
      if(state.fleets[id])syncFleetTopology(id,state.fleets[id]);
      if(state.project===id||state.page==='projects')render();
    }
  }
  if(event.key?.startsWith(reviewStorePrefix+projectRecordPrefix)){
    readLocalProjects();
    if(state.page==='projects')render();
    else{renderShell();translate(topbar);}
  }
  if(event.key==='fire.review.v1.'+firmwarePolicyStore&&state.page==='upgrade')render();
  if(event.key==='fire.review.v1.'+firmwareRepositoryStore&&state.page==='upgrade'&&firmwareSource()==='github')void loadFirmwareCatalog();
  if(event.key===window.PrototypeOfflineFiles.key||event.key===null){
    if(state.licensed!==window.PrototypeOfflineFiles.licenseStatus().licensed)setAccess();
    else if(['settings-license','settings-accounts'].includes(state.page))render();
  }
  if(state.signedIn&&(event.key===window.PrototypeAccounts.key||event.key===null))setAccess();
});
window.addEventListener('hashchange',()=>go(location.hash.slice(1),true));
window.addEventListener('popstate',()=>go(location.hash.slice(1),true));
function tickProtocolMonitor(ctx){
  window.PrototypeReceive.simulatedMonitorTick(ctx,window.PrototypeStudio.monitorProtocol(ctx.project,ctx.lang));
}
let protocolMonitorFrame=0;
function scheduleProtocolMonitorRefresh(){
  if(protocolMonitorFrame)return;
  protocolMonitorFrame=requestAnimationFrame(()=>{
    protocolMonitorFrame=0;
    refreshProtocolMonitor();
  });
}
window.PrototypeReceive.subscribe(({project,deviceId})=>{
  if(state.page==='monitor'&&state.project===project&&dev()?.id===deviceId)scheduleProtocolMonitorRefresh();
});
function updateSamples(){
  if(state.licensed!==window.PrototypeOfflineFiles.licenseStatus().licensed)setAccess();
  if(document.hidden||!unlocked())return;
  state.tick++;state.lastRefresh=Date.now();
  let jobsChanged=false;
  for(const j of fleet().jobs.filter(j=>firmwareTimedStages.includes(j.stage))){
    const d=fleet().devices.find(x=>x.id===j.device);
    if(d&&firmwareTick(d,j))jobsChanged=true;
  }
  if(jobsChanged)persist();
  const fresh=document.querySelector('#fresh-time');if(fresh)fresh.textContent=localTime(state.lastRefresh);
  if(dialog.open)return;
  const focused=document.activeElement;
  if(state.page==='upgrade'&&jobsChanged){
    const action=content.contains(focused)?focused.dataset.action:'';
    const select=focused.id?.startsWith('firmware-')||focused.id==='target-device'?'#'+CSS.escape(focused.id):'';
    render();
    const focusSelector=select||(action?`[data-action="${CSS.escape(action)}"]`:'');
    if(focusSelector)content.querySelector(focusSelector)?.focus({preventScroll:true});
  }else if(state.page==='terminal')window.PrototypeDebug.tick(debugContext());
  else if(state.page==='monitor'){
    const ctx=context();
    if(ctx.device&&ctx.device.id===state.tab.monitorSimulated)tickProtocolMonitor(ctx);
    scheduleProtocolMonitorRefresh();
  }
}
setInterval(updateSamples,2400);
go(location.hash.slice(1)||'overview',true);
window.PrototypeAccounts.initialize().catch(error=>notify(error.message));
inspectFirmwarePackages().then(()=>{if(state.page==='upgrade')render();});
