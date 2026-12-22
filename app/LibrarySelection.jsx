'use client';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {useDeskLocale} from './locale';
import './library-selection.css';

const MIME='application/x-desk-item';
const modified=e=>e.ctrlKey||e.metaKey;
const editing=e=>e instanceof HTMLElement&&(e.isContentEditable||/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName));
const blocked=()=>Boolean(document.querySelector('dialog[open],.workspace[data-layout-phase=edit],.workspace[data-layout-phase=review]'));
const isCard=e=>!!e.target.closest?.('[data-select-card]');
const ignore=e=>!!e.target.closest?.('[data-selection-ignore]');
export function useLibrarySelection({keys,kind}){
 const scope=useRef(null),gesture=useRef(null),skip=useRef(false);
 const [holding,setHolding]=useState(false),[selected,setSelected]=useState([]),[box,setBox]=useState(null);
 const allow=new Set(keys),ids=selected.filter(id=>allow.has(id));
 const active=ids.length>0;
 function stop(){
  const a=gesture.current;gesture.current=null;setBox(null);
  if(a?.captured&&scope.current?.hasPointerCapture(a.id))scope.current.releasePointerCapture(a.id);
 }
 function clear(){stop();setSelected([]);}
 useEffect(()=>{setSelected(s=>s.some(id=>!allow.has(id))?s.filter(id=>allow.has(id)):s);},[keys]);
 useEffect(()=>{
  function down(e){
   if(['Control','Meta'].includes(e.key)&&!editing(e.target)&&!blocked())setHolding(true);
   if(e.key==='Escape'&&(active||gesture.current)&&!e.defaultPrevented&&!blocked()){
    e.preventDefault();e.stopPropagation();clear();
   }
  }
  function up(e){if(['Control','Meta'].includes(e.key))setHolding(modified(e));}
  function blur(){setHolding(false);if(gesture.current){setSelected(gesture.current.base);stop();}}
  window.addEventListener('keydown',down,true);
  window.addEventListener('keyup',up,true);
  window.addEventListener('blur',blur);
  return()=>{window.removeEventListener('keydown',down,true);window.removeEventListener('keyup',up,true);window.removeEventListener('blur',blur);};
 },[active]);
 function toggle(id){setSelected(prev=>prev.includes(id)?prev.filter(i=>i!==id):[...prev,id]);}
 function pointerDown(e){
  skip.current=false;
  if(e.button!==0||!modified(e)||blocked()||ignore(e))return;
  if(!isCard(e)&&e.target.closest?.('button,a,input,select,textarea'))return;
  setHolding(true);
  gesture.current={id:e.pointerId,x:e.clientX,y:e.clientY,base:ids,captured:false};
 }
 function pointerMove(e){
  const a=gesture.current;if(!a||a.id!==e.pointerId)return;
  if(!a.captured){
   if(Math.hypot(e.clientX-a.x,e.clientY-a.y)<7)return;
   try{scope.current.setPointerCapture(e.pointerId);}catch{return;}
   a.captured=true;skip.current=true;
  }
  const left=Math.min(a.x,e.clientX),top=Math.min(a.y,e.clientY),right=Math.max(a.x,e.clientX),bottom=Math.max(a.y,e.clientY);
  setBox({left,top,width:right-left,height:bottom-top});
  const found=Array.from(scope.current.querySelectorAll('[data-select-card]')).filter(node=>{
   const r=node.getBoundingClientRect();
   const clip=node.closest('.knowledgeBody')?.getBoundingClientRect();
   const x1=clip?Math.max(clip.left,r.left):r.left,x2=clip?Math.min(clip.right,r.right):r.right;
   const y1=clip?Math.max(clip.top,r.top):r.top,y2=clip?Math.min(clip.bottom,r.bottom):r.bottom;
   return x1<x2&&y1<y2&&x1<right&&x2>left&&y1<bottom&&y2>top;
  }).map(node=>node.dataset.selectCard);
  const next=[...new Set([...a.base,...found])];
  setSelected(prev=>next.length===prev.length&&next.every((id,i)=>id===prev[i])?prev:next);
 }
 function pointerEnd(e,commit){
  const a=gesture.current;if(a?.id!==e.pointerId)return;
  if(!commit)setSelected(a.base);
  stop();
 }
 function dragStart(e,id){
  if(modified(e)||holding||gesture.current||blocked()){e.preventDefault();return;}
  const refs=(ids.includes(id)?ids:[id]).map(id=>({kind,id}));
  e.dataTransfer.effectAllowed='move';
  e.dataTransfer.setData(MIME,JSON.stringify(refs.length===1?refs[0]:{refs}));
 }
 const surface={
  ref:scope,'data-library-select':holding||box?true:undefined,
  onPointerDownCapture:pointerDown,onPointerMove:pointerMove,onPointerUp:e=>pointerEnd(e,true),onPointerCancel:e=>pointerEnd(e,false),onLostPointerCapture:e=>pointerEnd(e,false),
  onClickCapture:e=>{if(skip.current&&e.detail>0){skip.current=false;e.preventDefault();e.stopPropagation();}},
 };
 function card(id,open){
  return {
   'data-select-card':id,'data-library-selected':ids.includes(id)||undefined,
   'aria-pressed':active||holding?ids.includes(id):undefined,
   draggable:!holding,onDragStart:e=>dragStart(e,id),
   onClick:e=>{if(modified(e)){e.preventDefault();toggle(id);}else open();},
   onKeyDown:e=>{if(modified(e)&&['Enter',' '].includes(e.key)){e.preventDefault();toggle(id);}},
  };
 }
 return {surface,card,ids,clear,box};
}

export function LibrarySelectionOverlay({selection,onBulkArchive,onBulkDelete,onBulkMove}){
 const {t,fa,dir}=useDeskLocale(),{ids,clear,box}=selection;
 if(!box&&!ids.length)return null;
 return createPortal(<>
  {box&&<div className="libraryMarquee" aria-hidden="true" style={box}/>}
  {ids.length>0&&<div className="panel librarySelectionDock" dir={dir} role="group" aria-label={t('عملیات موارد انتخاب‌شده','Selected item actions')}>
   <strong aria-live="polite">{fa(ids.length)} {t('انتخاب‌شده','selected')}</strong>
   {onBulkMove&&<button type="button" onClick={()=>onBulkMove(ids)}>{t('انتقال','Move')}</button>}
   {onBulkArchive&&<button type="button" onClick={()=>onBulkArchive(ids)}>{t('بایگانی','Archive')}</button>}
   {onBulkDelete&&<button type="button" className="libraryDelete" onClick={()=>onBulkDelete(ids)}>{t('حذف','Delete')}</button>}
   <button type="button" onClick={clear} aria-label={t('لغو انتخاب','Clear selection')}>×</button>
  </div>}
 </>,document.body);
}
