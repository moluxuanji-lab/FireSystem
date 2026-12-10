const firmwareCapacity=384;
const firmwarePolicyStore='firmwarePolicy';
const firmwareStrategies={
  test:{name:'试运行升级',detail:'安装后进入试运行，检查设备后手动确认。'},
  permanent:{name:'永久升级',detail:'安装并通过状态检查后自动确认。'},
  upload:{name:'仅上传固件',detail:'校验后留在备用分区，暂不重启。'}
};
const firmwareFaults={none:'正常升级',network:'短暂断线（保留进度）',lost:'设备重启（会话丢失）',
  timeout:'持续通信超时',flash:'Flash 写入失败',checksum:'完整性校验失败'};
const stages={upload:'上传中',retry:'正在重试连接',verify:'正在校验完整性',paused:'已暂停',ready:'等待安装',
  staged:'备用固件已就绪',reboot:'重启中',reconnect:'等待重连',trial:'试运行待确认',finalcheck:'正在检查最终状态',
  done:'固件已确认',failed:'已取消',rollback:'已回滚',error:'升级失败'};
const firmwareStageDetail={
  upload:'正在向设备上传候选固件。',
  retry:'正在自动重试连接。',
  verify:'正在检查收到的固件摘要。',
  paused:'上传进度已保留。维护条件恢复后可继续上传。',
  ready:'候选固件已通过模拟完整性校验，可以安装。',
  staged:'固件已暂存，设备继续运行原版本。',
  reboot:'设备正在模拟重启并安装固件。',
  reconnect:'等待设备重连和版本回报。',
  finalcheck:'正在核对运行版本和设备健康状态。',
  trial:'请检查设备健康状态，再确认新固件。',
  done:'新固件已通过健康确认。',
  failed:'当前升级任务已取消。',
  rollback:'试运行结束，设备继续使用上一已确认版本。'
};
const firmwareUploadStages=['upload','retry','verify'];
const firmwareTimedStages=[...firmwareUploadStages,'reboot','reconnect','finalcheck'];
const firmwareActions={
  upload:[['pause','暂停上传','pause']],
  retry:[['pause','暂停上传','pause']],
  paused:[['resume','继续上传','play'],['cancel','取消任务','close']],
  ready:[['install','安装候选固件','up'],['cancel','取消任务','close']],
  trial:[['health','确认新固件','check'],['rollback','模拟试启动失败','refresh']]
};
function firmwareJobActive(job){return !['done','failed','rollback','error','staged'].includes(job.stage);}
function firmwareStrategy(job){return Object.hasOwn(firmwareStrategies,job?.strategy)?job.strategy:'test';}

