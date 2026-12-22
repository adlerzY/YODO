'use client';
import {useCallback,useEffect,useLayoutEffect,useRef} from 'react';
import {collectSelection,rectBetween,sameSelection} from './desk-selection.mjs';

const selectable='[data-select-day],[data-select-task]';

export default function useDeskMarquee({enabled,selectMode,ctrlHeld,days,tasks,onStart,setDays,setTasks,setRect}){
 const config=useRef(null),press=useRef(null),skipClick=useRef(false);
 useLayoutEffect(()=>{config.current={selectMode,ctrlHeld,days,tasks,onStart,setDays,setTasks,setRect};});
 const reset=useCallback(()=>{
  const p=press.current;press.current=null;
  if(p?.active)config.current?.setRect(null);
  if(p?.target.hasPointerCapture?.(p.pointerId))p.target.releasePointerCapture(p.pointerId);
 },[]);
 useEffect(()=>{
  if(!enabled)return;
  function geometry(){
   const scroller=document.querySelector('.chartScroll')?.getBoundingClientRect();
   return Array.from(document.querySelectorAll(selectable),el=>{
    if(el.closest('details:not([open])'))return null;
    const r=el.getBoundingClientRect();
    const clip=scroller&&el.closest('.chartScroll')?scroller:null;
    const left=Math.max(r.left,clip?.left??-Infinity),right=Math.min(r.right,clip?.right??Infinity);
    if(right<=left||r.bottom<=r.top)return null;
    return {day:el.dataset.selectDay,task:el.dataset.selectTask,rect:{left:left+scrollX,right:right+scrollX,top:r.top+scrollY,bottom:r.bottom+scrollY}};
   }).filter(Boolean);
  }
  function down(e){
   skipClick.current=false;
   if(e.button!==0||e.pointerType!=='mouse'||!(e.target instanceof Element))return;
   const c=config.current;
   if(!(c.selectMode||c.ctrlHeld||e.ctrlKey||e.metaKey))return;
   const cell=e.target.closest(selectable);
   if(e.target.closest('.batchBar,.popFrame,.categoryLegend,.deskHelpPanel,dialog')||(!cell&&e.target.closest('button,input,textarea,select,a,summary,label,[contenteditable=true]')))return;
   reset();
   press.current={target:cell||e.target,pointerId:e.pointerId,x:e.clientX+scrollX,y:e.clientY+scrollY,lastX:e.clientX,lastY:e.clientY,baseDays:[...c.days],baseTasks:[...c.tasks],active:false};
   e.preventDefault();
  }
  function paint(p){
   const b=rectBetween(p.x,p.y,p.lastX+scrollX,p.lastY+scrollY);
   const c=config.current;
   c.setRect({left:b.left-scrollX,top:b.top-scrollY,width:b.width,height:b.height});
   const result=collectSelection(p.targets,b,p.baseDays,p.baseTasks);
   c.setDays(old=>sameSelection(old,result.days)?old:result.days);
   c.setTasks(old=>sameSelection(old,result.tasks)?old:result.tasks);
  }
  function move(e){
   const p=press.current;
   if(!p||e.pointerId!==p.pointerId)return;
   if(e.buttons===0){reset();return;}
   p.lastX=e.clientX;p.lastY=e.clientY;
   if(!p.active){
    if(Math.hypot(p.lastX+scrollX-p.x,p.lastY+scrollY-p.y)<6)return;
    p.active=true;skipClick.current=true;p.targets=geometry();
    config.current.onStart();
    try{p.target.setPointerCapture?.(p.pointerId);}catch{}
   }
   e.preventDefault();paint(p);
  }
  function scroll(){const p=press.current;if(p?.active){p.targets=geometry();paint(p);}}
  function up(e){if(press.current?.pointerId===e.pointerId)reset();}
  function click(e){if(skipClick.current&&e.detail!==0){skipClick.current=false;e.preventDefault();e.stopImmediatePropagation();}}
  const handlers=[['pointerdown',down],['pointermove',move],['pointerup',up],['pointercancel',up],['click',click],['scroll',scroll],['blur',reset]];
  for(const [event,handler] of handlers)window.addEventListener(event,handler,{capture:true,passive:false});
  return()=>{for(const [event,handler] of handlers)window.removeEventListener(event,handler,true);reset();};
 },[enabled,reset]);
 return reset;
}