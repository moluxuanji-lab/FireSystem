/* Offline R9 interaction model. No real project loads, writes, or device calls. */
window.PrototypeScenarioCompare=(()=>{
  'use strict';
  const door={id:'check-in',name:'巡检到位',input:'inspectionReady',sample:1,at:200,event:'DEMO.READY',from:200,to:300};
  const reset={id:'reset-record',name:'复核确认',input:'inspectionReset',sample:1,at:400,event:'DEMO.RESET',from:400,to:500};
  const multi={...door,id:'multi-check',name:'巡检双记录',audit:true};
  const packs={
    baseline:{ref:'SIM-A.07',name:'巡检样例',file:'inspection.fshandoff',cases:[door,reset,multi],
      traces:{inspectionReady:'DEMO.READY',inspectionReset:'DEMO.RESET'}},
    alternate:{ref:'SIM-B.12',name:'复核样例',file:'verification.fshandoff',cases:[reset],
      traces:{inspectionReset:'DEMO.RESET'}},
    match:{ref:'SIM-A.08',name:'巡检样例',file:'inspection.fshandoff',cases:[door,reset],
      traces:{inspectionReady:'DEMO.READY',inspectionReset:'DEMO.RESET'}},
    different:{ref:'SIM-A.09',name:'巡检样例',file:'inspection.fshandoff',
      cases:[{...door,from:350,to:450},reset],delay:200,
      traces:{inspectionReady:'DEMO.READY',inspectionReset:'DEMO.RESET'}},
    delayed:{ref:'SIM-A.11',name:'巡检样例（延后记录）',file:'inspection.fshandoff',cases:[],delay:50,
      traces:{inspectionReady:'DEMO.READY',inspectionReset:'DEMO.RESET'}},
    partial:{ref:'SIM-A.13',name:'巡检样例（部分证据）',file:'inspection.fshandoff',cases:[],delay:200,noAudit:true,
      traces:{inspectionReady:'DEMO.READY',inspectionReset:'DEMO.RESET'}},
    unknown:{ref:'SIM-A.10',name:'巡检样例（缺输入）',file:'inspection.fshandoff',cases:[door],
      traces:{inspectionReset:'DEMO.RESET'}}
  };
  const choices={base:['baseline','alternate'],candidate:['match','different','delayed','unknown','partial']};
  const verdict={pass:'通过',fail:'失败',unknown:'无法判定'};
  const summary=(p)=>[p.name,p.ref,p.file].join(' · ');
  const expect=(c)=>c.event+'（'+c.from+'–'+c.to+' 毫秒）';
  const checks=(c)=>c.audit?[c,{event:'DEMO.AUDIT',from:210,to:320,subject:'auditLog'}]:[c];
  function result(pack,c){
    const supported=Object.hasOwn(pack.traces,c.input);
    const rows=checks(c).map((check,i)=>{
      const code=i?'DEMO.AUDIT':pack.traces[c.input];
      const subject=check.subject||(c.input==='inspectionReady'?'readyLog':'resetLog');
      const title=subject+' · 左侧预期 '+expect(check)+'。';
      if(!supported)return {verdict:'unknown',trace:null,
        evidence:title+'缺少输入映射：'+c.input+'。'};
      if(i&&pack.noAudit)return {verdict:'unknown',trace:null,evidence:title+'缺少动作 '+subject+'。'};
      const at=c.at+(i?20:pack.delay||0),pass=code===check.event&&at>=check.from&&at<=check.to;
      return {verdict:pass?'pass':'fail',trace:{event:code,at},evidence:title+'观测：'+code+' · '+at+' 毫秒。'};
    });
    const verdict=rows.some(x=>x.verdict==='fail')?'fail':rows.some(x=>x.verdict==='unknown')?'unknown':'pass';
    return {verdict,rows};
  }

  function receiptIdentity(left,right,c){
    if(!left||!right||!c)return null;
    const packId=p=>p.ref+'|'+p.file;
    return {left:packId(left),right:packId(right),caseKey:JSON.stringify(c)};
  }
  function receiptRecord(left,right,c){
    const identity=receiptIdentity(left,right,c);
    if(!identity)return null;
    const a=result(left,c),b=result(right,c);
    return {...identity,caseName:c.name,caseId:c.id,
      caseSummary:c.input+' = '+c.sample+'（'+c.at+' 毫秒）｜'+checks(c).map(expect).join('；'),
      sides:[[left,a],[right,b]].map(([p,r])=>({identity:summary(p),verdict:r.verdict,rows:r.rows}))};
  }
  function receiptExamples(){
    const failed=receiptRecord(packs.baseline,packs.different,door);
    const drift=receiptRecord(packs.baseline,packs.delayed,door);
    const old=drift.sides[1].rows[0];
    old.trace.at=270;
    old.evidence=old.evidence.replace('250 毫秒','270 毫秒');
    return [
      {id:'failure',title:'原有失败 · SIM-A.07 / SIM-A.09',record:failed},
      {id:'mismatch',title:'旧观测时刻不同 · SIM-A.07 / SIM-A.11',record:drift},
      {id:'unknown',title:'证据不足 · SIM-A.07 / SIM-A.10',record:receiptRecord(packs.baseline,packs.unknown,door)}];
  }
  function bind(root) {
    const panel=root.querySelector('#scenario-compare');
    if(!panel)return;
    const f=(n)=>panel.querySelector('[data-sc="'+n+'"]');
    const options=(el,first,items)=>{
      el.replaceChildren(new Option(first,''));
      for(const [id,label] of items)el.add(new Option(label,id));
    };
    for(const role of ['base','candidate']){
      options(f(role),'选择内置模拟交接包',choices[role].map(id=>[id,summary(packs[id])]));
    }
    const selected=(role)=>choices[role].includes(f(role).value)?packs[f(role).value]:null;
    const useCase=()=>selected('base')?.cases.find(c=>c.id===f('scenario').value);
    let currentReceipt=null;
    const receipts=window.PrototypeAcceptanceReceipt.bind(root,{lastResult:()=>currentReceipt,
      selection:()=>receiptIdentity(selected('base'),selected('candidate'),useCase()),
      replay:()=>receiptRecord(selected('base'),selected('candidate'),useCase()),samples:receiptExamples()});
    const status=(s,kind='neutral')=>{
      f('status').textContent=s;f('status').dataset.kind=kind;
    };
    const syncCase=()=>{
      const c=useCase(),right=selected('candidate');
      f('basis').textContent=c?'左包输入：'+c.input+' = '+c.sample+'（'+c.at+' 毫秒）。共同预期：'+checks(c).map(expect).join('；')+'。':
        '请选择左侧基准包的工况，查看两侧共用的输入和预期。';
      const own=c&&right?.cases.find(other=>other.id===c.id);
      const mismatch=Boolean(own&&expect(own)!==expect(c));
      f('ignored').hidden=!mismatch;
      f('ignored').textContent=mismatch?'右包同名工况自带预期 '+expect(own)+'，本次不采用。两侧都按左侧预期判分。':'';
      f('run').disabled=!(c&&selected('base')&&right);
    };
    const clear=()=>{
      currentReceipt=null;receipts?.invalidate();
      f('results').hidden=true;
      for(const n of ['difference','result-basis','left-identity','right-identity','left-verdict','right-verdict','left-evidence','right-evidence']){
        f(n).textContent='';delete f(n).dataset.kind;
      }
      status('选择已更新，旧结果已清除。请重新运行当前基准工况。');
    };
    options(f('scenario'),'先选左基准包',[]);
    f('base').addEventListener('change',()=>{
      const p=selected('base');
      f('base-id').textContent=p?'模拟包：'+summary(p):'未选基准交接包';
      options(f('scenario'),p?'选择左侧工况':'先选左基准包',p?p.cases.map(c=>[c.id,c.name+' · '+c.id]):[]);
      f('scenario').disabled=!p;clear();syncCase();
    });
    f('candidate').addEventListener('change',()=>{
      const p=selected('candidate');
      f('candidate-id').textContent=p?'模拟包：'+summary(p):'未选候选交接包';
      clear();syncCase();
    });
    f('scenario').addEventListener('change',()=>{clear();syncCase();});
    f('run').addEventListener('click',()=>{
      const left=selected('base'),right=selected('candidate'),c=useCase();
      if(!left||!right||!c)return;
      const a=result(left,c),b=result(right,c);
      const incomplete=a.rows.some(x=>x.verdict==='unknown')||b.rows.some(x=>x.verdict==='unknown');
      const delta=a.rows.findIndex((x,i)=>{
        const y=b.rows[i];
        return x.verdict!=='unknown'&&y.verdict!=='unknown'&&
          (x.verdict!==y.verdict||x.trace?.event!==y.trace?.event||x.trace?.at!==y.trace?.at);
      });
      f('results').hidden=false;
      f('result-basis').textContent='两侧共用左包工况：'+c.name+' · '+c.id+'｜预期 '+checks(c).map(expect).join('；')+'。';
      for(const [tag,p,r] of [['left',left,a],['right',right,b]]){
        f(tag+'-identity').textContent=summary(p);
        f(tag+'-verdict').textContent=verdict[r.verdict];f(tag+'-verdict').dataset.kind=r.verdict;
        f(tag+'-evidence').replaceChildren(...r.rows.map(x=>{
          const line=document.createElement('li');
          line.textContent=verdict[x.verdict]+'｜'+x.evidence;
          return line;
        }));
      }
      if(delta>=0){
        status('发现差异：此工况的判分或观测不同。'+(incomplete?' 另有无法判定项。':''),'fail');
        const evidence=t=>t?t.event+' · '+t.at+' 毫秒':'无事件';
        f('difference').textContent='首个差异：左 '+evidence(a.rows[delta].trace)+'；右 '+evidence(b.rows[delta].trace)+'。';
      }else if(incomplete){
        status('无法判定两侧是否一致：至少一侧缺少证据。','unknown');
        f('difference').textContent='请看无法判定的一侧及缺少的证据。无法判定不等同于一致、通过或失败。';
      }else{
        status('未发现差异：此工况的判分与观测一致。');
        f('difference').textContent='两侧均为「'+verdict[a.verdict]+'」。这不是可部署或整体验收的结论。';
      }
      currentReceipt=receiptRecord(left,right,c);receipts?.update();
      f('status').scrollIntoView({block:'start',inline:'nearest'});
      f('status').focus({preventScroll:true});
    });
  }
  const render=()=>card('同工况复跑（离线模拟）', document.querySelector('#scenario-compare-template').innerHTML,'','scmp-card')
     +document.querySelector('#receipt-demo-template').innerHTML;
  return {bind,render};
})();
pageViews['project-review']=()=>window.PrototypeScenarioCompare.render();