function firmwarePolicy(){
  const saved=readStore(firmwarePolicyStore,{});
  return {strategy:firmwareStrategy(saved),higherVersionOnly:saved?.higherVersionOnly!==false,autoRetry:saved?.autoRetry!==false};
}
function saveFirmwarePolicy(change){
  if(!permitted('configureUpdate'))return false;
  return storeValue(firmwarePolicyStore,{...firmwarePolicy(),...change});
}
function upgradeBlock(device){
  if(!permitted('update'))return '需要升级维护权限';
  if(!available(device)||!liveDevice(device)||hasConfig(device)||device.bottles.some(b=>b.state==='maintenance')){
    return '需要设备在线、数据有效且维护空闲';
  }
  return '';
}
function firmwarePackageFor(job){
  return job.package||firmwarePackages[job.packageId]||firmwarePackages.release;
}
function firmwareVerification(pkg,packageId){return pkg&&(pkg.verification||firmwareChecks.get(packageId));}
function firmwarePackageCheck(device,pkg,packageId,policy=firmwarePolicy()){
  if(!pkg)return '请选择固件包';
  const verification=firmwareVerification(pkg,packageId)?.status;
  if(verification!=='valid')return firmwareSignatureStatus(verification);
  if(pkg.size>firmwareCapacity)return '固件包超过候选槽容量';
  if(!policy.higherVersionOnly)return '';
  const current=device.firmware.split('.').map(Number);
  const candidate=pkg.version.split('.').map(Number);
  const difference=candidate.map((part,i)=>part-current[i]).find(part=>part!==0)||0;
  return difference<=0?'目标版本须高于当前版本':'';
}
function firmwareSignatureStatus(status){
  return {valid:'签名有效',invalid:'签名无效',unavailable:'验签不可用',unsigned:'未识别受信签名',wrongBoard:'固件板型不匹配'}[status]||'正在验证签名';
}
function firmwareStartBlock(device,pkg,packageId,policy=firmwarePolicy()){
  return upgradeBlock(device)||(hasUpdate(device)?'已有进行中的升级':'')||firmwarePackageCheck(device,pkg,packageId,policy);
}
function firmwareInstallBlock(device,job){
  return upgradeBlock(device)||firmwarePackageCheck(device,firmwarePackageFor(job),job.packageId||'release');
}
function firmwareImage(job){
  return {version:firmwarePackageFor(job).version,imageHash:job.imageHash,jobId:job.id};
}
function firmwareTransition(device,job,stage,reason=''){
  job.stage=stage;
  job.reason=reason;
  addEvent('升级 · '+stages[stage],device.id,stage==='error'?'error':stage==='done'?'good':stage==='paused'?'warn':'info',
    '升级',reason?job.id+' · '+reason:job.id);
}
function firmwareConfirm(device,job){
  const target=firmwareImage(job);
  device.firmwareBackup={version:device.firmware,imageHash:device.firmwareHash,confirmed:true};
  device.firmware=target.version;
  device.firmwareHash=target.imageHash;
  firmwareTransition(device,job,'done');
}
function firmwareResume(device,job){
  const restarting=job.restartUpload;
  if(restarting)job.progress=0;
  delete job.restartUpload;
  firmwareTransition(device,job,'upload',restarting?'上传会话已丢失，重新上传。':'');
}
function firmwareTick(device,job){
  if(upgradeBlock(device)){
    if(!firmwareUploadStages.includes(job.stage))return false;
    firmwareTransition(device,job,'paused','维护条件变化，上传已暂停');return true;
  }
  switch(job.stage){
    case 'upload':{
      job.progress=Math.min(100,job.progress+10);
      const fault=job.simFault;
      if(job.progress>=50&&!job.faultTriggered&&['network','lost','timeout','flash'].includes(fault)){
        job.faultTriggered=true;
        if(fault==='flash')firmwareTransition(device,job,'error',firmwareFaults.flash);
        else {
          job.restartUpload=fault==='lost';
          firmwareTransition(device,job,job.autoRetry?'retry':'paused',firmwareFaults[fault]);
        }
      }else if(job.progress===100)firmwareTransition(device,job,'verify');
      break;
    }
    case 'retry':
      job.retryCount=(job.retryCount||0)+1;
      addEvent('自动重试',device.id,'info','升级',job.id+' · '+job.retryCount+' / 3');
      if(job.simFault!=='timeout')firmwareResume(device,job);
      else if(job.retryCount>=3)firmwareTransition(device,job,'paused','自动重试次数已耗尽');
      break;
    case 'verify':
      if(job.simFault==='checksum')firmwareTransition(device,job,'error',firmwareFaults.checksum);
      else {
        device.firmwareBackup=firmwareImage(job);
        firmwareTransition(device,job,firmwareStrategy(job)==='upload'?'staged':'ready','固件上传并校验完成');
      }
      break;
    case 'reboot':
      firmwareTransition(device,job,'reconnect');
      break;
    case 'reconnect':
      firmwareTransition(device,job,firmwareStrategy(job)==='permanent'?'finalcheck':'trial');
      break;
    case 'finalcheck':
      firmwareConfirm(device,job);
      break;
    default:return false;
  }
  return true;
}
function firmwareStageChip(job){
  const tone={done:'good',staged:'good',paused:'warn',retry:'warn',trial:'warn',rollback:'warn',error:'fire',failed:'idle'}[job.stage]||'info';
  return chip(stages[job.stage],tone);
}
function firmwareProgress(label,value,max=100,tone=''){
  return `<progress class="fw-meter ${tone}" aria-label="${esc(label)}" value="${value}" max="${max}"></progress>`;
}
function firmwareDeviceImages(device,active){
  const confirmed={version:device.firmware,imageHash:device.firmwareHash,confirmed:true};
  if(['trial','finalcheck'].includes(active?.stage))return {running:firmwareImage(active),backup:confirmed};
  const hasCandidate=['ready','reboot','reconnect'].includes(active?.stage);
  return {running:confirmed,backup:device.firmwareBackup||(hasCandidate?firmwareImage(active):null)};
}
function firmwareDetails(key,title,body){
  return `<details class="fw-details" data-fw-details="${key}"${state.tab['firmware-'+key]?' open':''}><summary>${title}</summary>${body}</details>`;
}
function firmwareImageSlot(index,label,image,status,pending,permanent){
  // Older backup records without a job ID represent the previous confirmed image.
  const flags={active:index===0&&!!image,confirmed:!!image&&(image.confirmed??!image.jobId),
    pending,permanent,bootable:!!image};
  return `<div class="fw-image" data-fw-slot="${index}"><h3><span class="fw-slot-id">Slot ${index}</span><span>${label}</span></h3>
    <strong class="mono">${image?'v'+esc(image.version):'—'}</strong><p class="muted">${image?status:'无有效镜像'}</p>
    <dl class="fw-flags">${Object.entries(flags).map(([flag,value])=>`<div data-fw-flag="${flag}">
      <dt class="mono">${flag}</dt><dd class="${value?'fw-flag-on':''}">${value?'是':'否'}</dd></div>`).join('')}</dl></div>`;
}
function firmwareDevice(device,active,images){
  const phase=active?.stage;
  const targetOptions=fleet().devices.map(item=>[item.number,item.id+' · '+item.location]);
  const runningState=['trial','finalcheck'].includes(phase)?stages[phase]:'固件已确认';
  const pending=!!images.backup&&['reboot','reconnect'].includes(phase);
  const backupState=phase==='trial'?'用于回滚':phase==='ready'||pending?'等待安装':'备用镜像';
  const imageSlots=firmwareImageSlot(0,'运行固件',images.running,runningState,false,false)+
    firmwareImageSlot(1,'备用固件',images.backup,backupState,pending,pending&&firmwareStrategy(active)==='permanent');
  return `<section class="card fw-device"><div class="fw-device-heading">
    <span class="fw-device-icon">${icon('board',24)}</span>
    <div class="fw-controller"><h2>FireSystem 控制器</h2><div class="fw-controller-status"><span class="muted mono">${esc(device.ip)}</span>${['reboot','reconnect'].includes(phase)?firmwareStageChip(active):statusChip(device)}</div></div>
    <label class="fw-input-label fw-device-picker">目标设备<select id="target-device">${selOptions(targetOptions,device.number)}</select></label>
    </div><dl class="fw-device-versions">
    <div><dt>当前固件版本</dt><dd class="mono">v${esc(images.running.version)}</dd></div>
    <div><dt>固件状态</dt><dd>${active?firmwareStageChip(active):chip('固件已确认','good')}</dd>
    ${phase==='trial'?`<p class="muted">可回滚至 v${esc(images.backup.version)}</p>`:''}</div>
    </dl>
    ${firmwareDetails('images','固件镜像详情',`<div class="fw-image-grid">${imageSlots}</div>`)}
    </section>`;
}
function firmwareStrategyOptions(policy){
  if(!permitted('configureUpdate'))return '';
  return `<fieldset class="fw-strategies"><legend>升级策略</legend>${Object.entries(firmwareStrategies).map(([id,strategy])=>
    `<label class="fw-strategy"><input type="radio" name="firmware-strategy" value="${id}"${id===policy.strategy?' checked':''}>
    <span><strong>${strategy.name}</strong><small>${strategy.detail}</small></span></label>`).join('')}
    <label class="check-label fw-version-policy"><input type="checkbox" id="firmware-higher-only"${policy.higherVersionOnly?' checked':''}>仅允许升级到更高版本</label>
    </fieldset>`;
}
function firmwareSourcePicker(){
  const source=firmwareSource();
  const tabs=`<div class="tabs fw-source-tabs" aria-label="固件来源">${Object.entries(firmwareSourceTypes).map(([id,label])=>
    `<button type="button" data-action="firmware-source:${id}" aria-pressed="${id===source}">${label}</button>`).join('')}</div>`;
  const options=Object.entries(firmwarePackages).map(([id,entry])=>[id,`KZB-F407 · v${entry.version} · ${entry.size} KiB`]);
  let controls;
  if(source==='sample'){
    controls=`<label class="fw-input-label">选择固件包<select id="firmware-package">
      ${selOptions([['','选择模拟固件包'],...options],state.tab.firmwarePackage||'')}</select></label>`;
  }else if(source==='github'){
    const repo=firmwareRepository();
    const releases=firmwareCatalog.repo===repo?firmwareCatalog.rows:[];
    const release=releases[firmwareCatalog.release];
    const asset=release?.assets[firmwareCatalog.asset];
    const busy=firmwareFileBusy();
    const canUpdate=permitted('update');
    const direct=canUpdate&&firmwareAssetEndpoint();
    const manual=asset?`<div class="fw-source-actions">
      <a class="btn ${direct?'':'primary'}" href="${esc(asset.url)}" target="_blank" rel="noopener noreferrer">${icon('down',16)}下载文件</a>
      ${actionBtn('导入已下载文件','firmware-import-downloaded','folder',false,canUpdate?(busy?firmwareFileStatus:''):'需要升级维护权限')}
    </div>`:'';
    const download=direct?`<div class="fw-source-actions">
      ${actionBtn('下载并校验','firmware-download','down',true,busy?firmwareFileStatus:'')}
    </div>${firmwareFileStatus&&!busy?manual:''}`:manual;
    const info=firmwareCatalog.loading?'正在查询 GitHub 发布…':firmwareCatalog.error||
      (!releases.length?'未找到 .bin 或 .hex 发布附件。':'');
    controls=`<div class="fw-line fw-source-repo">
      <span class="muted">离线原型 · 不打开真实发布页</span>
      <div class="fw-source-actions">${actionBtn('刷新版本','firmware-refresh','refresh',false,firmwareCatalog.loading?'正在查询 GitHub 发布…':'')}
        ${permitted('update')?actionBtn('修改来源','firmware-edit-source','settings'):''}</div></div>
      ${info?`<p class="muted" role="status">${esc(info)}</p>`:''}
      ${asset?`<div class="fw-release-selects">
        <label class="fw-input-label">发布版本<select id="firmware-release-version">${selOptions(releases.map((item,i)=>[i,item.tag]),firmwareCatalog.release)}</select></label>
        <label class="fw-input-label">固件附件<select id="firmware-release-asset">${selOptions(release.assets.map((item,i)=>[i,item.name]),firmwareCatalog.asset)}</select></label>
      </div>${download}`:''}`;
  }else{
    controls=`<div class="fw-line">${actionBtn('浏览文件','firmware-browse','folder',false,permitted('update')?'':'需要升级维护权限')}<span class="muted">.bin / .hex</span></div>`;
  }
  const fileStatus=source!=='sample'&&firmwareFileStatus?`<p class="muted" role="status">${esc(firmwareFileStatus)}</p>`:'';
  return tabs+controls+fileStatus;
}
function firmwarePreparation(device,pkg,packageId){
  const policy=firmwarePolicy();
  const problem=firmwarePackageCheck(device,pkg,packageId,policy);
  const deviceProblem=upgradeBlock(device);
  const busy=hasUpdate(device);
  const overCapacity=pkg&&pkg.size>firmwareCapacity;
  const signature=firmwareVerification(pkg,packageId)?.status;
  const occupied=pkg?.size||0;
  const command=actionBtn('开始上传','new-job','up',true,firmwareStartBlock(device,pkg,packageId,policy));
  return card('固件包与预检',`<div class="fw-pane">
    ${firmwareSourcePicker()}
    ${pkg?.name?`<strong class="fw-file-name" data-no-i18n>${esc(pkg.name)}</strong>`:''}
    ${pkg?`<dl class="fw-package-meta">
      <div><dt>目标版本</dt><dd class="mono">${pkg.version?'v'+esc(pkg.version):'—'}</dd></div>
      <div><dt>适用板型</dt><dd class="mono">${esc(pkg.source?pkg.board||'—':'KZB-F407')}</dd></div>
      <div><dt>签名算法</dt><dd class="mono">${esc(pkg.source?pkg.algorithm||'—':firmwareSignatureAlgorithm)}</dd></div>
      <div><dt>签名校验</dt><dd>${chip(firmwareSignatureStatus(signature),signature==='valid'?'good':signature?'fire':'idle')}</dd></div>
    </dl>`:''}
    <div class="fw-capacity"><div class="fw-line"><strong>候选槽容量</strong><span class="muted">${Number(occupied.toFixed(1))} / ${firmwareCapacity} KiB</span></div>
      ${firmwareProgress('候选槽容量',Math.min(occupied,firmwareCapacity),firmwareCapacity,overCapacity?'error':'')}
    </div>
    <ul class="fw-checks">
      <li><span>版本与容量</span>${chip(problem||'预检通过',problem?(pkg?'warn':'idle'):'good')}</li>
      <li><span>设备维护条件</span>${chip(deviceProblem||'预检通过',deviceProblem?'warn':'good')}</li>
      ${busy?`<li><span>设备事务</span>${chip('已有进行中的升级','info')}</li>`:''}
    </ul>${firmwareStrategyOptions(policy)}</div>
    <div class="card-foot fw-card-foot">${command}</div>`);
}
function firmwareTimeline(job){
  const activeStage=job?.stage;
  const strategy=job?firmwareStrategy(job):firmwarePolicy().strategy;
  const steps=['维护预检','上传候选固件','完整性校验'];
  if(strategy!=='upload')steps.push('确认安装','重启并安装','重连与版本验证',strategy==='test'?'试运行与确认':'检查最终状态');
  const current={upload:1,retry:1,paused:1,verify:2,ready:3,staged:3,reboot:4,reconnect:5,trial:6,finalcheck:6,
    done:7,rollback:6,error:job?.progress===100?2:1,failed:job?.progress===100?3:1}[activeStage]??-1;
  const stepStatus=steps.map((label,index)=>{
    let text='等待',tone='';
    if(index<current){text='已完成';tone='complete';}
    if(index===current){
      text=({paused:'已暂停',retry:'正在重试连接',ready:'待安装',trial:'待确认',rollback:'已回滚',failed:'已取消',error:'升级失败'})[activeStage]||'进行中';
      tone=['paused','retry','rollback','failed','error'].includes(activeStage)?'attention':'current';
    }
    return `<li class="${tone}"${tone==='current'?' aria-current="step"':''}><span class="fw-step-dot">${tone==='complete'?icon('check',12):''}</span><strong>${label}</strong><small>${text}</small></li>`;
  });
  return `<ol class="fw-steps">${stepStatus.join('')}</ol>`;
}
function firmwareJobActions(device,job){
  const staged=job.stage==='staged'&&device.firmwareBackup?.jobId===job.id&&!hasUpdate(device);
  const actions=staged?[['install','试运行安装','up']]:(firmwareActions[job.stage]||[]);
  return actions.map(([command,label,glyph],index)=>{
    let block='需要升级维护权限';
    if(permitted('update')){
      if(command==='install')block=firmwareInstallBlock(device,job);
      else block=['cancel','pause'].includes(command)?'':upgradeBlock(device);
    }
    return actionBtn(label,`job:${command}:${job.id}`,glyph,index===0,block);
  }).join('');
}
function firmwareProgressPanel(device,job){
  const progress=job?.progress||0;
  const pkg=job&&firmwarePackageFor(job);
  const offset=pkg?Math.floor(pkg.size*progress/100):0;
  const actions=job?firmwareJobActions(device,job):'';
  return card('升级进度',`<div class="fw-pane" id="firmware-progress">
    <div class="fw-line fw-progress-heading">
      <div>${job?firmwareStageChip(job):chip('等待升级','idle')}${pkg?`<p class="muted mono">${esc(job.id)} · v${pkg.version}</p>`:''}
      ${job&&permitted('configureUpdate')?`<p class="muted">${firmwareStrategies[firmwareStrategy(job)].name}</p>`:''}</div>
      <strong class="fw-progress-value mono">${progress}%</strong>
    </div>
    ${firmwareProgress('固件上传进度',progress)}
    <div class="fw-line muted"><span>固件上传进度</span><span>${pkg?`${progress===100?Number(pkg.size.toFixed(1)):offset} / ${Number(pkg.size.toFixed(1))} KiB`:'—'}</span></div>
    ${firmwareTimeline(job)}
    ${job?`<p class="fw-stage-note">${esc(job.reason||firmwareStageDetail[job.stage]||stages[job.stage])}</p>`:''}
    ${job?.retryCount?`<p class="muted"><span>自动重试</span> ${job.retryCount} / 3</p>`:''}
    </div>${actions?`<div class="card-foot fw-card-foot">${actions}</div>`:''}`);
}
function firmwareQueue(jobs,selected){
  if(!jobs.length)return empty('队列为空，选择设备后可演练升级');
  const rows=jobs.map(job=>`<tr class="${job===selected?'fw-job-selected':''}">
    <td><strong class="mono">${esc(job.device)}</strong><small class="cell-sub mono">${esc(job.id)}</small></td>
    <td class="mono">v${firmwarePackageFor(job).version}</td><td>${firmwareStageChip(job)}</td>
    <td>${job.progress}%</td>
    <td>${job===selected?'<span class="muted">当前查看</span>':withNavFirmwareJob(job)}</td></tr>`);
  return table(['设备 / 事务','目标版本','阶段','上传进度','操作'],rows.join(''));
}
function withNavFirmwareJob(job){
  return `<button type="button" class="text-btn" data-action="firmware-job:${esc(job.id)}">查看进度${icon('chevron',14)}</button>`;
}
function firmwareHashDetails(pkg,packageId,images){
  const verification=firmwareVerification(pkg,packageId);
  const hashes=[['固件包 SHA-256',verification?.fileHash],['运行镜像 SHA-256',images.running.imageHash],['备用镜像 SHA-256',images.backup?.imageHash]];
  return `<section class="card fw-fold-card">${firmwareDetails('hashes','SHA-256 完整性详情',
    `<dl class="fw-digests">${hashes.map(([label,hash])=>`<div><dt>${label}</dt><dd><code>${esc(hash||'—')}</code></dd></div>`).join('')}</dl>
     <p class="muted">固件包摘要包含签名，镜像摘要仅计算镜像内容。</p>`)}</section>`;
}
function firmwareAdvanced(device){
  if(!permitted('configureUpdate'))return '';
  const backup=device.firmwareBackup;
  const busy=hasUpdate(device);
  const eraseBlock=(!backup?'无有效镜像':'')||(busy?'已有进行中的升级':'')||upgradeBlock(device);
  return `<section class="card fw-fold-card">${firmwareDetails('advanced','高级维护',`<div class="fw-advanced">
    <label class="check-label"><input type="checkbox" id="firmware-auto-retry"${firmwarePolicy().autoRetry?' checked':''}>通信异常时自动重试（最多 3 次）</label>
    <label class="fw-input-label">异常场景模拟<select id="firmware-fault">${selOptions(Object.entries(firmwareFaults),state.tab.firmwareFault||'none')}</select></label>
    <div class="fw-line"><div><strong>备用固件管理</strong><p class="muted">${backup?'v'+esc(backup.version):'无有效镜像'}</p></div>
      ${actionBtn('清除备用固件','firmware-erase','close',false,eraseBlock)}</div>
    </div>`)}</section>`;
}
pageViews.upgrade=function(){
  const device=dev();
  const jobs=fleet().jobs;
  const active=jobs.find(job=>job.device===device.id&&firmwareJobActive(job));
  const selected=jobs.find(job=>job.device===device.id&&job.id===state.tab.firmwareJob)||
    active||jobs.find(job=>job.device===device.id);
  const packageId=firmwareSampleId();
  const pkg=selectedFirmwarePackage();
  const images=firmwareDeviceImages(device,active);
  const events=fleet().events.filter(event=>event.device===device.id&&event.type==='升级').slice(0,6);
  return `<div class="fw-workspace">${firmwareDevice(device,active,images)}
    <div class="fw-columns">${firmwarePreparation(device,pkg,packageId)}${firmwareProgressPanel(device,selected)}</div>
    ${firmwareHashDetails(pkg,packageId,images)}${firmwareAdvanced(device)}
    ${card('逐设备升级队列',firmwareQueue(jobs,selected))}${card('升级日志',eventList(events),withNav('logs','全部记录'))}
    </div>`;
};
