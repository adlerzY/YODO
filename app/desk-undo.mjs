const silentKeys=new Set(['themeColor','hideMonthTitles','hideYearTitles','hideAnnualChecklist','hideAnnualHover','disableAnnualHoverPage']);
const eq=(a,b)=>Object.is(a,b)||JSON.stringify(a)===JSON.stringify(b);
export function undoPatch(before,after,{includeView=false}={}){
 const changes=[];
 for(const key of new Set([...Object.keys(before),...Object.keys(after)])){
  if(!includeView&&silentKeys.has(key))continue;
  const beforeExists=Object.hasOwn(before,key),afterExists=Object.hasOwn(after,key);
  if(beforeExists===afterExists&&eq(before[key],after[key]))continue;
  changes.push({key,beforeExists,afterExists,before:before[key],after:after[key]});
 }
 return changes;
}
export function reverseUndo(current,changes){
 if(!changes.length||changes.some(c=>Object.hasOwn(current,c.key)!==c.afterExists||!eq(current[c.key],c.after)))return null;
 const next={...current};
 for(const c of changes){if(c.beforeExists)next[c.key]=c.before;else delete next[c.key];}
 return next;
}
export function undoLabel(before,after,changes){
 const keys=new Set(changes.map(c=>c.key));
 if(keys.has('items')){
  const old=before.items||[],next=after.items||[],oldIds=new Set(old.map(i=>i.id)),nextById=new Map(next.map(i=>[i.id,i]));
  if(old.some(i=>!nextById.has(i.id)))return 'deleted';
  if(next.some(i=>!oldIds.has(i.id)))return 'created';
  if(old.some(i=>nextById.get(i.id)?.archived!==i.archived))return 'archive';
  return 'edited';
 }
 if(keys.has('done')||keys.has('passes'))return 'status';
 if(keys.has('boards')||keys.has('board'))return 'board';
 if(keys.has('layout'))return 'layout';
 if(keys.has('language'))return 'language';
 if(keys.has('dayLooks')||keys.has('dayCategories')||keys.has('dayPalette'))return 'day';
 if(keys.has('categories')||keys.has('categoryOverrides'))return 'category';
 return 'saved';
}

/** A creation is quiet only when all previously existing records are unchanged. */
export function pureAddition(before,after,changes){
 if(!changes.length)return false;
 const onlyAppend=(old=[],next=[],key=record=>record.id,unchanged=eq)=>{
  if(!Array.isArray(old)||!Array.isArray(next)||old.length>next.length)return false;
  const indexed=new Map(next.map(record=>[key(record),record]));
  return old.every(record=>indexed.has(key(record))&&unchanged(record,indexed.get(key(record))));
 };
 const boardAppend=(old,next)=>{
  if(!old||!next)return false;
  const {nodes:oldNodes=[],edges:oldEdges=[],...oldMeta}=old,{nodes:nextNodes=[],edges:nextEdges=[],...nextMeta}=next;
  return eq(oldMeta,nextMeta)&&onlyAppend(oldNodes,nextNodes)&&onlyAppend(oldEdges,nextEdges);
 };
 const boardsAppend=(old,next)=>onlyAppend(old,next,row=>row.id,(a,b)=>{
  const {board:oldBoard,...oldMeta}=a,{board:nextBoard,...nextMeta}=b;
  return eq(oldMeta,nextMeta)&&boardAppend(oldBoard,nextBoard);
 });
 return changes.every(({key})=>{
  if(key==='items')return onlyAppend(before.items||[],after.items||[]);
  if(key==='folders')return onlyAppend(before.folders||[],after.folders||[]);
  if(key==='vaults')return onlyAppend(before.vaults||[],after.vaults||[]);
  if(key==='categories')return onlyAppend(before.categories||[],after.categories||[],row=>row[0]);
  if(key==='boards')return boardsAppend(before.boards||[],after.boards||[]);
  if(key==='board')return boardAppend(before.board||{},after.board||{});
  return false;
 });
}
