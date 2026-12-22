'use client';
import {useDeskLocale} from './locale';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {deskDragPreview,deskDragScroll,deskDragTarget,moveDeskPanel,panelLabels,panelKeys} from './desk-layout.mjs';
import './desk-layout.css';

export default function DeskLayoutControls({layout,phase,onOpen,onFinish,onResume,onSave,onCancel,onToggle,scope="desk",onView,explorerSide="auto",onExplorerSide,explorerSideLocked,onFolderView}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;const localizedPanel=id=>t(panelLabels[id],({planner:"Planner",focus:"Focus",annual:"Annual activity",calendar:"Calendar"})[id]||id);
 const trigger=useRef(null),dock=useRef(null),phaseButton=useRef(null),offsetRef=useRef(null),drag=useRef(null);
 const [offset,setOffset]=useState(null);
 useEffect(()=>{
  if(!phase){setOffset(null);offsetRef.current=null;drag.current=null;return;}
  phaseButton.current?.focus({preventScroll:true});
 },[phase]);
 const exit=action=>()=>{action();trigger.current?.focus({preventScroll:true})};
 function dockDrag(e){
  if(e.button!==0||drag.current)return; if(e.target.closest("button,input,textarea,select,label,a,[role=button]")&&!e.target.closest(".deskDockGrip"))return; e.preventDefault();
  const r=dock.current.getBoundingClientRect();
  drag.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function dockMove(e){
  const origin=drag.current,node=dock.current;if(origin?.id!==e.pointerId||!node)return;
  const x=Math.max(8,Math.min(innerWidth-node.offsetWidth-8,e.clientX-origin.x)),y=Math.max(8,Math.min(innerHeight-node.offsetHeight-8,e.clientY-origin.y));
  offsetRef.current={x,y};setOffset(offsetRef.current);
 }
 function endDockDrag(e){if(drag.current?.id===e.pointerId)drag.current=null;}
 return <div className="deskLayoutControl">
  <button type="button" ref={trigger} className="headerSettings deskLayoutTrigger" data-side-label={t("چیدمان","Layout")} aria-label={t("ویرایش چیدمان","Edit layout")} title={phase?t("لغو ویرایش چیدمان","Cancel layout editing"):t("ویرایش چیدمان","Edit layout")} aria-expanded={!!phase} aria-controls={phase?'desk-layout-dock':undefined} data-editing={phase||undefined} onClick={phase?exit(onCancel):onOpen}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18m-7 0v11"/></svg></button>
  {phase&&createPortal(<div dir={lang==="en"?"ltr":"rtl"} id="desk-layout-dock" ref={dock} className="deskLayoutDock panel" onPointerDown={dockDrag} onPointerMove={dockMove} onPointerUp={endDockDrag} onPointerCancel={endDockDrag} onLostPointerCapture={endDockDrag} role="group" aria-label={t("ویرایش چیدمان میز کار","Edit desk layout")} style={offset?{left:offset.x,top:offset.y,right:'auto',bottom:'auto',translate:'none'}:undefined}>
   <button type="button" className="deskGripDots deskDockGrip" tabIndex={-1} aria-label={t("جابه‌جایی نوار چیدمان","Move layout toolbar")} title={t("نوار را بکشید","Drag the toolbar")} onDoubleClick={()=>setOffset(null)} >⠿</button>
   <div className="deskLayoutDockHeading"><strong> {scope==="desk"?t("چیدمان میز کار","Desk layout"):t("چیدمان صفحه","Page layout")} </strong><small>{phase==='edit'?(scope==="desk"?t("هرجای پنل را بگیرید و بکشید","Drag from anywhere on a panel"):t("نمایش محتوا و هدر را تغییر دهید","Customize content and header")):t("ذخیره یا بازگشت به ویرایش","Save or return to editing")}</small></div>
   {phase==='edit'&&scope==='desk'&&<div className="deskLayoutSwitches">{panelKeys.map(k=><label key={k}><input type="checkbox" role="switch" checked={layout.visible[k]} onChange={()=>onToggle(k)}/><span>{localizedPanel(k)}</span></label>)}</div>}
   {phase==='edit'&&scope!=='desk'&&<div className="deskLayoutViewSwitch"><button type="button" aria-pressed={layout.views?.[scope]===(scope==='canvasTools'?'right':'grid')} onClick={()=>{if(layout.views?.[scope]!== (scope==='canvasTools'?'right':'grid'))onView()}}>{scope==='canvasTools'?t('ابزار راست','Tools right'):t('کارت‌ها','Cards')}</button><button type="button" aria-pressed={layout.views?.[scope]===(scope==='canvasTools'?'left':'list')} onClick={()=>{if(layout.views?.[scope]!== (scope==='canvasTools'?'left':'list'))onView()}}>{scope==='canvasTools'?t('ابزار چپ','Tools left'):t('فهرست','List')}</button></div>}{phase==='edit'&&scope!=='desk'&&!explorerSideLocked&&<div className="deskLayoutViewSwitch deskExplorerSideOptions" aria-label={t('سمت منوی محتوا','Explorer side')}><small>{t('منو','Explorer')}</small>{[['auto',t('خودکار','Auto')],['left',t('چپ','Left')],['right',t('راست','Right')]].map(([side,label])=><button type="button" key={side} aria-pressed={explorerSide===side} onClick={()=>onExplorerSide?.(side)}>{label}</button>)}</div>}{phase==='edit'&&['bank','board'].includes(scope)&&onFolderView&&<div className="deskLayoutViewSwitch deskFolderViewOptions" role="group" aria-label={t('اندازهٔ کارت پوشه‌ها','Folder card size')}><small>{t('پوشه‌ها','Folders')}</small>{[['compact',t('فشرده','Compact')],['large',t('بزرگ','Large')]].map(([value,label])=><button type="button" key={value} aria-pressed={layout.views?.folderCards===value} onClick={()=>{if(layout.views?.folderCards!==value)onFolderView(value);}}>{label}</button>)}</div>}<div className="deskLayoutActions">{phase==='edit'?<button type="button" ref={phaseButton} className="primary" onClick={onFinish}> {t("پایان ویرایش","Finish editing")} </button>:<><button type="button" ref={phaseButton} className="primary" onClick={exit(onSave)}> {t("تأیید و ذخیره","Confirm and save")} </button><button type="button" onClick={onResume}> {t("بازگشت","Back")} </button></>}<button type="button" onClick={exit(onCancel)}> {t("لغو","Cancel")} </button></div>
  </div>,document.body)}
 </div>;
}

const directionNames={
 left:['چپ','left'],right:['راست','right'],up:['بالا','up'],down:['پایین','down']
};
const directionRotation={right:0,down:90,left:180,up:270};
function availableMoves(item,layout,narrow=false){
 const show=layout?.visible;
 if(!show?.[item])return [];
 const annualAbove=layout.annual==='above';
 if(item==='annual'){
  const direction=annualAbove?'down':'up';
  return show.calendar||show.focus?[{key:'annual',direction,action:direction}]:[];
 }
 const result=[],other=item==='calendar'?'focus':'calendar';
 if(show[other]){
  const isLeft=(item==='calendar')===(layout.side==='calendar-left');
  const action=isLeft?'right':'left';
  result.push({key:'peer',direction:narrow?(isLeft?'up':'down'):action,action});
 }
 if(show.annual){
  const direction=annualAbove?'up':'down';
  // On narrow layouts prefer the adjacent side panel if it occupies that edge.
  if(!result.some(move=>move.direction===direction))result.push({key:'annual',direction,action:direction});
 }
 return result;
}
function ArrowMoves({moves,label,t,mode,onMove}){
 if(!moves.length)return null;
 return <div className="deskLayoutArrowSet" data-layout-arrow-mode={mode} role="group" aria-label={t('جابجایی ','Move ')+label}>
  {moves.map(({key,direction,action})=>{
   const name=t('انتقال ','Move ')+label+t(' به ',' ')+t(...directionNames[direction]);
   return <button type="button" className="deskLayoutArrow" data-direction={direction} key={key} aria-label={name} title={name} onClick={e=>{e.stopPropagation();onMove(action);}}>
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" style={{rotate:directionRotation[direction]+'deg'}} aria-hidden="true"><path d="M4 12h15m-6-6 6 6-6 6"/></svg>
   </button>;
  })}
 </div>;
}

export function DeskLayoutGrip({item,onMove,layout,onPreview,onGestureCommit}){
 const {t}=useDeskLocale(),label=t(panelLabels[item],({focus:"Focus",annual:"Annual activity",calendar:"Calendar"})[item]||item);
 const drag=useRef(null),[ghost,setGhost]=useState(null);
 const move=d=>onMove(item,d);
 useEffect(()=>()=>{if(drag.current?.raf)cancelAnimationFrame(drag.current.raf);},[]);
 function target(origin,point){
  const scroll=window.scrollY-origin.scrollY;
  const boxes=Object.fromEntries(Object.entries(origin.boxes).map(([id,b])=>[id,{...b,top:b.top-scroll,bottom:b.bottom-scroll}]));
  return deskDragTarget(item,origin,point,boxes,origin.vertical);
 }
 function preview(origin,drop){
  const direction=drop?.direction||null;
  if(origin.direction===direction)return;
  origin.direction=direction;
  if(onPreview&&origin.layout)onPreview(direction?moveDeskPanel(origin.layout,item,direction):origin.layout,{record:false});
 }
 function draw(origin){
  const {point,rect}=origin,drop=target(origin,point);
  setGhost({drop,frame:deskDragPreview(rect,origin,point,{width:innerWidth,height:innerHeight})});
  preview(origin,drop);
 }
 function autoScroll(origin){
  if(drag.current!==origin||!origin.moving)return;
  const amount=deskDragScroll(origin.point.y,innerHeight);
  if(!amount){origin.raf=null;return;}
  const before=scrollY;
  window.scrollBy({top:amount,behavior:'instant'});
  if(before!==scrollY)draw(origin);
  origin.raf=requestAnimationFrame(()=>autoScroll(origin));
 }
 function start(e){
  if(e.button!==0||e.isPrimary===false||drag.current)return;
  const root=e.currentTarget.closest('.workspace'),panel=e.currentTarget.closest('[data-layout-panel]');
  if(!root||!panel)return;
  e.stopPropagation();
  if(e.currentTarget.classList.contains('deskLayoutSurface'))e.preventDefault();
  e.currentTarget.setPointerCapture(e.pointerId);
  const boxes=Object.fromEntries(Array.from(root.querySelectorAll("[data-layout-panel]:not([data-layout-hidden])"),el=>[el.dataset.layoutPanel,el.getBoundingClientRect().toJSON()]));
  drag.current={id:e.pointerId,x:e.clientX,y:e.clientY,root,rect:panel.getBoundingClientRect().toJSON(),moving:false,raf:null,boxes,layout,scrollY:window.scrollY,vertical:matchMedia("(max-width:850px)").matches,direction:null};
 }
 function update(e){
  const origin=drag.current;if(origin?.id!==e.pointerId)return;
  if(!origin.moving&&Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<7)return;
  origin.moving=true;origin.point={x:e.clientX,y:e.clientY};
  draw(origin);
  if(!origin.raf&&deskDragScroll(e.clientY,innerHeight))origin.raf=requestAnimationFrame(()=>autoScroll(origin));
 }
 function end(e,commit){
  const origin=drag.current;if(origin?.id!==e.pointerId)return;
  if(origin.raf)cancelAnimationFrame(origin.raf);
  drag.current=null;setGhost(null);
  if(origin.moving){if(commit){const drop=target(origin,{x:e.clientX,y:e.clientY});if(onPreview){preview(origin,drop);if(drop&&origin.layout)onGestureCommit?.(origin.layout);}else if(drop)move(drop.direction);}else if(origin.layout&&origin.direction&&onPreview){onPreview(origin.layout,{record:false});}}
 }
 const pointer={onPointerDown:start,onPointerMove:update,onPointerUp:e=>end(e,true),onPointerCancel:e=>end(e,false),onLostPointerCapture:e=>end(e,false)};
 return <>
  <div className="deskLayoutSurface" aria-hidden="true" data-moving={!!ghost||undefined} {...pointer}/>
  <div className="deskLayoutArrows">
   <ArrowMoves moves={availableMoves(item,layout)} label={label} t={t} mode="wide" onMove={move}/>
   <ArrowMoves moves={availableMoves(item,layout,true)} label={label} t={t} mode="narrow" onMove={move}/>
  </div>
  {ghost&&createPortal(<div className="deskLayoutDragLayer" aria-hidden="true">
   <div className="deskLayoutPanelGhost" data-valid={!!ghost.drop||undefined} style={ghost.frame}/>
   {ghost.drop&&<div className="deskLayoutDropLine" style={ghost.drop.line}/>}
  </div>,document.body)}
 </>;
}

