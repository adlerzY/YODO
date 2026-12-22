'use client';
import {useEffect,useRef,useState} from 'react';
const zoomClamp=value=>Math.max(.35,Math.min(1.7,value));
const editable=el=>el instanceof Element&&el.closest('input,textarea,select,[contenteditable=true]');
const interactive=el=>el instanceof Element&&el.closest('button,a,input,textarea,select,[contenteditable=true],.canvasCard,.canvasEdgeLabel');
export function useCanvasViewport(viewport,zoom,setZoom,{onClear,onArrow}={}){
 const current=useRef(zoom),callbacks=useRef({onClear,onArrow}),space=useRef(false),drag=useRef(null),[panning,setPanning]=useState(false),[panReady,setPanReady]=useState(false),[tracking,setTracking]=useState(false),[size,setSize]=useState({width:0,height:0});
 current.current=zoom;callbacks.current={onClear,onArrow};
 useEffect(()=>{
  const el=viewport.current;if(!el)return;
  const section=el.closest('.deskCanvas');let trackingTimer;const track=()=>{setTracking(true);clearTimeout(trackingTimer);trackingTimer=setTimeout(()=>setTracking(false),250)};el.addEventListener('scroll',track,{passive:true});
  const resize=()=>setSize(s=>s.width===el.clientWidth&&s.height===el.clientHeight?s:{width:el.clientWidth,height:el.clientHeight});
  const observer=new ResizeObserver(resize);observer.observe(el);resize();
  function changeZoom(next,x=el.clientWidth/2,y=el.clientHeight/2){
   const old=current.current;next=zoomClamp(next);if(Math.abs(next-old)<.0001)return;
   const wx=(el.scrollLeft+x)/old,wy=(el.scrollTop+y)/old;
   track();current.current=next;setZoom(next);requestAnimationFrame(()=>el.scrollTo({left:wx*next-x,top:wy*next-y,behavior:'instant'}));
  }
  function down(e){
   if(e.defaultPrevented||e.isComposing||document.querySelector('dialog[open],[aria-modal=true]'))return;
   if(e.target instanceof Element&&!section?.contains(e.target)&&e.target!==document.body&&e.target!==document.documentElement)return;
   const key=e.key;
   if((e.ctrlKey||e.metaKey)&&!e.altKey&&['+','=','-','_','0','Add','Subtract'].includes(key)){
    e.preventDefault();e.stopPropagation();changeZoom(key==='0'?1:current.current*(['-','_','Subtract'].includes(key)?1/1.15:1.15));return;
   }
   if(editable(e.target)||e.ctrlKey||e.metaKey||e.altKey)return;
   if(e.code==='Space'&&!e.repeat&&!e.target?.closest?.('button,a')){e.preventDefault();space.current=true;setPanReady(true);return;}
   const axis={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[key];
   if(!axis||e.target?.closest?.('.canvasForm,.canvasViewSettings,.canvasBoardMenu,.canvasRelationList'))return;
   e.preventDefault();if(callbacks.current.onArrow?.(axis,e.shiftKey))return;
   const step=e.shiftKey?220:70;el.scrollBy({left:axis[0]*step,top:axis[1]*step,behavior:'instant'});
  }
  function up(e){if(e.code==='Space'){space.current=false;setPanReady(false)}}
  function reset(){space.current=false;drag.current=null;setPanReady(false);setPanning(false)}
  function wheel(e){
   if(!e.ctrlKey&&!e.metaKey)return;
   e.preventDefault();const r=el.getBoundingClientRect(),x=Math.max(0,Math.min(el.clientWidth,e.clientX-r.left)),y=Math.max(0,Math.min(el.clientHeight,e.clientY-r.top));
   changeZoom(current.current*Math.exp(-e.deltaY*.0017),x,y);
  }
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset);section?.addEventListener('wheel',wheel,{passive:false});
  return()=>{clearTimeout(trackingTimer);el.removeEventListener('scroll',track);observer.disconnect();window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset);section?.removeEventListener('wheel',wheel);}
 },[viewport,setZoom]);
 function start(e){
  if(e.isPrimary===false||drag.current||e.button!==1&&e.button!==0)return;
  if(editable(e.target)||e.button===0&&!space.current&&interactive(e.target))return;
  e.preventDefault();e.stopPropagation();const v=viewport.current;
  if(e.button===0&&!space.current)callbacks.current.onClear?.();
  v.focus({preventScroll:true});drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,left:v.scrollLeft,top:v.scrollTop,moved:false};
  v.setPointerCapture(e.pointerId);
 }
 function move(e){const d=drag.current,v=viewport.current;if(d?.id!==e.pointerId||!v)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<4)return;d.moved=true;setPanning(true);e.preventDefault();e.stopPropagation();v.scrollLeft=d.left-(e.clientX-d.x);v.scrollTop=d.top-(e.clientY-d.y)}
 function finish(e){if(drag.current?.id!==e.pointerId)return;e.stopPropagation();drag.current=null;setPanning(false)}
 return {panning,panReady,tracking,size,events:{onPointerDownCapture:start,onPointerMoveCapture:move,onPointerUpCapture:finish,onPointerCancelCapture:finish,onLostPointerCapture:finish}};
}
