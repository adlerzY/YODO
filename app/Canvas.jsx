'use client';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {groupCatalog} from './catalog-groups.mjs';
import {normalize} from './search-groups.mjs';
import {CARD_W,CARD_H,POS_LIMIT,link,nextPosition,pathFor,removeCard,nodeSize,nodePort,connectionPreview,PORT_SIDES} from './canvas-model.mjs';
import {useCanvasViewport} from './useCanvasViewport';
import './canvas.css';

const EMPTY={nodes:[],edges:[]};
const fresh=()=>crypto.randomUUID();
const bound=v=>Math.max(16,Math.min(POS_LIMIT,v));
const zoomBound=v=>Math.max(.35,Math.min(1.7,v));

const paths={help:'M7 6a3 3 0 1 1 5 2l-2 2v2m0 4h.01',reset:'M4 10a6 6 0 1 0 2-4M4 3v5h5',text:'M4 5h12M10 5v11m-3 0h6',note:'M5 3h7l3 3v11H5zM8 9h4m-4 3h4',blank:'M3 4h14v12H3z',plus:'M10 4v12M4 10h12',minus:'M4 10h12',wrench:'M17 3a5 5 0 0 0-6 7L4 17l-2-2 7-7A5 5 0 0 1 16 2l-3 3 2 2 3-3',settings:'M4 5h12M4 10h12M4 15h12M7 3v4m6 1v4m-5 1v4',undo:'M8 5 4 9l4 4M4 9h8a4 4 0 0 1 4 4v2',redo:'m12 5 4 4-4 4m4-4H8a4 4 0 0 0-4 4v2',edit:'M4 16l3-.5 9-9-2.5-2.5-9 9z',trash:'M4 6h12m-9 0V4h6v2m1 0-1 11H7L6 6',color:'M10 3c2 4 5 6 5 9a5 5 0 0 1-10 0c0-3 3-5 5-9z',fit:'M7 4H4v3m9-3h3v3m0 6v3h-3m-6 0H4v-3',link:'M8 6l2-2a3 3 0 0 1 4 4l-2 2m0 4-2 2a3 3 0 0 1-4-4l2-2m0 2 4-4',back:'M5 10h10m-5-5 5 5-5 5',backLeft:'M15 10H5m5-5-5 5 5 5'};
function Glyph({type}){return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[type]}/></svg>;}
function Tool({type,label,...props}){return <button type="button" className="canvasTool" title={label} aria-label={label} {...props}><Glyph type={type}/></button>;}
const colorChoices=['#00dc64','#6b9cff','#d4ad55','#ac83ff','#e67f85'];
function validImage(value){try{return new URL(value).protocol==='https:';}catch{return false;}}

