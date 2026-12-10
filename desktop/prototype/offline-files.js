// Request/response files for the offline HTML prototype. Each browser installation owns its requests.
(() => {
  'use strict';
  const auth=window.PrototypeAccounts;
  const key='firesystem.prototype.offline-files.v2';
  function read(name,fallback){
    try{return JSON.parse(localStorage.getItem(name)??'null')??fallback;}
    catch{return name===key?{license:null}:fallback;}
  }
  const validId=value=>typeof value==='string'&&/^[0-9a-f]{32}$/.test(value);
  const newId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const canManage=()=>auth.can(auth.current()?.role,'accounts');
  function type(kind,request=false){
    if(kind!=='license'&&kind!=='recovery')throw Error('请选择对应的请求文件');
    return 'firesystem.prototype.'+kind+(request?'.request':'');
  }
  function licenseStatus(db=read(key,{})){
    const installed=Object.hasOwn(db,'license');
    const license=installed?db.license:read('firesystem.service.v1.licenseMeta',null);
    const active=installed?Boolean(license):read('fire.review.v1.session',{}).licensed!==false;
    return {licensed:active&&(!license?.notAfter||validExpiry(license.notAfter)),notAfter:license?.notAfter};
  }
  function validExpiry(value){
    if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
    const end=Date.parse(value+'T23:59:59.999Z');
    return end>=Date.now()&&new Date(end).toISOString().slice(0,10)===value;
  }
  function withLock(fn){
    const run=()=>fn(read(key,{}));
    return navigator.locks?.request?navigator.locks.request(key,run):Promise.resolve().then(run);
  }
  function localRequest(kind,db=read(key,{})){
    const req=db[kind+'Request'];
    if(!req||req.machineId!==db.machineId||kind==='recovery'&&req.generation!==auth.generation())return null;
    return req;
  }
  function mayApply(kind,db){
    return kind==='recovery'?auth.canRecover():canManage()||!licenseStatus(db).licensed;
  }
  function exportRequest(kind,computerName){
    return withLock(db=>{
      if(!mayApply(kind,db))throw Error('需要账号管理权限');
      const existing=localRequest(kind,db);
      if(existing)return existing;
      db.machineId??=newId();
      const request={version:2,type:type(kind,true),id:newId(),machineId:db.machineId,computerName};
      if(kind==='recovery')request.generation=auth.generation();
      db[kind+'Request']=request;
      localStorage.setItem(key,JSON.stringify(db));
      return request;
    });
  }
  function checkRequest(kind,file){
    if(!auth.can(auth.current()?.role,'issueFiles'))throw Error('需要调试员权限');
    if(file?.type!==type(kind,true)){
      if(kind==='recovery'&&file?.type==='firesystem.prototype.request')throw Error('请在目标电脑重新导出新版请求文件。');
      throw Error(kind==='license'?'请选择许可请求文件。':'请选择账号恢复请求文件。');
    }
    if(file.version!==2)throw Error('请在目标电脑重新导出新版请求文件。');
    if(!validId(file.id)||!validId(file.machineId)||
       typeof file.computerName!=='string'||file.computerName.length>255||
       kind==='recovery'&&(!Number.isSafeInteger(file.generation)||file.generation<1))throw Error('请求文件内容不完整或已损坏。');
    return {version:2,type:file.type,id:file.id,machineId:file.machineId,computerName:file.computerName,
      ...(kind==='recovery'?{generation:file.generation}:{})};
  }
  function licenseEndDate({mode,years,notAfter}){
    const today=new Date();
    if(mode==='years'){
      const year=today.getUTCFullYear()+years;
      if(!Number.isSafeInteger(years)||years<1||year>9999)throw Error('请输入有效的许可年数。');
      const month=today.getUTCMonth();
      const lastDay=new Date(Date.UTC(year,month+1,0)).getUTCDate();
      const date=new Date(Date.UTC(year,month,Math.min(lastDay,today.getUTCDate())));
      return date.toISOString().slice(0,10);
    }
    if(mode!=='date'||!validExpiry(notAfter))throw Error('许可有效期无效或已到期');
    return notAfter;
  }
  function issue(kind,imported,validity={mode:'years',years:1}){
    const response={...checkRequest(kind,imported),type:type(kind),demo:true};
    if(kind==='license'){
      response.scope='workstation';
      response.notAfter=licenseEndDate(validity);
    }
    return response;
  }
  function apply(kind,file){
    return withLock(async db=>{
      if(!mayApply(kind,db))throw Error('需要账号管理权限');
      if(file?.version!==2||file.type!==type(kind)||file.demo!==true)throw Error('请选择由新版请求签发的对应文件');
      const request=localRequest(kind,db);
      if(!request||file.machineId!==db.machineId||file.id!==request.id)throw Error('文件与本机当前请求不匹配');
      if(kind==='recovery'){
        if(file.generation!==request.generation)throw Error('恢复文件与当前请求或账号库代次不匹配');
        await auth.recoverAdmin(request.generation);
      }else{
        if(file.scope!=='workstation'||!validExpiry(file.notAfter))throw Error('许可有效期无效或已到期');
        db.license={id:file.id,machineId:file.machineId,notAfter:file.notAfter};
      }
      delete db[kind+'Request'];
      localStorage.setItem(key,JSON.stringify(db));
    });
  }
  function clearLicense(){
    return withLock(db=>{
      if(!canManage())throw Error('需要账号管理权限');
      db.license=null;delete db.licenseRequest;
      localStorage.setItem(key,JSON.stringify(db));
    });
  }
  window.PrototypeOfflineFiles=Object.freeze({key,licenseStatus,localRequest,exportRequest,checkRequest,issue,apply,clearLicense});
})();
