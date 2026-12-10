/* Offline receipt interaction only. No files, networks, crypto claims or device operations. */
window.PrototypeAcceptanceReceipt=(()=>{
  'use strict';
  const words={pass:'通过',fail:'失败',unknown:'无法判定'};
  let saved=null;
  const copy=v=>JSON.parse(JSON.stringify(v));
  function bind(root,api){
    const host=root.querySelector('#receipt-demo');
    if(!host)return null;
    const f=n=>host.querySelector('[data-rc="'+n+'"]');
    let pending=null,opened=null;
    const set=(name,value)=>{f(name).textContent=value;};
    const message=(s,kind='neutral',reveal=false)=>{
      set('status',s);f('status').dataset.kind=kind;
      if(reveal){
        f('status').scrollIntoView({block:'start',inline:'nearest'});
        f('status').focus({preventScroll:true});
      }
    };
    const items=()=>{
      const list=f('history'), old=list.value;
      list.replaceChildren(new Option('选择历史凭条',''));
      if(saved)list.add(new Option('本会话最近另存的模拟凭条','saved'));
      for(const example of api.samples)list.add(new Option(example.title,example.id));
      if([...list.options].some(x=>x.value===old))list.value=old;
      f('open').disabled=!list.value;
    };
    const captions=(target,record)=>{
      let dst=f(target);
      dst.hidden=!record;
      if(!record){
        dst.replaceChildren();return;
      }
      const title=document.createElement('p');
      title.className='rc-basis';
      title.textContent=record.caseName+' · '+record.caseId+'｜同一左工况：'+record.caseSummary;
      const cols=document.createElement('div');
      cols.className='rc-pair';
      for(const [index,side] of record.sides.entries()){
        const col=document.createElement('section');col.className='rc-side';
        const role=document.createElement('strong');
        role.textContent=(index===0?'左 · 基准':'右 · 候选')+'｜'+side.identity;
        const stamp=document.createElement('span');
        stamp.className='rc-badge';stamp.textContent='原记录：'+words[side.verdict];stamp.dataset.kind=side.verdict;
        const rows=document.createElement('ul');
        for(const row of side.rows){
          const li=document.createElement('li');
          li.textContent=words[row.verdict]+'｜'+row.evidence;
          rows.append(li);
        }
        col.append(role,stamp,rows);cols.append(col);
      }
      dst.replaceChildren(title,cols);
    };
    const render=()=>{
      f('save').disabled=!api.lastResult();
      f('preview').hidden=!pending;
      f('history-view').hidden=!opened;
      f('verify').disabled=!opened;
      captions('preview-record',pending);
      captions('record',opened);
    };
    const blankResult=()=>{f('local-result').hidden=true;set('local-result','');};
    const invalidate=()=>{
      pending=null;blankResult();
      if(opened)message('历史凭条 · 未复核。选择已改变，已撤下上次复核结果。');
      else message('两包和工况选定后，先在上方复跑并预览，凭条才可另存。');
      render();
    };
    function packMessage(old,now){
      if(!now)return '先在上方选齐原左包、原右包和原左侧工况。';
      if(old.left!==now.left||old.right!==now.right)return '当前基准包或候选包不是凭条的两份原包。';
      if(old.caseKey!==now.caseKey)return '当前选中的不是同一个左侧工况。';
      return '';
    }
    function verify(){
      if(!opened)return;
      const mismatch=packMessage(opened,api.selection());
      const fresh=mismatch?null:api.replay();
      let summary,detail,kind='warn';
      if(mismatch){
        summary='无法复核：'+mismatch;
        detail='没有拿其他包或工况代替。下方显示的还是历史原记录。';
      }else if(opened.sides.some(x=>x.rows.some(r=>r.verdict==='unknown'))
               ||fresh.sides.some(x=>x.rows.some(r=>r.verdict==='unknown'))){
        summary='无法复核：至少一项证据不足。';
        detail='证据不足不能判为匹配；历史原结论并未改变。';
      }else if(JSON.stringify(opened.sides)!==JSON.stringify(fresh.sides)){
        summary='与凭条记录不同。';kind='diff';
        const side=fresh.sides.findIndex((x,i)=>JSON.stringify(x)!==JSON.stringify(opened.sides[i]));
        const item=fresh.sides[side].rows.findIndex((x,i)=>JSON.stringify(x)!==JSON.stringify(opened.sides[side].rows[i]));
        detail='最先不同：'+(side===0?'左基准':'右候选')+' · 第 '+(item+1)+' 项。原 '+opened.sides[side].rows[item].evidence+
          ' 本次 '+fresh.sides[side].rows[item].evidence+' 原记录保留。';
      }else{
        summary='与凭条记录一致。';kind='neutral';
        detail='只是复跑与原记录相符。'+(opened.sides.some(x=>x.verdict==='fail')?
          '原有失败仍然是失败，不等于验收通过。':'不代表整体验收通过或可以部署。');
      }
      set('local-result',detail);f('local-result').hidden=false;message(summary,kind,true);
    }
    f('history').addEventListener('change',()=>{
      if(opened){blankResult();opened=null;render();message('已换选择；点击打开后才显示历史凭条。');}
      f('open').disabled=!f('history').value;
    });
    f('open').addEventListener('click',()=>{
      const id=f('history').value;
      const chosen=id==='saved'?saved:api.samples.find(x=>x.id===id)?.record;
      if(!chosen)return;
      pending=null;opened=copy(chosen);blankResult();render();
      message('历史凭条 · 未复核。下方是旧记录，不是当前测试结论。','neutral',true);
    });
    f('save').addEventListener('click',()=>{
      const active=api.lastResult();
      if(!active)return;
      opened=null;blankResult();pending=copy(active);render();
      message('另存预览 · 尚未保存。只创建本浏览器会话的模拟凭条。','neutral',true);
    });
    f('cancel').addEventListener('click',()=>{
      pending=null;render();message('已取消，没有保存模拟凭条。','neutral',true);
    });
    f('commit').addEventListener('click',()=>{
      if(!pending)return;
      saved=copy(pending);opened=null;pending=null;items();render();
      message('模拟凭条已保存到本会话。未写入磁盘；要看历史记录，请先打开。','neutral',true);
    });
    f('verify').addEventListener('click',verify);
    items();render();
    return {invalidate,update:render};
  }
  return {bind};
})();
