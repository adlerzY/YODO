import {applies,explicitDays,scheduleItemOnDays,today} from './dates.mjs';
import {carryDate,isCarryForward} from './carry-forward.mjs';

function valid(day){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return false;
 const d=new Date(day+'T12:00:00Z');return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===day;
}
const active=i=>!i.archived&&(i.kind==='task'||i.kind==='note');
const matches=(data,item,day,key,now)=>!item.skippedDays?.includes(day)&&((isCarryForward(item)?carryDate(item,data.done,now)===day:applies(item,day))||(item.kind==='task'&&Boolean(data.done?.[key]||data.passes?.[key])));
const recurring=item=>item.kind==='task'&&Boolean(item.repeat)&&item.repeat!=='none';

export function selectedOccurrences(data,days,now=today()){
 const dates=[...new Set(days.filter(valid))].sort();
 return data.items.filter(active).flatMap(item=>{
  const occurrences=dates.flatMap(day=>{const key=item.id+'@'+day;return matches(data,item,day,key,now)?[{day,key}]:[]});
  return occurrences.length?[{id:item.id,item,occurrences}]:[];
 });
}

export function removeAnnualItems(data,entries,{whole=false,now=today()}={}){
 const byId=new Map(data.items.filter(active).map(i=>[i.id,i]));
 const removeIds=new Set(), removeKeys=new Set(), skip=new Map(), datesRemoved=new Map();
 for(const entry of entries){
  if(!entry||!valid(entry.day))continue;
  const {id,day}=entry,item=byId.get(id),key=id+'@'+day;
  if(!item||!matches(data,item,day,key,now))continue;
  if(whole||isCarryForward(item))removeIds.add(id);
  else if(recurring(item)){if(!skip.has(id))skip.set(id,new Set(item.skippedDays??[]));skip.get(id).add(day);}
  else if(explicitDays(item).includes(day)){if(!datesRemoved.has(id))datesRemoved.set(id,new Set());datesRemoved.get(id).add(day);}
  removeKeys.add(key);
 }
 return removeEntries(data,removeIds,removeKeys,skip,datesRemoved);
}

export function removeAnnualPrograms(data,ids){
 const selected=new Set(ids);
 const removeIds=new Set(data.items.filter(i=>active(i)&&selected.has(i.id)).map(i=>i.id));
 return removeEntries(data,removeIds,new Set(),new Map());
}

function removeEntries(data,removeIds,removeKeys,skip,datesRemoved=new Map()){
 if(!removeKeys.size&&!removeIds.size)return data;
 const clean=map=>Object.fromEntries(Object.entries(map??{}).filter(([key])=>!removeKeys.has(key)&&!removeIds.has(key.slice(0,key.lastIndexOf('@')))));
 const items=data.items.filter(i=>!removeIds.has(i.id)).map(i=>{
  if(skip.has(i.id))return {...i,skippedDays:[...skip.get(i.id)].sort()};
  if(!datesRemoved.has(i.id))return i;
  const removed=datesRemoved.get(i.id),remaining=explicitDays(i).filter(day=>!removed.has(day)&&!i.skippedDays?.includes(day));
  if(remaining.length)return scheduleItemOnDays({...i,day:remaining[0],scheduledDays:undefined},remaining);
  return {...i,skippedDays:[...new Set([...(i.skippedDays??[]),...removed])].sort()};
 });
 let result={...data,items,done:clean(data.done),passes:clean(data.passes)};
 // Only explicit whole-program deletion removes linked canvas cards.
 if(data.board&&removeIds.size){
  const removedNodes=new Set((data.board.nodes||[]).filter(n=>removeIds.has(n.itemId)).map(n=>n.id));
  result={...result,board:{...data.board,nodes:(data.board.nodes||[]).filter(n=>!removedNodes.has(n.id)),edges:(data.board.edges||[]).filter(e=>!removedNodes.has(e.from)&&!removedNodes.has(e.to))}};
 }
 return result;
}
