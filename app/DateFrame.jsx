'use client';
import {useLayoutEffect,useRef} from 'react';
import './date-frame.css';

/** One physical frame per grid, repositioned rather than recreated on selection. */
export default function DateFrame({target,version,kind}){
 const ref=useRef(null);
 useLayoutEffect(()=>{
  const frame=ref.current,grid=frame?.parentElement;
  if(!grid)return;
  let raf=0,watched=null;
  function measure(){
   const cell=grid.querySelector(kind==='month'?'.day[aria-pressed="true"]':'.mark.picked');
   if(!cell||!cell.offsetWidth||!cell.offsetHeight){delete frame.dataset.ready;delete frame.dataset.motion;return;}
   if(watched!==cell){if(watched)observer?.unobserve(watched);watched=cell;observer?.observe(cell);}
   const first=!frame.hasAttribute('data-ready');
   frame.style.setProperty('--frame-x',cell.offsetLeft+'px');
   frame.style.setProperty('--frame-y',cell.offsetTop+'px');
   frame.style.setProperty('--frame-w',cell.offsetWidth+'px');
   frame.style.setProperty('--frame-h',cell.offsetHeight+'px');
   frame.dataset.ready='true';
   if(first||!frame.hasAttribute('data-motion')){cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{frame.dataset.motion='true';});}
  }
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  measure();observer?.observe(grid);
  if(!observer)window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);cancelAnimationFrame(raf);};
 },[target,version,kind]);
 return <span aria-hidden="true" className={'dateSelectionFrame '+kind+'SelectionFrame'} ref={ref}/>;
}

/** Only a change of visible period produces a tiny directional page transition. */
export function useDatePageMotion(root,period,anchor,selector){
 const last=useRef(null);
 useLayoutEffect(()=>{
  const previous=last.current;
  last.current={period,anchor};
  if(!previous||previous.period===period||!anchor||!previous.anchor||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const target=root.current?.querySelector(selector);
  if(!target?.animate)return;
  const sign=anchor>previous.anchor?1:-1;
  const animation=target.animate([{opacity:.82,transform:'translateX('+(sign*9)+'px)'},{opacity:1,transform:'translateX(0)'}],{duration:210,easing:'cubic-bezier(.22,.82,.22,1)'});
  return()=>animation.cancel();
 },[root,period,anchor,selector]);
}
