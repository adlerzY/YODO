'use client';
import {useId,useLayoutEffect,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import './focus-overflow.css';

function getRows(content){
 return Array.from(content.querySelectorAll(':scope > ul > li,:scope > p,:scope > details > summary,:scope > details[open] > ul > li'));
}

export default function FocusOverflow({children,resetKey}){
 const {t}=useDeskLocale(),id=useId(),root=useRef(null),body=useRef(null),content=useRef(null),actions=useRef(null),measureRef=useRef(null);
 const clipped=useRef(new Set()),[expanded,setExpanded]=useState(false),[sizes,setSizes]=useState({overflow:false,collapsed:0,expanded:0});
 function setClipped(rows){
  const next=new Set(rows);
  for(const node of clipped.current)if(!next.has(node)){node.removeAttribute('data-focus-clipped');node.removeAttribute('inert');}
  for(const node of next)if(!clipped.current.has(node)){node.setAttribute('data-focus-clipped','');node.setAttribute('inert','');}
  clipped.current=next;
 }
 useLayoutEffect(()=>{
  setExpanded(false);
  if(body.current)body.current.scrollTop=0;
 },[resetKey]);
 useLayoutEffect(()=>{
  const box=root.current,inner=content.current,footer=actions.current;
  if(!box||!inner||!footer)return;
  const narrow=window.matchMedia('(max-width:850px)');
  function measure(){
   const available=box.clientHeight;
   const natural=inner.offsetHeight;
   const overflow=!narrow.matches&&available>0&&natural>available+1;
   let collapsed=0,expandedSize=0;
   if(overflow){
    expandedSize=Math.max(0,available-footer.offsetHeight);
    const rect=inner.getBoundingClientRect(),scale=rect.height&&natural?rect.height/natural:1;
    const rows=getRows(inner),hidden=[];
    let firstHidden=false;
    for(const row of rows){
     const boundary=Math.ceil((row.getBoundingClientRect().bottom-rect.top)/scale);
     if(firstHidden||boundary>expandedSize){firstHidden=true;hidden.push(row);}
     else collapsed=Math.max(collapsed,boundary);
    }
    if(!rows.length)collapsed=expandedSize;
    setClipped(expanded?[]:hidden);
    if(!expanded&&body.current.scrollTop)body.current.scrollTop=0;
   }else setClipped([]);
   setSizes(last=>last.overflow===overflow&&last.collapsed===collapsed&&last.expanded===expandedSize?last:{overflow,collapsed,expanded:expandedSize});
  }
  measureRef.current=measure;
  measure();
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  observer?.observe(box);observer?.observe(inner);observer?.observe(footer);
  window.addEventListener('resize',measure);
  narrow.addEventListener?.('change',measure);
  return ()=>{
   measureRef.current=null;observer?.disconnect();window.removeEventListener('resize',measure);narrow.removeEventListener?.('change',measure);
  };
 },[expanded,resetKey]);
 useLayoutEffect(()=>{measureRef.current?.();},[children]);
 useLayoutEffect(()=>()=>{setClipped([]);},[]);
 const height=sizes.overflow?(expanded?sizes.expanded:sizes.collapsed):undefined;
 return <div ref={root} className="focusOverflow" data-overflow={sizes.overflow||undefined}>
  <div id={id} ref={body} className="focusOverflowBody" data-expanded={expanded&&sizes.overflow||undefined} style={height!==undefined?{height}:undefined}>
   <div ref={content} className="focusOverflowContent">{children}</div>
  </div>
  <div ref={actions} className="focusOverflowActions" data-visible={sizes.overflow||undefined}>
   <button type="button" disabled={!sizes.overflow} aria-controls={id} aria-expanded={expanded&&sizes.overflow} onClick={()=>setExpanded(open=>!open)}>
    {expanded?t('نمایش کمتر','Show less'):t('نمایش بیشتر','Show more')}
    <svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{rotate:expanded?'180deg':undefined}}><path d="m3.5 6 4.5 4 4.5-4"/></svg>
   </button>
  </div>
 </div>;
}

