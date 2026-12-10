// Local credentials for the HTML review workstation. Sessions live only in this tab.
(() => {
  'use strict';
  const key='firesystem.prototype.accounts.v2';
  const debugId='debug';
  // Keep the existing schema readable by older tabs. Seed revisions track only preset changes.
  const presetRevision=1;
  const roles=Object.freeze({operator:'操作员',admin:'管理员',debugger:'调试员'});
  const managedRoles=Object.freeze({operator:roles.operator,admin:roles.admin});
  const capabilities=Object.freeze({
    monitor:['operator','admin','debugger'],ack:['operator','debugger'],control:['operator','debugger'],
    accounts:['admin','debugger'],export:['admin','debugger'],diagnose:['debugger'],edit:['debugger'],
    deploy:['debugger'],maint:['debugger'],update:['admin','debugger'],configureUpdate:['debugger'],issueFiles:['debugger']
  });
  const can=(role,cap)=>capabilities[cap]?.includes(role)===true;
  const rounds=600000;
  let session=null;
  const fail=msg=>{throw new Error(msg);};
  const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
  const random=()=>hex(crypto.getRandomValues(new Uint8Array(16)));
  function database(){
    const raw=localStorage.getItem(key);
    if(raw===null)return null;
    const db=JSON.parse(raw);
    if(!db?.debug||db.debug.id!==debugId||db.debug.role!=='debugger'||!Array.isArray(db.managed))fail('账号库无法读取');
    return db;
  }
  function current(db=database()){
    if(!db||!session)return null;
    const row=[db.debug,...db.managed].find(a=>a.id===session.id);
    return row?.enabled&&row.token===session.token?row:null;
  }
  const publicRow=({id,role,enabled,pending=false})=>({id,role,enabled,pending});
  function requireManager(db){
    const actor=current(db);
    if(!actor||!can(actor.role,'accounts'))fail('需要账号管理权限');
    return actor;
  }
  function validProfile(row){
    return row&&typeof row.id==='string'&&/^[a-zA-Z0-9._-]{1,32}$/.test(row.id)&&row.id.toLowerCase()!==debugId&&Object.hasOwn(managedRoles,row.role)&&typeof row.enabled==='boolean';
  }
  async function verifier(password,salt){
    if(typeof password!=='string')fail('请输入密码');
    const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);
    const bytes=Uint8Array.from(salt.match(/../g),b=>parseInt(b,16));
    return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:bytes,iterations:rounds},material,256));
  }
  async function credential(password,allowEmpty=false){
    if(!password&&!allowEmpty)fail('请输入密码');
    const salt=random();
    return {salt,hash:await verifier(password,salt)};
  }
  // Derive passwords before the short, synchronous read/check/write critical section.
  function write(change){
    const commit=()=>{
      const db=database(),next=change(db);
      if(!next)return;
      next.generation=(db?.generation||0)+1;
      localStorage.setItem(key,JSON.stringify(next));
    };
    return navigator.locks?.request?navigator.locks.request(key,commit):Promise.resolve().then(commit);
  }
  function legacyProfiles(){
    let rows;
    try{rows=JSON.parse(localStorage.getItem('firesystem.service.v1.accounts'));}catch{return [];}
    if(!Array.isArray(rows))return [];
    return rows.filter(a=>a&&!(a.id==='demo.'+a.role&&['engineer','maintenance','viewer'].includes(a.role)))
      .map(a=>({...a,role:a.role==='admin'?'admin':'operator',enabled:false})).filter(validProfile);
  }
  let initializing=null;
  const presetsInstalled=db=>db?.presetRevision>=presetRevision;
  async function installPresets(previous){
    const [debug,admin]=await Promise.all([
      credential('prototype-only').then(c=>({id:debugId,role:'debugger',enabled:true,token:random(),...c})),
      credential('',true).then(c=>({id:'admin',role:'admin',enabled:true,token:random(),...c}))
    ]);
    const legacy=[];
    if(!previous)for(const p of legacyProfiles()){
      if(p.id==='admin'||legacy.some(a=>a.id===p.id))continue;
      legacy.push({...publicRow(p),pending:true,token:random(),...await credential(random())});
    }
    await write(db=>{
      if(presetsInstalled(db))return null;
      const next=db||{managed:legacy};
      next.debug=debug;
      next.managed=[admin,...next.managed.filter(row=>row.id!=='admin')];
      for(const row of next.managed)delete row.name;
      next.schemaVersion=3;
      next.presetRevision=presetRevision;
      return next;
    });
  }
  async function initialize(){
    const previous=database();
    if(presetsInstalled(previous))return;
    if(!initializing)initializing=installPresets(previous).finally(()=>{initializing=null;});
    return initializing;
  }
  async function login(id,password){
    await initialize();
    const db=database(),row=db&&[db.debug,...db.managed].find(a=>a.id===id&&a.enabled&&!a.pending);
    if(!row||await verifier(password,row.salt)!==row.hash)fail('账号或密码错误');
    const latest=database(),fresh=[latest.debug,...latest.managed].find(a=>a.id===id&&a.enabled&&a.token===row.token);
    if(!fresh)fail('账号已变更，请重新登录');
    session={id:fresh.id,token:fresh.token};
  }
  async function save(original,profile,password=null){
    const db=database(),actor=requireManager(db);
    if(!validProfile(profile)||original!==null&&profile.id!==original)fail('请检查账号和角色');
    const old=db.managed.find(row=>row.id===profile.id);
    if(original===null&&old)fail('此账号已存在');
    if(original!==null&&!old)fail('此账号已变更');
    if(profile.id===actor.id&&(profile.role!==actor.role||!profile.enabled||password!==null))fail('请在登录页修改自己的密码');
    const nextCred=password===null?null:await credential(password,!old?.pending);
    if(!nextCred&&(!old||old.pending))fail('请为账号设置密码');
    await write(latest=>{
      const manager=requireManager(latest);
      if(manager.token!==actor.token)fail('账号已变更，请重新登录');
      const existing=latest.managed.find(row=>row.id===profile.id);
      if(existing?.token!==old?.token)fail('此账号已变更');
      const token=existing?.id===manager.id?manager.token:random();
      const next={...existing,...publicRow(profile),...nextCred,pending:false,token};
      latest.managed=existing?latest.managed.map(a=>a.id===profile.id?next:a):[...latest.managed,next];
      return latest;
    });
  }
  async function changePassword(oldPassword,newPassword){
    const actor=current();
    if(!actor||await verifier(oldPassword,actor.salt)!==actor.hash)fail('当前密码错误');
    const cred=await credential(newPassword),token=random();
    await write(db=>{
      if(current(db)?.token!==actor.token)fail('账号已变更，请重新登录');
      const next={...actor,...cred,token};
      if(actor.role==='debugger')db.debug=next;
      else db.managed=db.managed.map(a=>a.id===actor.id?next:a);
      return db;
    });
    session={id:actor.id,token};
  }
  function list(){const db=database();requireManager(db);return [db.debug,...db.managed].map(publicRow);}
  function backup(){const db=database();requireManager(db);return db.managed.map(({token,...fields})=>fields);}
  function validateBackup(rows){
    const ids=new Set();
    if(!Array.isArray(rows)||!rows.every(a=>{
      if(!validProfile(a)||ids.has(a.id)||!/^[0-9a-f]{32}$/.test(a.salt)||!/^[0-9a-f]{64}$/.test(a.hash)||a.pending&&a.enabled)return false;
      ids.add(a.id);return true;
    }))fail('账号备份无效或含受保护账号');
  }
  function restore(rows){
    validateBackup(rows);
    return write(db=>{
      requireManager(db);
      db.managed=rows.map(a=>({...publicRow(a),salt:a.salt,hash:a.hash,token:random()}));
      return db;
    });
  }
  function remove(id){
    return write(db=>{
      const actor=requireManager(db);
      if(id===debugId||id===actor.id||!db.managed.some(a=>a.id===id))fail('此账号无法删除');
      db.managed=db.managed.filter(a=>a.id!==id);return db;
    });
  }
  function canRecover(db=database()){
    if(!db)return false;
    const actor=current(db);
    if(actor)return can(actor.role,'accounts');
    // A locked-out last administrator can still submit a debugger-issued recovery file.
    const admins=db.managed.filter(row=>row.role==='admin'&&!row.pending);
    return admins.length>0&&admins.every(row=>!row.enabled);
  }
  function recoverAdmin(expectedGeneration){
    return write(db=>{
      if(!canRecover(db))fail('需要账号管理权限');
      if(!db||db.generation!==expectedGeneration)fail('恢复请求已失效');
      const row=db.managed.find(a=>a.role==='admin'&&!a.enabled&&!a.pending);
      if(!row)fail('没有可解锁的管理员账号');
      row.enabled=true;row.token=random();return db;
    });
  }
  window.PrototypeAccounts=Object.freeze({roles,managedRoles,debugId,key,can,initialize,login,save,list,backup,restore,remove,validateBackup,canRecover,recoverAdmin,
    initialized:()=>Boolean(database()),generation:()=>database()?.generation||0,current:()=>{const row=current();return row?publicRow(row):null;},
    changePassword,logout:()=>{session=null;}});
})();
