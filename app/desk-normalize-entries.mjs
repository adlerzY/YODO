// Merge structurally equivalent, non-recurring legacy entries only.  Distinct
// scheduled days become occurrences; the earliest source remains the entity.
const known=new Set(['id','day','scheduledDays','name','body','kind','document','cat','time','archived','demo','links','repeat','repeatUntil','weekdays','monthMode','monthOrdinal','skippedDays']);
const dayText=/^\d{4}-\d{2}-\d{2}$/;
const equal=(a,b)=>Object.is(a,b)||JSON.stringify(a)===JSON.stringify(b);
const has=(x,key)=>Object.hasOwn(x,key);
function schedule(item){
 if(!dayText.test(item.day||'')||(item.scheduledDays!==undefined&&!Array.isArray(item.scheduledDays)))return null;
 const days=[item.day,...(item.scheduledDays||[])];
 if(days.some(d=>typeof d!=='string'||!dayText.test(d)))return null;
 return [...new Set(days)].sort();
}
function fingerprint(item){
 // Exact content, not the fuzzy title matching used for UI search.
 const extra=Object.keys(item).filter(k=>!known.has(k)).sort().map(k=>[k,item[k]]);
 return JSON.stringify([item.name,item.body??'',item.kind,!!item.document,item.cat??'',item.time??'',!!item.archived,!!item.demo,
  item.repeatUntil||'',item.weekdays||[],item.monthMode||'date',item.monthOrdinal??1,extra]);
}
function splitOccurrence(key){
 const at=key.lastIndexOf('@');
 if(at<1||!dayText.test(key.slice(at+1)))return null;
 return [key.slice(0,at),key.slice(at+1)];
}
function collectStatuses(done,passes){
 const index=new Map();
 for(const [field,statuses] of [['done',done],['passes',passes]]){
  for(const [key,value] of Object.entries(statuses||{})){
   const parts=splitOccurrence(key);if(!parts)continue;
   const [id,day]=parts;
   if(!index.has(id))index.set(id,new Map());
   const table=index.get(id);
   if(!table.has(day))table.set(day,{});
   table.get(day)[field]=value;
  }
 }
 return index;
}
function statusesCompatible(group,index){
 const seen=new Map();
 for(const {item} of group){
  for(const [day,flags] of index.get(item.id)||[]){
   const past=seen.get(day)||{};
   if(['done','passes'].some(k=>has(past,k)&&has(flags,k)&&!equal(past[k],flags[k])))return false;
   const combined={...past,...flags};
   if(combined.done&&combined.passes)return false;
   seen.set(day,combined);
  }
 }
 return true;
}
function replaceStatusKeys(statuses,aliases){
 if(!statuses)return statuses;
 let next;
 for(const [key,value] of Object.entries(statuses)){
  const parts=splitOccurrence(key);if(!parts)continue;
  const [id,day]=parts,canonical=aliases.get(id);
  if(!canonical)continue;
  next??={...statuses};
  const mergedKey=canonical+'@'+day;
  // Conflicting records are excluded before any aliases are constructed.
  if(!has(next,mergedKey))next[mergedKey]=value;
  delete next[key];
 }
 return next??statuses;
}
function remapLinks(item,aliases){
 if(!Array.isArray(item.links))return item;
 const links=[...new Set(item.links.map(id=>aliases.get(id)||id).filter(id=>id!==item.id))];
 return equal(links,item.links)?item:{...item,links};
}
function remapBoard(board,aliases){
 if(!Array.isArray(board?.nodes))return board;
 let changed=false;
 const nodes=board.nodes.map(node=>{
  const canonical=aliases.get(node?.itemId);
  if(!canonical)return node;
  changed=true;return {...node,itemId:canonical};
 });
 return changed?{...board,nodes}:board;
}
export function normalizeDeskEntries(data){
 if(!Array.isArray(data?.items)||data.items.length<2)return data;
 const groups=new Map(),ids=new Set(),aliases=new Map(),merged=new Map();
 for(const item of data.items){
  if(typeof item?.id!=='string'||!item.id||item.id.includes('@')||ids.has(item.id))return data;
  ids.add(item.id);
  if((item.kind!=='task'&&item.kind!=='note')||typeof item.name!=='string'||!item.name||
    item.carryForward===true||(item.repeat&&item.repeat!=='none')||item.skippedDays?.length)continue;
  const days=schedule(item);if(!days)continue;
  const key=fingerprint(item);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({item,days});
 }
 const statuses=collectStatuses(data.done,data.passes);
 for(const group of groups.values()){
  if(group.length<2)continue;
  const days=group.flatMap(r=>r.days),unique=new Set(days);
  // Overlaps signal genuinely separate entries or an ambiguous legacy group.
  if(unique.size!==days.length||!statusesCompatible(group,statuses))continue;
  const scheduledDays=[...unique].sort(),source=group.find(row=>row.days[0]===scheduledDays[0]).item;
  const links=[...new Set(group.flatMap(({item})=>Array.isArray(item.links)?item.links:[]))];
  merged.set(source.id,{...source,day:scheduledDays[0],scheduledDays,...(links.length?{links}:{})});
  for(const {item} of group)if(item.id!==source.id)aliases.set(item.id,source.id);
 }
 if(!aliases.size)return data;
 const items=data.items.filter(i=>!aliases.has(i.id)).map(i=>remapLinks(merged.get(i.id)||i,aliases));
 const result={...data,items};
 if(has(data,'done'))result.done=replaceStatusKeys(data.done,aliases);
 if(has(data,'passes'))result.passes=replaceStatusKeys(data.passes,aliases);
 if(has(data,'board'))result.board=remapBoard(data.board,aliases);
 if(Array.isArray(data.boards))result.boards=data.boards.map(b=>{
  const board=remapBoard(b.board,aliases);return board===b.board?b:{...b,board};
 });
 return result;
}

