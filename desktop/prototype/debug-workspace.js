/* Unified, offline diagnostic workspace. Connections are prototype sessions. */
(() => {
  'use strict';

  const tools=[
    ['shell','Shell','terminal'],['smp','SMP','layer'],['swd','SWD','board'],
    ['can','CAN','network'],['serial','串口','link']
  ];
  let selectedTool='shell',active=null;
  let expanded=false;
  const selectedLinks=new Map(),sessions=new Map();
  const layoutKey='debugLayout';
  const storedLayout=readStore(layoutKey,{})??{};
  const layout={};
  for(const [key] of tools){
    const saved=storedLayout[key];
    layout[key]={
      collapsed:saved?.collapsed===true,sideHidden:saved?.sideHidden===true,
      x:Number.isFinite(saved?.x)&&saved.x>=140&&saved.x<=900?saved.x:null,
      y:Number.isFinite(saved?.y)&&saved.y>=100&&saved.y<=1600?saved.y:null
    };
  }
  const sizeProperties={x:'--dbg-sidebar-width',y:'--dbg-output-height'};
  const getRoot=()=>document.getElementById('fs-debug-workspace');
  const connectedContext=ctx=>ctx.canDiagnose&&ctx.device&&ctx.device.status!=='offline';
  const canSelectBench=key=>key==='can'||key==='serial';

  function stateFor(ctx){
    const pane=window.PrototypeDebugPanes[selectedTool];
    const transport=selectedLinks.get(selectedTool)??pane.transports[0][0];
    const key=JSON.stringify([ctx.project,ctx.device.id,ctx.role,selectedTool,transport]);
    return {pane,transport,key};
  }

  function paneContext(ctx,entry){
    const connected=active===entry;
    return {
      ...ctx,connected,editable:!!connectedContext(ctx),bench:entry.mode==='bench'&&entry.grant,
      mode:entry.mode,rerender:ctx.refresh,esc,options:selOptions,time:localTime
    };
  }

  function release(clear=false){
    if(active){
      const entry=active;
      active=null;
      entry.pane.onDisconnect?.(entry.transport,entry.data,paneContext(entry.ctx,entry));
    }
    for(const entry of sessions.values())entry.grant=false;
    if(clear){exitExpanded();sessions.clear();selectedLinks.clear();selectedTool='shell';}
  }

  function layoutLabel(button,text,glyph){
    button.innerHTML=(glyph?icon(glyph,15):'')+'<span>'+esc(text)+'</span>';
    translate(button);
  }

  function applyLayout(root){
    const prefs=layout[selectedTool];
    document.body.classList.toggle('debug-expanded',expanded);
    if(!root)return;
    root.classList.toggle('dbg-side-hidden',prefs.sideHidden);
    root.querySelector('.dbg-connection-content').hidden=prefs.collapsed;
    root.querySelector('[data-debug-collapse]').setAttribute('aria-expanded',String(!prefs.collapsed));
    const maximize=root.querySelector('[data-debug-expand]');
    layoutLabel(maximize,expanded?'还原工作区':'最大化工作区',expanded?'window-restore':'window-maximize');
    const side=root.querySelector('[data-debug-side]');
    if(side)layoutLabel(side,prefs.sideHidden?'显示命令面板':'隐藏命令面板','list');
    for(const [axis,property] of Object.entries(sizeProperties)){
      const value=prefs[axis];
      if(value===null)root.style.removeProperty(property);
      else root.style.setProperty(property,value+'px');
    }
    root.refreshDebugResizers?.();
  }

  function exitExpanded(){
    if(!expanded)return false;
    expanded=false;
    applyLayout(getRoot());
    return true;
  }

  function leave(){
    release();
    exitExpanded();
  }

  function separatorFor(axis,surface,label){
    const handle=document.createElement('div');
    handle.className='dbg-resize-handle dbg-resize-'+axis;
    handle.dataset.debugResize=axis;
    handle.tabIndex=0;
    handle.setAttribute('role','separator');
    handle.setAttribute('aria-orientation',axis==='x'?'vertical':'horizontal');
    handle.setAttribute('aria-label',label);
    handle.setAttribute('aria-controls',surface.id);
    return handle;
  }

  function bindLayout(root){
    const output=root.querySelector('[data-debug-output]');
    output.id='debug-output-area';
    output.classList.add('dbg-resizable');
    output.after(separatorFor('y',output,'调整输出区高度'));
    const side=root.querySelector('.dbg-command-panel');
    if(side){
      side.id='debug-command-panel';
      side.before(separatorFor('x',side,'调整命令面板宽度'));
      root.querySelector('[data-debug-side]').setAttribute('aria-controls',side.id);
    }
    const prefs=layout[selectedTool];
    applyLayout(root);
    root.refreshDebugResizers=window.PrototypeDebugLayout.bind(root,{
      size(axis){
        return Math.round(axis==='x'?side.getBoundingClientRect().width:output.getBoundingClientRect().height);
      },
      setSize(axis,pixels,commit){
        root.style.setProperty(sizeProperties[axis],pixels+'px');
        if(commit){prefs[axis]=pixels;storeValue(layoutKey,layout);}
      },
      resetSize(axis){
        prefs[axis]=null;
        storeValue(layoutKey,layout);
        applyLayout(root);
      }
    });
  }

  function current(ctx){
    const selected=stateFor(ctx);
    if(active&&(!connectedContext(ctx)||active.key!==selected.key||
      active.pane.validate?.(active.transport,active.data,paneContext(ctx,active))))release();
    let entry=sessions.get(selected.key);
    if(!entry){
      entry={...selected,mode:'production',grant:false,ctx};
      entry.data=entry.pane.create(entry.transport,paneContext(ctx,entry));
      sessions.set(selected.key,entry);
    }
    entry.ctx=ctx;
    return entry;
  }

  function render(ctx){
    const entry=current(ctx),view=paneContext(ctx,entry),{pane,transport,data}=entry;
    const disabled=view.editable?'':' disabled';
    const locked=view.connected||!view.editable?' disabled':'';
    const links=pane.transports.length>1?
      `<select data-debug-link aria-label="连接方式"${disabled}>${selOptions(pane.transports,transport)}</select>`:'';
    const modes=canSelectBench(selectedTool)?
      `<label class="field">调试环境<select data-debug-mode${locked}>${selOptions([['production','现场诊断'],['bench','隔离台架演练']],entry.mode)}</select></label>`:'';
    const grant=canSelectBench(selectedTool)&&entry.mode==='bench'?
      `<label class="dbg-grant"><input type="checkbox" data-debug-grant${entry.grant?' checked':''}${disabled}>授权本次模拟发送</label>`:'';
    const warning=!ctx.canDiagnose?'运行诊断需要调试员账号。':ctx.device.status==='offline'?'当前设备离线，请切换在线设备进行诊断演示。':'';
    return `<div class="dbg-workspace" id="fs-debug-workspace" data-debug-pane="${selectedTool}">
      <div class="dbg-layout-bar"><div class="dbg-nav" role="group" aria-label="调试工具">${tools.map(([key,title,glyph])=>
        `<button type="button" data-debug-tool="${key}" aria-pressed="${key===selectedTool}">${icon(glyph,17)}<span>${title}</span></button>`).join('')}</div>
        <div class="dbg-display-actions">
          ${selectedTool==='shell'?'<button type="button" class="btn" data-debug-side></button>':''}
          <button type="button" class="btn" data-debug-reset>恢复默认布局</button>
          <button type="button" class="btn" data-debug-expand></button>
        </div>
      </div>
      ${warning?note(warning,'warn'):''}
      <section class="card dbg-card dbg-connection">
        <div class="dbg-head"><h2><button type="button" class="dbg-disclosure" data-debug-collapse aria-controls="debug-connection-content" aria-expanded="true">${icon('chevron',14)}<span>连接设置</span></button></h2>
          <div class="dbg-actions">${links}${chip(view.connected?'已连接':'未连接',view.connected?'good':'idle')}
            <button class="btn${view.connected?'':' primary'}" type="button" data-debug-connect${view.connected?'':disabled}>${view.connected?'断开连接':'连接模拟设备'}</button>
          </div></div>
        <div class="dbg-connection-content" id="debug-connection-content"><div class="dbg-fields">${pane.settings(transport,data,view)}${modes}</div>${grant}</div>
      </section>
      <div class="dbg-body">${pane.render(transport,data,view)}</div></div>`;
  }

  function bind(ctx){
    const root=getRoot();
    if(!root)return;
    const entry=current(ctx),{pane,transport,data}=entry;
    bindLayout(root);
    pane.bind?.(root,transport,data,paneContext(ctx,entry));
    const refresh=(selector)=>{
      ctx.refresh();
      document.querySelector('#fs-debug-workspace '+selector)?.focus({preventScroll:true});
    };
    root.addEventListener('click',event=>{
      const button=event.target.closest('button');
      if(!button||button.disabled)return;
      const prefs=layout[selectedTool];
      if(button.hasAttribute('data-debug-expand')){
        expanded=!expanded;
        applyLayout(root);
        return;
      }
      if(button.hasAttribute('data-debug-side')||button.hasAttribute('data-debug-collapse')||button.hasAttribute('data-debug-reset')){
        if(button.hasAttribute('data-debug-side'))prefs.sideHidden=!prefs.sideHidden;
        else if(button.hasAttribute('data-debug-collapse'))prefs.collapsed=!prefs.collapsed;
        else {
          Object.assign(prefs,{collapsed:false,sideHidden:false,x:null,y:null});
          expanded=false;
        }
        storeValue(layoutKey,layout);
        applyLayout(root);
        return;
      }
      const next=button.dataset.debugTool;
      if(next&&tools.some(([key])=>key===next)){
        if(next===selectedTool)return;
        release();
        selectedTool=next;
        refresh('[data-debug-tool="'+next+'"]');
      }else if(button.hasAttribute('data-debug-connect')){
        if(active===entry){
          release();
          ctx.audit('断开模拟调试会话',ctx.device.id,'info','诊断',pane.title);
        }else{
          if(!connectedContext(ctx))return;
          const error=pane.validate?.(transport,data,paneContext(ctx,entry));
          if(error){
            if(prefs.collapsed){prefs.collapsed=false;storeValue(layoutKey,layout);applyLayout(root);}
            return ctx.notify(error);
          }
          active=entry;
          pane.onConnect?.(transport,data,paneContext(ctx,entry));
          ctx.audit('建立模拟调试会话',ctx.device.id,'info','诊断',pane.title);
        }
        refresh('[data-debug-connect]');
      }
    });
    root.addEventListener('change',event=>{
      if(!connectedContext(ctx))return;
      const control=event.target;
      if(control.hasAttribute('data-debug-link')&&pane.transports.some(([key])=>key===control.value)&&control.value!==transport){
        release();
        selectedLinks.set(selectedTool,control.value);
        refresh('[data-debug-link]');
      }else if(control.hasAttribute('data-debug-mode')&&active!==entry&&['production','bench'].includes(control.value)){
        entry.mode=control.value;entry.grant=false;
        refresh('[data-debug-mode]');
      }else if(control.hasAttribute('data-debug-grant')&&entry.mode==='bench'){
        entry.grant=control.checked;
        if(entry.grant)ctx.audit('授权本次模拟发送',ctx.device.id,'info','诊断',pane.title);
        refresh('[data-debug-grant]');
      }
    });
  }

  function tick(ctx){
    if(!active)return;
    if(!connectedContext(ctx)||active.key!==stateFor(ctx).key){release();ctx.refresh();return;}
    const root=document.getElementById('fs-debug-workspace');
    if(root)active.pane.tick?.(active.transport,active.data,paneContext(ctx,active),root);
  }

  window.PrototypeDebug={render,bind,tick,release,leave,exitExpanded};
})();
