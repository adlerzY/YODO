'use client';
import {useDeskLocale} from './locale';
import {useLayoutEffect,useRef} from 'react';
import './workspace-tabs.css';
function Glyph({type}){const shapes={sidebar:'M3 4h18v16H3zM9 4v16',home:'M3 11 12 3l9 8v10h-6v-7H9v7H3z',note:'M5 3h10l4 4v14H5zM14 3v5h5m-11 4h8m-8 4h6',board:'M3 4h8v6H3zM13 14h8v6h-8zM11 7h6v7',close:'m6 6 12 12M18 6 6 18',plus:'M12 5v14M5 12h14',document:'M5 3h10l4 4v14H5zM14 3v5h5M8 11h8m-8 4h8m-8 3h5',search:'M10 17a7 7 0 1 1 0-14 7 7 0 0 1 0 14Zm5-2 6 6',blank:'M5 4h14v16H5zM9 12h6m-3-3v6'};return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={shapes[type]}/></svg>}
export default function WorkspaceTabs({tabs,active,home,side,explorerOpen,onHome,onOpen,onClose,onNew,onToggleExplorer}){
 const {t}=useDeskLocale();
 function navigateTabs(event){
  const current=event.target.closest('[role=tab]');
  if(!current||event.altKey||event.metaKey||event.ctrlKey)return;
  const buttons=Array.from(strip.current.querySelectorAll('[role=tab]'));
  const index=buttons.indexOf(current),step=getComputedStyle(strip.current).direction==='rtl'?-1:1;
  const target={Home:0,End:buttons.length-1,ArrowLeft:index-step,ArrowRight:index+step}[event.key];
  if(!Number.isInteger(target))return;
  event.preventDefault();
  const next=buttons[(target+buttons.length)%buttons.length];
  next.focus({preventScroll:true});next.click();
 }
 const root=useRef(null),strip=useRef(null),frame=useRef(null),previous=useRef(null);
 const activeKey=home?'home':active?active.kind+':'+active.id:'none',tabOrder=tabs.map(r=>r.kind+':'+r.id).join('|');
 useLayoutEffect(()=>{
  const el=root.current,scroller=strip.current,outline=frame.current;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const items=Array.from(scroller.querySelectorAll('[data-frame-key]'));
  const selected=items.find(n=>n.dataset.frameKey===activeKey);
  const prior=previous.current,rects=new Map();
  const plus=el.querySelector('.deskNewFileTab');
  for(const node of [...items,plus]){
   rects.set(node.dataset.frameKey||'plus',{left:node.offsetLeft,width:node.offsetWidth});
  }
  const current=rects.get(activeKey);
  const old=prior?.rects.get(prior.active);
  const moving=!reduced&&old&&prior.active!==activeKey;
  // In RTL a growing strip also moves its physical left edge.
  const width=scroller.clientWidth;
  const shift=prior&&getComputedStyle(scroller).direction==='rtl'?width-prior.width:0;
  previous.current={active:activeKey,rects,order:tabOrder,width};
  const motions=[];
  const timing={duration:225,easing:'cubic-bezier(.22,.78,.22,1)'};
  const move=(node,frames)=>motions.push(node.animate(frames,timing));
  if(!reduced&&prior&&prior.order!==tabOrder){
   // Move existing controls into their new slots without animating flex widths.
   for(const node of [...items,plus]){
    const key=node.dataset.frameKey||'plus',before=prior.rects.get(key),after=rects.get(key);
    if(!before)move(node,[{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}]);
    else{
     const dx=before.left-after.left+(node===plus?0:shift);
     if(dx)move(node,[{translate:dx+'px 0'},{translate:'0 0'}]);
    }
   }
  }
  if(selected&&current){
   if(moving){
    // Position in scroll coordinates so the same outline follows an off-screen tab.
    el.dataset.frameMoving='true';
    outline.style.top=selected.offsetTop+'px';
    outline.style.height=selected.offsetHeight+'px';
    const pose=rect=>({transform:'translateX('+rect.left+'px)',width:rect.width+'px'});
    move(outline,[pose({...old,left:old.left+shift}),pose(current)]);
    motions.at(-1).onfinish=()=>{delete el.dataset.frameMoving};
   }
   const reveal=instant=>{
    const x=selected.offsetLeft-scroller.scrollLeft,w=selected.offsetWidth;
    const dx=x<3?x-3:x+w>scroller.clientWidth-3?x+w-scroller.clientWidth+3:0;
    if(dx)scroller.scrollBy({left:dx,behavior:instant?'instant':'smooth'});
   };
   reveal(reduced||!prior||prior.order!==tabOrder);
   let measured=width;
   const observer=new ResizeObserver(()=>{
    if(measured===scroller.clientWidth)return;
    measured=scroller.clientWidth;
    previous.current.width=measured;
    for(const node of [...items,plus])rects.set(node.dataset.frameKey||'plus',{left:node.offsetLeft,width:node.offsetWidth});
    reveal(true);
   });
   observer.observe(scroller);
   return ()=>{observer.disconnect();delete el.dataset.frameMoving;for(const m of motions){m.onfinish=null;m.cancel()}};
  }
  return ()=>motions.forEach(m=>m.cancel());
 },[activeKey,tabOrder,explorerOpen,side]);
 return <div ref={root} className="deskWorkspaceTabs" data-explorer-side={side} data-explorer-open={explorerOpen||undefined}>
 {!explorerOpen&&<button className="workspaceExplorerToggle" type="button" aria-controls="explorer-content" aria-expanded={false} aria-label={t('باز کردن نوار کناری','Show sidebar')} title={t('باز کردن نوار کناری','Show sidebar')} onClick={onToggleExplorer}><Glyph type="sidebar"/></button>}
 <div ref={strip} className="deskWorkspaceTabScroll" role="tablist" onKeyDown={navigateTabs} aria-label={t('تب‌های باز','Open tabs')}>
 <span ref={frame} className="deskTabIndicator" aria-hidden="true"/>
 <button data-frame-key="home" className="deskWorkspaceHome" type="button" role="tab" aria-selected={home} aria-label={t('خانه','Home')} title={t('خانه','Home')} onClick={onHome}><Glyph type="home"/></button>
 {tabs.map(r=><div key={r.kind+':'+r.id} className="deskFileTab" data-frame-key={r.kind+':'+r.id} data-active={active?.id===r.id&&active?.kind===r.kind||undefined}><button type="button" role="tab" aria-selected={!!active&&active.id===r.id&&active.kind===r.kind} className="deskFileTabOpen" onClick={()=>onOpen(r)} title={r.name}><Glyph type={r.kind==='board'?'board':r.kind==='new'?'blank':'note'}/><span>{r.name}</span></button><button type="button" className="deskFileTabClose" aria-label={t('بستن تب ','Close tab ')+r.name} onClick={()=>onClose(r)}><Glyph type="close"/></button></div>)}
 </div>
 <button type="button" className="deskNewFileTab" title={t('تب جدید','New tab')} aria-label={t('تب جدید','New tab')} onClick={onNew}><Glyph type="plus"/></button>
 </div>
}
export function NewTabLanding({onChoose,children}){
 const {t}=useDeskLocale();
 return <section className="deskNewTabLanding" aria-label={t('تب جدید','New tab')}><div className="deskNewTabActions">
 {[
 ['note','note',t('یادداشت جدید','New note')],
 ['document','document',t('سند جامع جدید','New document')],
 ['board','board',t('بوم جدید','New canvas')],
 ['search','search',t('رفتن به فایل','Go to file')]
 ].map(([kind,icon,label])=><button type="button" key={kind} onClick={()=>onChoose(kind)}><Glyph type={icon}/><span>{label}</span>{kind==='search'&&<kbd>Ctrl K</kbd>}</button>)}
 {children}</div></section>;
}
