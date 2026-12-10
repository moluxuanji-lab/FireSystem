/* Resize controls shared by the local diagnostic views. */
(() => {
  'use strict';

  function limits(root,axis){
    if(axis==='x')return [155,Math.max(155,Math.min(760,Math.floor(root.clientWidth*.56)))];
    return [160,Math.max(160,Math.min(1400,window.innerHeight-84))];
  }

  function bind(root,{size,setSize,resetSize}){
    const refreshers=[];
    for(const handle of root.querySelectorAll('[data-debug-resize]')){
      const axis=handle.dataset.debugResize;
      const horizontal=axis==='x';
      const coordinate=event=>horizontal?event.clientX:event.clientY;
      let drag=null;

      function refresh(){
        const [min,max]=limits(root,axis);
        const actual=size(axis);
        handle.setAttribute('aria-valuemin',min);
        handle.setAttribute('aria-valuemax',max);
        handle.setAttribute('aria-valuenow',Math.min(max,Math.max(min,actual)));
      }
      function resize(value,commit){
        const [min,max]=limits(root,axis);
        setSize(axis,Math.min(max,Math.max(min,Math.round(value))),commit);
        refresh();
      }
      function finish(commit){
        if(!drag)return;
        const {id,initial,moved}=drag;
        drag=null;
        root.classList.remove('dbg-dragging');
        if(moved)resize(commit?size(axis):initial,commit);
        if(handle.hasPointerCapture(id))handle.releasePointerCapture(id);
      }

      handle.addEventListener('pointerdown',event=>{
        if(event.button!==0||drag)return;
        handle.setPointerCapture(event.pointerId);
        handle.focus({preventScroll:true});
        drag={id:event.pointerId,start:coordinate(event),initial:size(axis),moved:false};
        root.classList.add('dbg-dragging');
        event.preventDefault();
      });
      handle.addEventListener('pointermove',event=>{
        if(drag?.id!==event.pointerId)return;
        const distance=coordinate(event)-drag.start;
        if(!drag.moved&&Math.abs(distance)<3)return;
        drag.moved=true;
        resize(drag.initial+distance*(horizontal?-1:1),false);
      });
      handle.addEventListener('pointerup',event=>{
        if(drag?.id===event.pointerId)finish(true);
      });
      for(const type of ['pointercancel','lostpointercapture']){
        handle.addEventListener(type,event=>{
          if(drag?.id===event.pointerId)finish(false);
        });
      }
      handle.addEventListener('keydown',event=>{
        if(event.key==='Escape'&&drag){
          event.preventDefault();
          event.stopPropagation();
          finish(false);
          return;
        }
        const [min,max]=limits(root,axis);
        const step=event.shiftKey?48:16;
        const directions=horizontal?{ArrowLeft:step,ArrowRight:-step}:{ArrowUp:-step,ArrowDown:step};
        const value=event.key==='Home'?min:event.key==='End'?max:
          Object.hasOwn(directions,event.key)?size(axis)+directions[event.key]:null;
        if(value===null)return;
        event.preventDefault();
        resize(value,true);
      });
      handle.addEventListener('dblclick',()=>{resetSize(axis);refresh();});
      handle.addEventListener('focus',refresh);
      refreshers.push(refresh);
      refresh();
    }
    return ()=>refreshers.forEach(refresh=>refresh());
  }

  window.PrototypeDebugLayout={bind};
})();
