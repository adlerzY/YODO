import {undoLabel} from './desk-undo.mjs';

export const recoveryKey='yodo-personal-desk-recovery-v1';
export const recoveryLimit=100;
// Separate browser storage, capped to leave room for the live workspace.
export const recoveryCharLimit=800_000;
const arrayFields={items:v=>v.id,boards:v=>v.id,categories:v=>v[0]};
const mapFields=new Set(['done','passes','categoryOverrides','dayLooks','dayPalette','dayCategories']);
const valueFields=new Set(['board','layout','language','themeColor','hideMonthTitles','hideYearTitles','hideAnnualChecklist','hideAnnualHover','disableAnnualHoverPage']);
const viewFields=new Set(['layout','language','themeColor','hideMonthTitles','hideYearTitles','hideAnnualChecklist','hideAnnualHover','disableAnnualHoverPage']);
const bad=new Set(['__proto__','constructor','prototype']);
const safeKey=k=>typeof k==='string'&&k.length>0&&k.length<256&&!bad.has(k);
const eq=(a,b)=>Object.is(a,b)||JSON.stringify(a)===JSON.stringify(b);
const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
const kinds=new Set(['deleted','created','edited','archive','status','board','boardDeleted','layout','language','day','category','settings','saved','restored','undone']);

function index(data,field){
 if(Object.hasOwn(arrayFields,field))return new Map((data[field]||[]).map((v,i)=>[arrayFields[field](v),{v,i}]));
 if(mapFields.has(field))return new Map(Object.entries(data[field]||{}).map(([k,v])=>[k,{v}]));
 return new Map(Object.hasOwn(data,field)?[['value',{v:data[field]}]]:[]);
}
function patch(before,after){
 const result=[];
 for(const field of [...Object.keys(arrayFields),...mapFields,...valueFields]){
  if(viewFields.has(field))continue;
  if(before[field]===after[field]&&Object.hasOwn(before,field)===Object.hasOwn(after,field))continue;
  const a=index(before,field),b=index(after,field);
  for(const key of new Set([...a.keys(),...b.keys()])){
   if(!safeKey(key))continue;
   const old=a.get(key),next=b.get(key);
   if(Boolean(old)===Boolean(next)&&eq(old?.v,next?.v))continue;
   result.push({field,key,before:old??null,after:next??null});
  }
 }
 return result;
}
const isBoardChange=c=>c.field==='board'||c.field==='boards';
const boardValue=(c,slot)=>c.field==='boards'?slot?.v?.board:slot?.v;
function removedBoardParts(c){
 const before=boardValue(c,c.before),after=boardValue(c,c.after);
 if(!before)return {nodes:[],edges:[]};
 const nodeIds=new Set((after?.nodes||[]).map(n=>n.id)),edgeIds=new Set((after?.edges||[]).map(e=>e.id));
 return {nodes:(before.nodes||[]).filter(n=>!nodeIds.has(n.id)),edges:(before.edges||[]).filter(e=>!edgeIds.has(e.id))};
}
function meaningfulRecoveryChanges(changes,kind){
 const filtered=changes.filter(c=>!viewFields.has(c.field)&&(!isBoardChange(c)||Boolean(c.before&&!c.after)||Object.values(removedBoardParts(c)).some(v=>v.length)));
 if(kind==='undone'&&filtered.every(isBoardChange))return [];
 return filtered;
}
function recoveryKind(changes,kind){return changes.length&&changes.every(isBoardChange)?'boardDeleted':kind;}
function fit(log){
 const result=[];let chars=2;
 for(const rawEntry of log){
  const changes=meaningfulRecoveryChanges(rawEntry.changes,rawEntry.kind);if(!changes.length)continue;const kind=recoveryKind(changes,["language","layout","settings"].includes(rawEntry.kind)?"saved":rawEntry.kind);const entry=changes.length===rawEntry.changes.length&&kind===rawEntry.kind?rawEntry:{...rawEntry,changes,kind};
  if(result.length>=recoveryLimit)break;
  const cost=JSON.stringify(entry).length+1;
  if(chars+cost>recoveryCharLimit)continue;
  chars+=cost;result.push(entry);
 }
 return result;
}
const slot=v=>v===null||(object(v)&&Object.hasOwn(v,'v')&&(v.i===undefined||(Number.isInteger(v.i)&&v.i>=0)));
const fieldOK=f=>Object.hasOwn(arrayFields,f)||mapFields.has(f)||valueFields.has(f);
const changeOK=c=>object(c)&&fieldOK(c.field)&&safeKey(c.key)&&(!valueFields.has(c.field)||c.key==='value')&&slot(c.before)&&slot(c.after)&&
 (!Object.hasOwn(arrayFields,c.field)||[c.before,c.after].every(x=>x===null||(x.v!=null&&arrayFields[c.field](x.v)===c.key)));
