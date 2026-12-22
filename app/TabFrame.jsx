'use client';
import {useLayoutEffect,useRef} from 'react';
import './tab-frame-fix.css';

export default function TabFrame({as:Element='div',active,className='',children,...props}){
 const ref=useRef(null),previous=useRef(active);
 useLayoutEffect(()=>{
  const root=ref.current;
  // Font loading, initial restoration and resize should not slide the highlight.
  const changed=previous.current!==active;
  previous.current=active;
  if(changed)root.dataset.frameMoving='true';
  function settled(e){
   if(e.target===root&&e.pseudoElement==='::before'&&e.propertyName==='transform')delete root.dataset.frameMoving;
  }
  root.addEventListener('transitionend',settled);
  const tabs=[...root.children].filter(el=>el.tagName==='BUTTON');
  function measure(){
   const selected=tabs.find(el=>el.getAttribute('aria-selected')==='true'||el.getAttribute('aria-current')==='page'||el.getAttribute('aria-pressed')==='true');
   if(!selected||!selected.offsetWidth||!selected.offsetHeight){
    delete root.dataset.frameReady;
    return;
   }
   // Offsets are relative to the frame's padding box, including in RTL.
   // Unlike screen coordinates, these are unaffected by popup scaling.
   root.style.setProperty('--tab-x',selected.offsetLeft+'px');
   root.style.setProperty('--tab-y',selected.offsetTop+'px');
   root.style.setProperty('--tab-w',selected.offsetWidth+'px');
   root.style.setProperty('--tab-h',selected.offsetHeight+'px');
   root.dataset.frameReady='true';
  }
  measure();
  if(!window.ResizeObserver)return()=>root.removeEventListener('transitionend',settled);
  const observer=new ResizeObserver(measure);observer.observe(root);tabs.forEach(el=>observer.observe(el));
  return()=>{observer.disconnect();root.removeEventListener('transitionend',settled)};
 },[active,children]);
 return <Element {...props} className={'tabFrame tabFrameMeasured '+className} ref={ref}>{children}</Element>;
}
