'use client';
import {useEffect,useId,useRef,useState} from 'react';

export default function DockPicker({label,placeholder,value,options,onChange,addLabel,onAdd}){
 const [open,setOpen]=useState(false),[placement,setPlacement]=useState({}),root=useRef(null),trigger=useRef(null),list=useRef(null),id=useId();
 const current=options.find(option=>option.id===value);
 function show(focus=false){
  const r=trigger.current.getBoundingClientRect();
  const below=r.top<Math.min(280,window.innerHeight/2);
  setPlacement({below,right:r.right>=188,max:Math.min(260,Math.max(98,below?window.innerHeight-r.bottom-15:r.top-15))});
  setOpen(true);
  if(focus)requestAnimationFrame(()=>list.current?.querySelector('[aria-pressed=true], button')?.focus());
 }
 function finish(action,focus=true){setOpen(false);action?.();if(focus)trigger.current?.focus()}
 useEffect(()=>{
  if(!open)return;
  const dismiss=e=>{if(!root.current?.contains(e.target))setOpen(false)};
  document.addEventListener('pointerdown',dismiss);return()=>document.removeEventListener('pointerdown',dismiss);
 },[open]);
 return <div ref={root} className="dockPicker" onBlur={e=>{if(e.relatedTarget&&!e.currentTarget.contains(e.relatedTarget))setOpen(false)}} onKeyDown={e=>{
  if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();finish();return}
  if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;
  e.preventDefault();if(!open){show(true);return}
  const buttons=[...(list.current?.querySelectorAll('button')||[])],at=buttons.indexOf(document.activeElement);
  const target=e.key==='Home'?0:e.key==='End'?buttons.length-1:e.key==='ArrowDown'?(at+1)%buttons.length:(at<0?buttons.length-1:(at+buttons.length-1)%buttons.length);
  buttons[target]?.focus();
 }}>
  <button type="button" className="dockPickerTrigger" aria-label={label} aria-controls={open?id:undefined} aria-expanded={open} ref={trigger} onClick={()=>open?setOpen(false):show()}>
   {current?.tone&&<i aria-hidden="true" style={{background:current.tone}}/>}<span>{current?.name||placeholder}</span><span className="dockPickerChevron" aria-hidden="true">⌄</span>
  </button>
  {open&&<div className="dockPickerMenu panel" id={id} role="group" aria-label={label} ref={list} data-below={placement.below||undefined} data-align-left={!placement.right||undefined} style={{'--dock-picker-max':placement.max+'px'}}>
   <div className="dockPickerOptions">{options.map(option=><button type="button" key={option.id} aria-pressed={option.id===value} onClick={()=>finish(()=>onChange(option.id))}>{option.tone&&<i style={{background:option.tone}} aria-hidden="true"/>}<span>{option.name}</span>{option.id===value&&<span className="dockPickerCheck" aria-hidden="true">✓</span>}</button>)}</div>
   <button type="button" className="dockPickerAdd" onClick={()=>finish(onAdd,false)}>{addLabel}</button>
  </div>}
 </div>;
}