function entryOK(e){
 return object(e)&&safeKey(e.id)&&kinds.has(e.kind)&&typeof e.at==='string'&&Number.isFinite(Date.parse(e.at))&&
 Array.isArray(e.changes)&&e.changes.length>0&&e.changes.every(changeOK)&&
 new Set(e.changes.map(c=>JSON.stringify([c.field,c.key]))).size===e.changes.length&&
 (e.restored===undefined||Array.isArray(e.restored)&&e.restored.every(safeKey));
}
export function readRecovery(storage){
 try{
  const raw=storage.getItem(recoveryKey);
  if(!raw||raw.length>recoveryCharLimit)return [];
  const data=JSON.parse(raw,(key,v)=>{if(bad.has(key))throw new Error('Invalid recovery key');return v;});
  if(!Array.isArray(data)||data.length>recoveryLimit||!data.every(entryOK)||new Set(data.map(r=>r.id)).size!==data.length)return [];
  return fit(data);
 }catch{return [];}
}
export function writeRecovery(storage,log){
 try{
  const kept=fit(log);if(kept.length)storage.setItem(recoveryKey,JSON.stringify(kept));
  else storage.removeItem(recoveryKey);
  return true;
 }catch{return false;}
}
export function appendRecovery(log,before,after,{kind,at=new Date().toISOString(),id}={}){
 const changes=meaningfulRecoveryChanges(patch(before,after),kind);
 if(!changes.length)return log;
 const label=kinds.has(kind)?kind:undoLabel(before,after,changes.map(c=>({key:c.field})));
 const entry={id:id??globalThis.crypto.randomUUID(),kind:recoveryKind(changes,kinds.has(label)?label:'saved'),at,changes};
 const returned=new Set(changes.filter(c=>c.field==='items'&&!c.before&&c.after).map(c=>c.key));
 // If an item returned by immediate Undo, old deletions are no longer in Trash.
 const existing=returned.size?log.map(r=>{
  const revived=r.changes.filter(c=>c.field==='items'&&c.before&&!c.after&&returned.has(c.key)).map(c=>c.key);
  return revived.length?{...r,restored:[...new Set([...(r.restored||[]),...revived])]}:r;
 }):log;
 const packed=JSON.stringify(entry);
 if(packed.length+3>recoveryCharLimit)return existing;
 return fit([JSON.parse(packed),...existing]);
}
function reverse(current,changes){
 const indexes=new Map();
 for(const c of changes){
  if(!indexes.has(c.field))indexes.set(c.field,index(current,c.field));
  const live=indexes.get(c.field).get(c.key);
  if(Boolean(live)!==Boolean(c.after)||!eq(live?.v,c.after?.v))return null;
 }
 const next={...current},groups=new Map();
 for(const c of changes){if(!groups.has(c.field))groups.set(c.field,[]);groups.get(c.field).push(c);}
 for(const [field,group] of groups){
  if(Object.hasOwn(arrayFields,field)){
   const identify=arrayFields[field],sentences=new Map(group.map(c=>[c.key,c]));
   const values=(current[field]||[]).filter(v=>!sentences.has(identify(v))||sentences.get(identify(v)).before).map(v=>sentences.get(identify(v))?.before?.v??v);
   for(const c of group.filter(c=>c.before&&!c.after).sort((a,b)=>a.before.i-b.before.i))values.splice(Math.min(c.before.i??values.length,values.length),0,c.before.v);
   next[field]=values;
  }else if(mapFields.has(field)){
   const m={...(current[field]||{})};
   for(const c of group)if(c.before)m[c.key]=c.before.v;else delete m[c.key];
   next[field]=m;
  }else if(group[0].before)next[field]=group[0].before.v;
  else delete next[field];
 }
 return next;
}
export function deletedRecoveryItems(log){
 return log.flatMap(record=>record.changes
  .filter(c=>c.field==='items'&&c.before&&!c.after&&!record.restored?.includes(c.key))
  .map(c=>({record,entry:c.before.v})));
}
function reinsertNodes(live,before,after,itemId){
 if(!live||!before)return live;
 const nodes=live.nodes||[],edges=live.edges||[],nodeIds=new Set(nodes.map(n=>n.id)),existing=new Set((after?.nodes||[]).map(n=>n.id));
 const add=(before.nodes||[]).filter(n=>n.itemId===itemId&&!existing.has(n.id)&&!nodeIds.has(n.id));
 if(!add.length)return live;
 const addedIds=new Set(add.map(n=>n.id)),allIds=new Set([...nodeIds,...addedIds]),edgeIds=new Set(edges.map(e=>e.id));
 const addEdges=(before.edges||[]).filter(e=>!edgeIds.has(e.id)&&(addedIds.has(e.from)||addedIds.has(e.to))&&allIds.has(e.from)&&allIds.has(e.to));
 return {...live,nodes:[...nodes,...add],edges:[...edges,...addEdges]};
}
function reinsertBoards(next,changes,itemId){
 for(const c of changes){
  if(c.field==='boards'&&c.before&&Array.isArray(next.boards))next.boards=next.boards.map(b=>{
   if(b.id!==c.key)return b;
   const value=reinsertNodes(b.board,c.before.v.board,c.after?.v.board,itemId);
   return value===b.board?b:{...b,board:value};
  });
  if(c.field==='board'&&c.before&&next.board)next.board=reinsertNodes(next.board,c.before.v,c.after?.v,itemId);
 }
 return next;
}
function newDanglingRefs(current,next){
 const remaining=new Set((next.items||[]).map(i=>i.id));
 const removed=new Set((current.items||[]).filter(i=>!remaining.has(i.id)).map(i=>i.id));
 if(!removed.size)return false;
 return [next.board,...(next.boards||[]).map(b=>b.board)].some(b=>(b?.nodes||[]).some(n=>removed.has(n.itemId)))||
  (next.items||[]).some(i=>i.links?.some(id=>removed.has(id)))||
  [next.done,next.passes].some(m=>Object.keys(m||{}).some(k=>removed.has(k.split('@')[0])));
}
function restoreCanvasDeletion(current,changes){
 let next={...current};
 for(const c of changes){
  if(!c.before)return null;
  if(!c.after){next=reverse(next,[c]);if(!next)return null;continue;}
  const entry=c.field==='boards'?(next.boards||[]).find(b=>b.id===c.key):null;
  const live=c.field==='boards'?entry?.board:next.board;
  if(!live)return null;
  const {nodes,edges}=removedBoardParts(c),liveNodes=live.nodes||[],liveEdges=live.edges||[];
  const items=new Set((next.items||[]).map(i=>i.id)),nodeIds=new Set(liveNodes.map(n=>n.id)),edgeIds=new Set(liveEdges.map(e=>e.id));
  if(nodes.some(n=>nodeIds.has(n.id)||n.itemId&&!items.has(n.itemId))||edges.some(e=>edgeIds.has(e.id)||liveEdges.some(l=>l.from===e.from&&l.to===e.to)))return null;
  for(const n of nodes)nodeIds.add(n.id);
  if(edges.some(e=>!nodeIds.has(e.from)||!nodeIds.has(e.to)))return null;
  const board={...live,nodes:[...liveNodes,...nodes],edges:[...liveEdges,...edges]};
  if(c.field==='boards')next.boards=next.boards.map(b=>b.id===c.key?{...b,board}:b);
  else next.board=board;
 }
 return next;
}
export function restoreRecovery(current,log,recordId,itemId){
 const record=log.find(r=>r.id===recordId);
 if(!record)return {ok:false,reason:'missing'};
 if(itemId!==undefined){
  const removed=record.changes.find(c=>c.field==='items'&&c.key===itemId&&c.before&&!c.after);
  if(!removed||record.restored?.includes(itemId))return {ok:false,reason:'missing'};
  const related=record.changes.filter(c=>['done','passes'].includes(c.field)&&c.key.startsWith(itemId+'@'));
  const next=reverse(current,[removed,...related]);
  if(!next)return {ok:false,reason:'conflict'};
  reinsertBoards(next,record.changes,itemId);
  return {ok:true,next,kind:'restored',log:log.map(r=>r===record?{...r,restored:[...new Set([...(r.restored||[]),itemId])]}:r)};
 }
 if(record.restored?.length)return {ok:false,reason:'conflict'};
 const next=record.kind==="boardDeleted"&&record.changes.every(isBoardChange)?restoreCanvasDeletion(current,record.changes):reverse(current,record.changes);
 if(!next||newDanglingRefs(current,next))return {ok:false,reason:'conflict'};
 return {ok:true,next,kind:'restored',log:log.filter(r=>r!==record)};
}