export default function Canvas({items=[],board=EMPTY,onChange,onOpenItem,category,boardName,onBack,onRename}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
  const scroll=useRef(null),plane=useRef(null),drag=useRef(null),skipCardClick=useRef(false),linkDrag=useRef(null),resizeDrag=useRef(null); const [chosen,setChosen]=useState(null);
  const [picked,setPicked]=useState(()=>new Set()),[control,setControl]=useState(false),[marquee,setMarquee]=useState(null);
  const boxDrag=useRef(null);
  useEffect(()=>{
    const keys=e=>setControl(e.ctrlKey||e.metaKey),clear=()=>{setControl(false);boxDrag.current=null;setMarquee(null);};
    window.addEventListener('keydown',keys);window.addEventListener('keyup',keys);window.addEventListener('blur',clear);
    return ()=>{window.removeEventListener('keydown',keys);window.removeEventListener('keyup',keys);window.removeEventListener('blur',clear)};
  },[]);
  const groupNodes=board.nodes.filter(n=>picked.has(n.id));
  const clearPicked=()=>{setChosen(null);setPicked(new Set());};
  function deletePicked(){
    if(!groupNodes.length)return;
    const ids=new Set(groupNodes.map(n=>n.id));
    commit({...board,nodes:board.nodes.filter(n=>!ids.has(n.id)),edges:board.edges.filter(e=>!ids.has(e.from)&&!ids.has(e.to))},'delete');
    clearPicked();setFrom('');setConnection(null);
  }
  function togglePicked(id){
    setChosen(null);
    setPicked(prev=>{const next=new Set(prev);if(next.has(id))next.delete(id);else next.add(id);return next;});
  }
  function startBox(e){
    if(!(e.ctrlKey||e.metaKey)||e.button!==0||e.isPrimary===false||liveLink||e.target.closest('.canvasCard,.canvasEdgeLabel,button,input,textarea'))return;
    e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);e.currentTarget.focus({preventScroll:true});
    const p=toWorld(e);boxDrag.current={id:e.pointerId,x:p.x,y:p.y,base:e.shiftKey?new Set(picked):new Set()};setChosen(null);setMarquee({x:p.x,y:p.y,width:0,height:0});
  }
  function rectFor(e,d){
    const p=toWorld(e);return {x:Math.min(d.x,p.x),y:Math.min(d.y,p.y),width:Math.abs(d.x-p.x),height:Math.abs(d.y-p.y)};
  }
  function moveBox(e){const d=boxDrag.current;if(d?.id!==e.pointerId)return false;e.preventDefault();e.stopPropagation();setMarquee(rectFor(e,d));return true;}
  function endBox(e,apply){const d=boxDrag.current;if(d?.id!==e.pointerId)return false;boxDrag.current=null;setMarquee(null);e.stopPropagation();
    if(apply){const r=rectFor(e,d),next=new Set(d.base);if((r.width+r.height)*zoom>=4)for(const n of board.nodes){const s=nodeSize(n);if(n.x<r.x+r.width&&n.x+s.width>r.x&&n.y<r.y+r.height&&n.y+s.height>r.y)next.add(n.id);}setPicked(next);}
    return true;
  }
  function moveGroupPatch(nodes,dx,dy){if(!nodes.length)return {};const minX=Math.min(...nodes.map(n=>n.x)),maxX=Math.max(...nodes.map(n=>n.x)),minY=Math.min(...nodes.map(n=>n.y)),maxY=Math.max(...nodes.map(n=>n.y));
    dx=Math.max(16-minX,Math.min(POS_LIMIT-maxX,dx));dy=Math.max(16-minY,Math.min(POS_LIMIT-maxY,dy));
    return Object.fromEntries(nodes.map(n=>[n.id,{x:n.x+dx,y:n.y+dy}]));
  }

  const marker='desk-arrow-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const [zoom,setZoom]=useState(1),[move,setMove]=useState(null),[picker,setPicker]=useState(false),[search,setSearch]=useState('');
  const [kind,setKind]=useState('all'),[liveLink,setLiveLink]=useState(null),[help,setHelp]=useState(false);
  const pan=useCanvasViewport(scroll,zoom,setZoom,{onClear:clearPicked,onArrow:(axis,fast)=>{if(groupNodes.length){const step=fast?64:16,patch=moveGroupPatch(groupNodes,axis[0]*step,axis[1]*step);commit({...board,nodes:board.nodes.map(n=>patch[n.id]?{...n,...patch[n.id]}:n)});return true;}const n=board.nodes.find(n=>n.id===chosen);if(!n)return false;const step=fast?64:16;changePosition(n.id,n.x+axis[0]*step,n.y+axis[1]*step);return true;}});
  const [settings,setSettings]=useState(false),[boardSettings,setBoardSettings]=useState(false),[grid,setGrid]=useState(true),[history,setHistory]=useState({past:[],future:[],current:null});
  function commit(next,operation="silent"){if(next===board)return;setHistory(h=>({past:[...(h.current===board?h.past:[]),board].slice(-30),future:[],current:next}));onChange(next,{operation});}
  function stepHistory(redo){if(history.current!==board)return;const stack=redo?history.future:history.past;if(!stack.length)return;const next=stack.at(-1);setHistory(redo?{past:[...history.past,board],future:stack.slice(0,-1),current:next}:{past:stack.slice(0,-1),future:[...history.future,board],current:next});onChange(next,{historyReplay:true}); }
  const [draft,setDraft]=useState(null),[from,setFrom]=useState(''),[connection,setConnection]=useState(null),[message,setMessage]=useState('');
  const index=useMemo(()=>new Map(items.map(item=>[item.id,item])),[items]);
  const nodes=board.nodes.map(n=>move?.group?.[n.id]?{...n,...move.group[n.id]}:move?.id===n.id?{...n,...move}:n);
  const byId=new Map(nodes.map(n=>[n.id,n]));
  const name=n=>n?(n.itemId?(index.get(n.itemId)?.name||t("مورد در دسترس نیست","Item unavailable")):(n.name||t("کارت خالی","Blank card"))):'';
  const worldW=Math.max(2400,...nodes.map(n=>n.x+nodeSize(n).width+100)),worldH=Math.max(1600,...nodes.map(n=>n.y+nodeSize(n).height+90));
  const renderedW=Math.max(worldW*zoom,pan.size.width),renderedH=Math.max(worldH*zoom,pan.size.height);
  const used=new Set(board.nodes.map(n=>n.itemId).filter(Boolean));
  const needle=normalize(search);
  const choices=picker?groupCatalog(items.filter(i=>!i.archived&&!used.has(i.id)&&(kind==='all'||i.kind===kind)&&(!needle||[i.name,category?.(i.cat)?.[1]].some(t=>normalize(t).includes(needle)))).map(item=>({id:item.id,item,occurrences:[]})),locale).slice(0,40):[];

  function add(data,at,operation="silent"){
    const viewport=scroll.current;
    const centerX=Math.round(((viewport?.scrollLeft||0)+(viewport?.clientWidth||0)/2)/zoom-CARD_W/2),centerY=Math.round(((viewport?.scrollTop||0)+(viewport?.clientHeight||0)/2)/zoom-CARD_H/2);
    const pos=nextPosition(board.nodes,bound(centerX),bound(centerY));
    commit({...board,nodes:[...board.nodes,{...data,...pos,id:fresh()}]},operation);
    setDraft(null);setPicker(false);setSearch('');setMessage(t("کارت اضافه شد","Card added"));
    
  }
  function saveText(e){
    e.preventDefault();
    let data={name:draft.name.trim(),body:draft.body.trim()};
    if(!data.name&&draft.type!=='blank')return;
    if(draft.id){commit({...board,nodes:board.nodes.map(n=>n.id===draft.id?{...n,...data}:n)},"save");setDraft(null);}
    else add(data,draft.anchor,"save");
  }
  function remove(n){ setChosen(null);
    commit(removeCard(board,n.id),"delete");
    if(from===n.id)setFrom('');
    if(connection&&(connection.from===n.id||connection.to===n.id))setConnection(null);
    setMessage(t("کارت از بوم برداشته شد","Card removed"));
  }
  function pickConnection(n){
    setDraft(null);setPicker(false);
    if(!from){setFrom(n.id);setMessage(t("کارت مقصد را انتخاب کن","Choose the target card"));return;}
    if(from===n.id){setFrom('');setMessage(t("انتخاب اتصال لغو شد","Link cancelled"));return;}
    if(board.edges.some(e=>e.from===from&&e.to===n.id)){setMessage(t("این اتصال از قبل وجود دارد","This link already exists"));setFrom('');return;}
    setConnection({from,to:n.id,label:''});setFrom('');
  }
  function saveConnection(e){
    e.preventDefault();
    let next;
    if(connection.id)next={...board,edges:board.edges.map(a=>a.id===connection.id?{...a,label:connection.label.trim()}:a)};
    else next=link(board,{...connection,id:fresh(),label:connection.label.trim()});
    if(next!==board)commit(next,"save");
    setConnection(null);setMessage(t("اتصال ذخیره شد","Link saved"));
  }
  function changePosition(id,x,y){
    commit({...board,nodes:board.nodes.map(n=>n.id===id?{...n,x:bound(x),y:bound(y)}:n)});
  }
  function startMove(e,n){
    if(e.ctrlKey||e.metaKey||e.button!==0||e.isPrimary===false||e.target.closest("button:not(.canvasGrip),input,textarea,select,a"))return; skipCardClick.current=false;const group=picked.has(n.id)?groupNodes:null;if(!group){clearPicked();setChosen(n.id);}
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current={id:n.id,pointerId:e.pointerId,px:e.clientX,py:e.clientY,x:n.x,y:n.y,moving:false,group};
  }
  function duringMove(e){
    const d=drag.current;if(d?.pointerId!==e.pointerId)return;if(!d.moving&&Math.hypot(e.clientX-d.px,e.clientY-d.py)<4)return;d.moving=true;
    const x=bound(Math.round(d.x+(e.clientX-d.px)/zoom)),y=bound(Math.round(d.y+(e.clientY-d.py)/zoom));
    setMove(d.group?{group:moveGroupPatch(d.group,x-d.x,y-d.y)}:{id:d.id,x,y});
  }
  function finishMove(e){
    const d=drag.current;if(d?.pointerId!==e.pointerId)return;drag.current=null;setMove(null);
    if(!d?.moving)return;skipCardClick.current=true;
    const x=Math.round(d.x+(e.clientX-d.px)/zoom),y=Math.round(d.y+(e.clientY-d.py)/zoom);
    if(x!==d.x||y!==d.y){if(d.group){const patch=moveGroupPatch(d.group,x-d.x,y-d.y);commit({...board,nodes:board.nodes.map(n=>patch[n.id]?{...n,...patch[n.id]}:n)});}else changePosition(d.id,x,y);}
  }
  function nudge(e,n) {
    const axis={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];if(!axis)return;
    e.preventDefault();const step=e.shiftKey?64:16;changePosition(n.id,n.x+axis[0]*step,n.y+axis[1]*step);
  }
  function toWorld(e){const r=plane.current?.getBoundingClientRect();return r?{x:(e.clientX-r.left)/zoom,y:(e.clientY-r.top)/zoom}:{x:0,y:0};}
  function startLink(e,n,side){
    if(e.button!==0||e.isPrimary===false)return;
    e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);setChosen(n.id);setFrom('');setConnection(null);setDraft(null);setPicker(false);
    const point=nodePort(n,side);linkDrag.current={id:e.pointerId,nodeId:n.id,side};setLiveLink({nodeId:n.id,side,point});
  }
  function moveLink(e){const d=linkDrag.current;if(d?.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();setLiveLink({nodeId:d.nodeId,side:d.side,point:toWorld(e)});}
  function stopLink(e,commitLink){
    const d=linkDrag.current;if(d?.id!==e.pointerId)return;linkDrag.current=null;setLiveLink(null);e.stopPropagation();
    if(!commitLink)return;
    const hit=document.elementFromPoint(e.clientX,e.clientY),target=hit?.closest('.canvasCard[data-canvas-node]'),targetId=target?.dataset.canvasNode;
    if(!targetId||targetId===d.nodeId)return;
    let side=hit.closest('[data-canvas-port]')?.dataset.canvasPort;
    if(!side){const r=target.getBoundingClientRect();side=[['left',Math.abs(e.clientX-r.left)],['right',Math.abs(e.clientX-r.right)],['top',Math.abs(e.clientY-r.top)],['bottom',Math.abs(e.clientY-r.bottom)]].sort((a,b)=>a[1]-b[1])[0][0];}
    const next=link(board,{id:fresh(),from:d.nodeId,to:targetId,fromSide:d.side,toSide:side,label:''});
    if(next!==board)commit(next);
  }
  function startResize(e,n){if(e.button!==0)return;e.preventDefault();e.stopPropagation();e.currentTarget.setPointerCapture(e.pointerId);resizeDrag.current={id:e.pointerId,nodeId:n.id,x:e.clientX,y:e.clientY,...nodeSize(n)};}
  function resizeByPointer(e){const d=resizeDrag.current;if(d?.id!==e.pointerId)return;e.preventDefault();e.stopPropagation();const size=nodeSize({width:Math.round(d.width+(e.clientX-d.x)/zoom),height:Math.round(d.height+(e.clientY-d.y)/zoom)});setMove({id:d.nodeId,...size});}
  function finishResize(e,saveSize){const d=resizeDrag.current;if(d?.id!==e.pointerId)return;resizeDrag.current=null;setMove(null);e.stopPropagation();if(!saveSize)return;const size=nodeSize({width:Math.round(d.width+(e.clientX-d.x)/zoom),height:Math.round(d.height+(e.clientY-d.y)/zoom)});if(size.width!==d.width||size.height!==d.height)commit({...board,nodes:board.nodes.map(n=>n.id===d.nodeId?{...n,...size}:n)});}
  function resizeKey(e,n){const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();const size=nodeSize(n),step=e.shiftKey?24:8;const next=nodeSize({width:size.width+delta[0]*step,height:size.height+delta[1]*step});commit({...board,nodes:board.nodes.map(a=>a.id===n.id?{...a,...next}:a)});}
  function fit(){
    const v=scroll.current;if(!v)return;
    if(!nodes.length){setZoom(1);v.scrollTo(0,0);return;}
    const left=Math.max(0,Math.min(...nodes.map(n=>n.x))-24),top=Math.max(0,Math.min(...nodes.map(n=>n.y))-24);
    const right=Math.max(...nodes.map(n=>n.x+nodeSize(n).width))+24,bottom=Math.max(...nodes.map(n=>n.y+nodeSize(n).height))+24;
    const next=zoomBound(Math.min(1,v.clientWidth/(right-left),v.clientHeight/(bottom-top)));
    setZoom(next);requestAnimationFrame(()=>v.scrollTo({left:left*next,top:top*next}));
  }
  return <section onKeyDown={e=>{const key=e.key.toLowerCase(),isTyping=e.target.closest?.("input,textarea,select,[contenteditable=true]");if(!isTyping&&(e.ctrlKey||e.metaKey)&&(key==="y"||key==="z")&&!document.querySelector(".deskUndoToast .undoAction")){const redo=key==="y"||e.shiftKey;if(history.current===board&&(redo?history.future.length:history.past.length)){e.preventDefault();e.stopPropagation();stepHistory(redo);return;}}if(!isTyping&&e.key==="Delete"&&groupNodes.length){e.preventDefault();e.stopPropagation();deletePicked();return;}if(e.key==="Escape"&&(picker||draft||connection||from||settings||boardSettings||help||liveLink||chosen||groupNodes.length||marquee)){e.stopPropagation();setPicker(false);setDraft(null);setConnection(null);setFrom("");setSettings(false);setBoardSettings(false);setHelp(false);setLiveLink(null);linkDrag.current=null;boxDrag.current=null;setMarquee(null);clearPicked()}}} className="panel deskCanvas canvasQuiet" aria-label={t("بوم","Canvas")}>
    <div className="canvasControls"><div className="canvasBoardName"><h1>{onBack?<button type="button" className="canvasBoardBack" onClick={onBack} aria-label={t("بازگشت به فهرست بوم‌ها","Back to canvases")} title={t("بازگشت به فهرست بوم‌ها","Back to canvases")}><Glyph type={lang==="en"?"backLeft":"back"}/><span className="canvasBackLabel">{t("بازگشت","Back")}</span><span>{boardName||t("بوم","Canvas")}</span></button>:boardName||t("بوم","Canvas")}</h1></div>
      <div className="canvasActions canvasAddTools" role="group" aria-label={t("افزودن به بوم","Add to canvas")}><Tool type="text" label={t("افزودن کارت متنی","Add text card")} onClick={()=>{setDraft({name:'',body:''});setPicker(false);setConnection(null)}}/><Tool type="note" label={t("افزودن یادداشت موجود","Add an existing note")} aria-expanded={picker} onClick={()=>{setPicker(!picker);setDraft(null);setConnection(null);setKind('note')}}/><Tool type="blank" label={t("افزودن کارت خالی","Add blank card")} onClick={()=>{setConnection(null);add({name:'',body:'',type:'blank'})}}/><span className="canvasToolDividerVertical"/><Tool type="wrench" label={t("تنظیمات بوم","Canvas settings")} aria-expanded={settings} onClick={()=>{setSettings(v=>!v);setPicker(false);setDraft(null);setConnection(null)}}/></div>
      <div className="canvasZoom" role="group" aria-label={t("نمای بوم","Canvas view")}>
        
        <Tool type="plus" label={t("بزرگ‌نمایی بوم","Zoom in")} disabled={zoom>=1.7} onClick={()=>setZoom(z=>zoomBound(z+.15))}/>
        <button type="button" className="canvasZoomPercent" title={t("بازنشانی زوم به ۱۰۰٪","Reset zoom to 100%")} aria-label={t("بازنشانی زوم به ۱۰۰٪","Reset zoom to 100%")} onClick={()=>setZoom(1)} dir="ltr">{Math.round(zoom*100)}%</button><Tool type="reset" label={t("بازنشانی نما","Reset view")} onClick={()=>{setZoom(1);scroll.current?.scrollTo({left:0,top:0,behavior:"smooth"})}}/><Tool type="fit" label={t("جا دادن کارت‌ها","Fit cards")} onClick={fit}/>
        <Tool type="minus" label={t("کوچک‌نمایی بوم","Zoom out")} disabled={zoom<=.35} onClick={()=>setZoom(z=>zoomBound(z-.15))}/>
        <span className="canvasToolDivider"/>
        <Tool type="undo" label={t("برگرداندن تغییر روی بوم","Undo canvas change")} disabled={history.current!==board||!history.past.length} onClick={()=>stepHistory(false)}/>
        <Tool type="redo" label={t("انجام دوباره تغییر روی بوم","Redo canvas change")} disabled={history.current!==board||!history.future.length} onClick={()=>stepHistory(true)}/><span className="canvasToolDivider"/><Tool type="help" label={t("راهنمای بوم","Canvas help")} aria-expanded={help} onClick={()=>setHelp(v=>!v)}/>
      </div>
      {help&&<div className="canvasViewSettings canvasHelp"><strong>{t("راهنمای بوم","Canvas help")}</strong><p>{t("از لبه کارت بکش تا به کارت دیگر وصل شود.","Drag from a card edge to another card to connect.")}</p><p>{t("فضای خالی را با موس بکش یا از کلیدهای جهت استفاده کن.","Drag empty space or use arrow keys to pan.")}</p><p><kbd>Ctrl</kbd> + {t("اسکرول یا + / − برای زوم","scroll or + / − to zoom")}</p><p><kbd>Ctrl+Z</kbd> {t("بازگشت تغییر","undo")}</p></div>}{settings&&<div className="canvasViewSettings canvasBottomSettings"><strong>{t("تنظیمات بوم","Canvas settings")}</strong>{onRename&&<button type="button" onClick={()=>{setSettings(false);onRename()}}>{t("تغییر نام بوم","Rename canvas")}</button>}<label><input type="checkbox" checked={grid} onChange={e=>setGrid(e.target.checked)}/>{t("شبکه نقطه‌ای","Dot grid")}</label><button type="button" onClick={()=>{setZoom(1);setSettings(false)}}>{t("نمای ۱۰۰٪","Reset to 100%")}</button></div>}
    </div>
    <div className="canvasMessage" role="status">{from?<><span>{t("اتصال از","Link from")} «{name(byId.get(from))}»: {t("کارت مقصد را انتخاب کن","Choose the target card")}</span><button onClick={()=>{setFrom('');setMessage('')}}> {t("لغو","Cancel")} </button></>:message||t('برای وصل کردن کارت‌ها، دکمهٔ «وصل» را روی کارت مبدا بزن.','Select the link button on a card to connect it.')}</div>
    {picker&&<div className="canvasForm canvasPicker" role="region" aria-label={t("انتخاب کارت از میز کار","Choose an item from the desk")}><div className="canvasFormHead"><strong> {t("افزودن از میز کار","Add from desk")} </strong><button onClick={()=>setPicker(false)}> {t("بستن","Close")} </button></div><input autoFocus aria-label={t("جستجوی کار یا یادداشت","Search tasks or notes")} placeholder={t("جستجوی نام یا دسته","Search name or category")} value={search} onChange={e=>setSearch(e.target.value)}/>
      <DeskSelect aria-label={t("نوع مورد","Item type")} value={kind} onChange={e=>setKind(e.target.value)}><option value="all"> {t("همه موارد","All items")} </option><option value="task"> {t("کارها","Tasks")} </option><option value="note"> {t("یادداشت‌ها","Notes")} </option></DeskSelect><div className="canvasChoices">{choices.map(g=>{const i=g.item;return g.programs.length===1?<button key={g.id} onClick={()=>add({itemId:i.id})}>{i.name}<small>{i.kind==='note'?t("یادداشت","Note"):t("کار","Task")} · {category?.(i.cat)?.[1]}</small></button>:<details className="canvasChoiceGroup" key={g.id}><summary><strong>{i.name}</strong> · {fa(g.programs.length)} {t("مورد","items")}<small>{g.summary}</small></summary>{g.programs.map(({item})=><button key={item.id} onClick={()=>add({itemId:item.id})}>{title(item.day)}</button>)}</details>;})}{!choices.length&&<p> {t("مورد دیگری پیدا نشد","No more items found")} </p>}</div></div>}
    {draft&&<form className={"canvasForm "+(draft.id?"canvasInspector":"canvasPicker")} onSubmit={saveText}><div className="canvasFormHead"><strong>{draft.id?t("ویرایش کارت متن","Edit card"):t("ثبت کارت متن","New card")}</strong><button type="button" onClick={()=>setDraft(null)}> {t("بستن","Close")} </button></div>
      <label> {t("عنوان کارت","Card title")} <input autoFocus required={draft.type!=='blank'} maxLength={100} value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})}/></label>
      <label> {t("متن کارت","Card text")} <textarea rows={3} maxLength={4000} value={draft.body} onChange={e=>setDraft({...draft,body:e.target.value})}/></label><button className="primary" type="submit"> {t("ذخیره کارت","Save card")} </button></form>}
    {connection&&<form className="canvasForm canvasInspector" onSubmit={saveConnection}><div className="canvasFormHead"><strong>{t("از","From")} «{name(byId.get(connection.from))}» {t("به","to")} «{name(byId.get(connection.to))}»</strong><button type="button" onClick={()=>setConnection(null)}> {t("بستن","Close")} </button></div>
      <label> {t("نام اتصال","Link name")} <small> {t("مثلاً «پیش‌نیاز» یا «ادامهٔ بحث»","e.g. prerequisite or follow-up")} </small><input autoFocus maxLength={52} value={connection.label} onChange={e=>setConnection({...connection,label:e.target.value})}/></label>
      <div className="canvasActions"><button className="primary" type="submit"> {t("ذخیره اتصال","Save link")} </button>{connection.id&&<button type="button" onClick={()=>{commit({...board,edges:board.edges.filter(x=>x.id!==connection.id)},"delete");setConnection(null);setMessage(t("اتصال برداشته شد","Link removed"))}}> {t("حذف اتصال","Remove link")} </button>}</div></form>}
    <div className="canvasAim" data-visible={pan.panning||pan.tracking||undefined} aria-hidden="true"><svg viewBox="0 0 46 46" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round"><path d="M23 4v38M4 23h38"/></svg></div>
    <div className={'canvasViewport'+(grid?'':' noGrid')+(pan.panning?' isPanning':pan.panReady?' panReady':'')} {...pan.events} data-group-select={control||!!marquee||undefined} onPointerDownCapture={e=>{startBox(e);if(!boxDrag.current)pan.events.onPointerDownCapture(e)}} onPointerMoveCapture={e=>{if(!moveBox(e))pan.events.onPointerMoveCapture(e)}} onPointerUpCapture={e=>{if(!endBox(e,true))pan.events.onPointerUpCapture(e)}} onPointerCancelCapture={e=>{if(!endBox(e,false))pan.events.onPointerCancelCapture(e)}} onLostPointerCapture={e=>{if(!endBox(e,false))pan.events.onLostPointerCapture(e)}} ref={scroll} dir="ltr" tabIndex={0} aria-label={t("فضای بوم","Canvas workspace")} onDoubleClick={e=>{if(e.ctrlKey||e.metaKey||e.target.closest('.canvasCard,.canvasEdgeLabel'))return;const r=e.currentTarget.getBoundingClientRect();setPicker(false);setConnection(null);setDraft({name:'',body:'',anchor:{x:bound(Math.round((e.clientX-r.left+e.currentTarget.scrollLeft)/zoom)),y:bound(Math.round((e.clientY-r.top+e.currentTarget.scrollTop)/zoom))}});}}>
      {!nodes.length&&<div className="canvasEmpty" dir={lang==="en"?"ltr":"rtl"}><strong> {t("بوم هنوز خالیه","The canvas is empty")} </strong><p> {t("برای شروع روی فضای خالی دوبار کلیک کن یا از نوار پایین کارت اضافه کن.","Double-click the canvas or use the toolbar below to add a card.")} </p></div>}
      <div className="canvasScene" style={{width:renderedW,height:renderedH,'--canvas-grid':20*zoom+'px'}}>
        <div className="canvasPlane" ref={plane} data-linking={!!liveLink||undefined} style={{transform:`scale(${zoom})`}}>
          {marquee&&<div className="canvasMarquee" aria-hidden="true" style={{left:marquee.x,top:marquee.y,width:marquee.width,height:marquee.height}}/>}
          <svg width={worldW} height={worldH} className="canvasEdges" aria-hidden="true"><defs><marker id={marker} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)"/></marker></defs>
            {board.edges.map(a=>{let f=byId.get(a.from),target=byId.get(a.to);if(!f||!target)return null;return <path key={a.id} d={pathFor(f,target,a).d} fill="none" stroke="var(--accent)" strokeWidth="2" markerEnd={`url(#${marker})`}/>;})}
          {liveLink&&byId.has(liveLink.nodeId)&&<path d={connectionPreview(byId.get(liveLink.nodeId),liveLink.side,liveLink.point).d} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="5 3"/>}</svg>
          {board.edges.map(a=>{let f=byId.get(a.from),target=byId.get(a.to);if(!f||!target)return null;let p=pathFor(f,target,a);return <button key={a.id} className="canvasEdgeLabel" dir="auto" style={{left:p.x,top:p.y}} aria-label={t("ویرایش اتصال","Edit link")+": "+name(f)+" → "+name(target)} onClick={()=>{setConnection(a);setDraft(null);setPicker(false)}}>{a.label||t("اتصال","Link")}</button>})}
          {nodes.map(n=>{const i=index.get(n.itemId),c=category?.(i?.cat);return <article data-canvas-node={n.id} key={n.id} dir={lang==="en"?"ltr":"rtl"} onPointerDown={e=>startMove(e,n)} onPointerMove={duringMove} onPointerUp={finishMove} onPointerCancel={e=>{if(drag.current?.pointerId===e.pointerId){drag.current=null;setMove(null)}}} onLostPointerCapture={e=>{if(drag.current?.pointerId===e.pointerId){drag.current=null;setMove(null)}}} onClick={e=>{if(skipCardClick.current){skipCardClick.current=false;return;}if(e.target.closest('button'))return;if(e.ctrlKey||e.metaKey){e.preventDefault();togglePicked(n.id);scroll.current?.focus({preventScroll:true});return;}if(from&&from!==n.id)pickConnection(n);else setChosen(n.id)}} data-moving={move?.id===n.id||undefined} className={'canvasCard'+(from===n.id?' source':'')+(chosen===n.id?' selected':'')+(picked.has(n.id)?' groupSelected':'')} style={{left:n.x,top:n.y,width:nodeSize(n).width,height:nodeSize(n).height,'--card-color':n.color||(i?c?.[2]||'var(--accent)':'var(--accent)')}}>
            {PORT_SIDES.map(side=><button type="button" className={'canvasPort canvasPort-'+side} data-canvas-port={side} key={side} aria-label={t("اتصال از لبه ","Connect from edge ")+side} onPointerDown={e=>startLink(e,n,side)} onPointerMove={moveLink} onPointerUp={e=>stopLink(e,true)} onPointerCancel={e=>stopLink(e,false)} onLostPointerCapture={e=>stopLink(e,false)} onClick={e=>{e.stopPropagation();if(e.detail===0)pickConnection(n)}}/>)}
            {chosen===n.id&&<button type="button" className="canvasResize" aria-label={t("تغییر اندازه کارت","Resize card")} title={t("تغییر اندازه کارت","Resize card")} onPointerDown={e=>startResize(e,n)} onPointerMove={resizeByPointer} onPointerUp={e=>finishResize(e,true)} onPointerCancel={e=>finishResize(e,false)} onLostPointerCapture={e=>finishResize(e,false)} onKeyDown={e=>resizeKey(e,n)} onClick={e=>e.stopPropagation()}/>}
            <div className="canvasCardHead"><button type="button" className="canvasGrip" aria-label={t("جابه‌جایی با کلیدهای جهت","Move with arrow keys")+": "+name(n)} onKeyDown={e=>nudge(e,n)}>⠿</button><strong title={name(n)}>{name(n)}</strong></div>
            <div className="canvasCardBody"><small>{i?(i.kind==='note'?t("یادداشت","Note"):t("کار","Task"))+(c?' · '+c[1]:''):n.itemId?t("پیوند قطع شده","Broken link"):t("کارت متن","Text card")}</small>{n.imageUrl&&validImage(n.imageUrl)?<img className="canvasCardImage" src={n.imageUrl} alt={name(n)} referrerPolicy="no-referrer"/>:<p>{i?.body||n.body||'‏'}</p>}</div>
            {chosen===n.id&&<div className="canvasCardActions" role="group" aria-label={t("ابزار کارت","Card tools")}>
            {(!n.itemId||i)&&<Tool type="edit" label={i?t("باز کردن مورد مرتبط","Open linked item"):t("ویرایش کارت","Edit card")} onClick={()=>i?onOpenItem(i):(setDraft({...n}),setPicker(false),setConnection(null))}/>}
            <Tool type="link" label={from&&from!==n.id?t("وصل کردن به این کارت","Link to this card"):from===n.id?t("لغو اتصال","Cancel link"):t("اتصال کارت","Link this card")} aria-pressed={from===n.id} onClick={()=>pickConnection(n)}/>
            <Tool type="color" label={t("رنگ کارت","Card color")} onClick={()=>{const color=colorChoices[(colorChoices.indexOf(n.color)+1)%colorChoices.length];commit({...board,nodes:board.nodes.map(a=>a.id===n.id?{...a,color}:a)})}}/>
            <Tool type="fit" label={t("بزرگ‌نمایی کارت","Zoom to card")} onClick={()=>{const v=scroll.current;if(!v)return;const next=zoomBound(1.25);setZoom(next);requestAnimationFrame(()=>v.scrollTo({left:Math.max(0,(n.x+nodeSize(n).width/2)*next-v.clientWidth/2),top:Math.max(0,(n.y+nodeSize(n).height/2)*next-v.clientHeight/2),behavior:'smooth'}));}}/>
            <Tool type="trash" label={t("حذف کارت از بوم","Remove card from canvas")} onClick={()=>remove(n)}/>
          </div>}
          </article>})}
        </div>
      </div>
    </div>
    {!!groupNodes.length&&<div className="canvasGroupTools" role="group" aria-label={t("کارت‌های انتخاب‌شده","Selected cards")}><span role="status">{fa(groupNodes.length)} {t("کارت انتخاب شد","selected")}</span><Tool type="trash" label={t("حذف کارت‌های انتخاب‌شده","Remove selected cards")} onClick={deletePicked}/><button type="button" onClick={clearPicked}>{t("لغو انتخاب","Deselect")}</button></div>}
    {!!board.edges.length&&<details className="canvasRelationList"><summary>{t("اتصال‌ها","Links")} ({fa(board.edges.length)})</summary><ul>{board.edges.map(a=>{let f=byId.get(a.from),target=byId.get(a.to);if(!f||!target)return null;return <li key={a.id}><span>{t("از","From")} «{name(f)}» {t("به","to")} «{name(target)}»{a.label?' · '+a.label:''}</span><button onClick={()=>{setConnection(a);setDraft(null);setPicker(false)}}> {t("ویرایش اتصال","Edit link")} </button></li>})}</ul></details>}
  </section>;
}
