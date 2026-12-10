'use strict';
/* A separate, offline illustration of Qt graph editing. No studio, file or device writes. */
window.PrototypeGraphRewire=(()=>{
  const conditions=[
    {id:'input_a',name:'示例输入 A'},
    {id:'input_b',name:'示例输入 B'},
    {id:'maintenance',name:'示例检修标记'},
    {id:'both',name:'条件组合 · 与',ports:{a:'input_a',b:'input_b'}},
    {id:'either',name:'条件组合 · 或',ports:{a:'both',b:'maintenance'}},
    {id:'inverse',name:'条件取反',ports:{a:'maintenance'}},
    {id:'held',name:'条件保持',ports:{a:'both'}}
  ];
  const actions=[{id:'example_log',name:'写一条模拟记录',ports:{when:'held'}}];
  const targets=[...conditions.filter(x=>x.ports).map(x=>({...x,type:'condition'})),
    ...actions.map(x=>({...x,type:'action'}))];
  const labels={a:'输入 A',b:'输入 B',when:'触发条件'};

  const targetKey=x=>x.type+':'+x.id;
  const wire=(from,port,preview)=>'<div class="rewire-wire'+(preview?' proposed':'')+'" data-rw-wire="'+port+'" data-rw-from="'+esc(from.id)+'" data-dashed="'+preview+'"><span class="rewire-node">'+display(from)+'</span><i aria-hidden="true"></i><span class="rewire-pin">'+labels[port]+'</span></div>';
  const fixtures=new Map();
  const get=(project)=>{
    if(!fixtures.has(project))fixtures.set(project,{revision:0,
      links:Object.fromEntries(targets.map(x=>[targetKey(x),{...x.ports}]))});
    return fixtures.get(project);
  };
  const esc=x=>String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);
  const condition=x=>conditions.find(y=>y.id===x);
  const allowed=(target,port,id)=>{
    const i=conditions.findIndex(x=>x.id===id);
    if(i<0||!Object.hasOwn(target.ports,port))return false;
    return target.type==='action'||i<conditions.findIndex(x=>x.id===target.id);
  };
  const typeName=x=>x.type==='action'?'动作':'条件';
  const display=x=>x?esc(x.name)+' <code>'+esc(x.id)+'</code>':'<span class="muted">请选择已有条件</span>';
  const layout=legacy=>'<section class="rewire-tabs st-tabs" aria-label="流程设计视图">'
    +'<button type="button" aria-pressed="true" data-rw-mode="studio">状态机设计</button>'
    +'<button type="button" aria-pressed="false" data-rw-mode="graph">图形连接（模拟）</button>'
    +'</section><div data-rw-pane="studio">'+legacy+'</div><section class="rewire card" aria-labelledby="rw-heading" data-rw-pane="graph" hidden></section>';
  function bind(host,ctx) {
    const pane=host.querySelector('[data-rw-pane="graph"]');
    if(!pane)return;
    const data=get(ctx.project);
    const studio=host.querySelector('[data-rw-pane="studio"]');
    const modeButtons=host.querySelectorAll('[data-rw-mode]');
    let target=targets[0], pending=null, notice='', kind='note';
    const redraw=(focus,reveal)=>{
      const start=Object.keys(target.ports);
      const status=data.revision ? '示例草稿已更改 · 尚未应用' : '原始示例 · 未修改';
      const sources=pending?conditions.filter(x=>allowed(target,pending.port,x.id)):[];
      const before=pending?data.links[targetKey(target)][pending.port]:null;
      const review=pending&&(pending.newId&&allowed(target,pending.port,pending.newId));
      const confirmable=ctx.canEdit&&review&&pending.newId!==before;
      pane.innerHTML='<header class="card-head"><h2 id="rw-heading">图形连接</h2><span class="st-pill blue">离线模拟</span></header>'
        +'<div class="rewire-body"><p class="muted">此处只演示 Qt 工作台的条件与动作连线，不修改原有状态机，也不操作设备。</p>'
        +'<p class="rewire-state" data-rw="draft"><strong>'+status+'</strong></p>'
        +(notice?'<p role="status" tabindex="-1" class="rewire-notice" data-kind="'+kind+'" data-rw="notice">'+esc(notice)+'</p>':'')
        +'<div class="rewire-layout"><div class="rewire-targets" aria-label="目标节点">'
        +'<h3>选择目标节点</h3>'+targets.map(x=>'<button type="button" class="st-item '+(x===target?'chosen':'')+'" data-rw-target="'+esc(x.id)+'" aria-pressed="'+(x===target)+'">'
          +'<strong>'+esc(x.name)+'</strong><small>'+typeName(x)+' · '+esc(x.id)+'</small></button>').join('')+'</div>'
        +'<section class="rewire-inspector" aria-labelledby="rw-target-title"><div><h3 id="rw-target-title">'+esc(target.name)+'</h3>'
        +'<p class="muted" data-rw="target">'+typeName(target)+' · '+esc(target.id)+'</p></div>'
        +'<div class="rewire-board" aria-label="所选目标的连接图"><h4>当前连线图</h4><p class="muted">来源 → 所选目标端口</p>'
        +start.map(p=>wire(condition(data.links[targetKey(target)][p]),p,false)).join('')+'</div>'
        +'<div class="rewire-ports"><h4>连接端口</h4>'+start.map(p=>'<div class="rewire-port" data-rw-current="'+p+'"><strong>'+labels[p]+'</strong><span>'+display(condition(data.links[targetKey(target)][p]))+'</span>'
          +'<button type="button" class="btn" data-rw-change="'+p+'" aria-label="更换连接：'+labels[p]+'"'+(!ctx.canEdit?' disabled':'')+'>更换连接</button></div>').join('')+'</div>'
        +(!ctx.canEdit?'<p class="muted">当前演示账号只能查看。</p>':'')
        +(pending?'<div class="rewire-preview" data-rw="preview"><h4>更换连接</h4><p data-rw="scope">'+typeName(target)+' · <code>'+esc(target.id)+'</code> / '+labels[pending.port]+'</p>'
          +'<p class="muted">在图中点选一个可用的条件节点，或使用下拉选择。</p><div class="rewire-candidates" aria-label="可用条件节点">'
          +sources.map(x=>'<button type="button" class="btn" aria-pressed="'+(x.id===pending.newId)+'" data-rw-pick="'+esc(x.id)+'">'+display(x)+'</button>').join('')+'</div>'
          +'<label><span>新来源（仅列出合法条件）</span><select data-rw="source"><option value="">选择已有条件</option>'
          +sources.map(x=>'<option value="'+esc(x.id)+'"'+(x.id===pending.newId?' selected':'')+'>'+esc(x.name)+' · '+esc(x.id)+'</option>').join('')+'</select></label>'
          +'<div class="rewire-compare" data-rw="compare"><div><small>旧来源</small><strong>'+display(condition(before))+'</strong></div><b aria-hidden="true">→</b><div><small>新来源</small><strong>'+display(condition(pending.newId))+'</strong></div></div>'
          +(review&&pending.newId!==before?'<div class="rewire-board" aria-label="预览连线"><p class="muted">虚线：待确认，不改变当前连线</p>'+wire(condition(pending.newId),pending.port,true)+'</div>':'')
          +'<p class="muted" data-rw="hint">'+(review&&pending.newId===before?'来源与原连接相同，没有改动。':!review?'选中新的合法来源后才能确认。':'确认仅更新此端口的流程草稿。')+'</p>'
          +'<div class="rewire-actions"><button type="button" class="btn primary" data-rw="confirm"'+(confirmable?'':' disabled')+'>确认到草稿</button><button type="button" class="btn" data-rw="cancel">取消</button></div></div>':'')
        +'</section></div></div>';
      const savedFocus=pane.querySelector(focus);
      if(savedFocus)savedFocus.focus();
      if(reveal){
        const box=pane.querySelector(reveal)?.getBoundingClientRect();
        if(box)host.scrollTop+=Math.max(0,box.bottom-host.getBoundingClientRect().bottom+12);
      }
    };
    const inform=(message,nextKind)=>{notice=message;kind=nextKind;};
    function mode(which) {
      const isGraph=which==='graph';
      studio.hidden=isGraph;pane.hidden=!isGraph;
      for(const btn of modeButtons)btn.setAttribute('aria-pressed',String(btn.dataset.rwMode===which));
      if(isGraph)redraw();
      else{pending=null;notice='';}
    }
    for(const btn of modeButtons)btn.addEventListener('click',()=>mode(btn.dataset.rwMode));
    pane.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(!button)return;
      if(button.dataset.rwTarget) {
        target=targets.find(x=>x.id===button.dataset.rwTarget);
        pending=null;notice='';redraw('[data-rw-target="'+target.id+'"]');return;
      }
      if(button.dataset.rwChange&&ctx.canEdit){
        const port=button.dataset.rwChange;
        if(!Object.hasOwn(target.ports,port))return;
        pending={port,newId:'',revision:data.revision};notice='';redraw('[data-rw="source"]');return;
      }
      if(button.dataset.rwPick&&pending&&ctx.canEdit){
        const id=button.dataset.rwPick;
        if(!allowed(target,pending.port,id))return;
        pending.newId=id;redraw('[data-rw-pick="'+id+'"]','.rewire-actions');return;
      }
      if(button.dataset.rw==='cancel'&&pending){
        const port=pending.port;
        pending=null;inform('已取消，没有更改连接。','note');
        redraw('[data-rw-change="'+port+'"]');return;
      }
      if(button.dataset.rw==='confirm'&&pending&&ctx.canEdit){
        const {port,newId,revision}=pending;
        if(revision!==data.revision){pending=null;inform('草稿已更改，请重新预览连接。','warn');redraw('[data-rw="notice"]');return;}
        if(!allowed(target,port,newId)||newId===data.links[targetKey(target)][port])return;
        data.links[targetKey(target)][port]=newId;
        data.revision+=1;
        pending=null;inform('仅写入流程草稿，尚未应用。本演示没有可用于新草稿的回放结果。','done');
        redraw('[data-rw="notice"]','.rewire-board');
      }
    });
    pane.addEventListener('change',e=>{
      if(e.target.dataset.rw!=='source'||!pending)return;
      const id=e.target.value;
      pending.newId=allowed(target,pending.port,id)?id:'';
      redraw('[data-rw="source"]',pending.newId?'.rewire-actions':null);
    });
  }
  return {layout,bind};
})();