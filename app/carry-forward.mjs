import {today,isDateKey} from './dates.mjs';

// A carry-forward task is a single entity. Pending dates are projected, never
// written on rollover. On completion the entity moves to the actual day.
export const isCarryForward=item=>item?.kind==='task'&&item.carryForward===true;
const key=(id,day)=>id+'@'+day;
export function carryDate(item,done={},now=today()){
 if(!isCarryForward(item)||item.archived||done?.[key(item.id,item.day)]||!isDateKey(now))return item.day;
 return item.day<now?now:item.day;
}
export function projectCarryItems(items,done={},now=today()){
 if(!items.some(isCarryForward))return items;
 return items.map(item=>{const day=carryDate(item,done,now);return day===item.day?item:{...item,day};});
}
export function canEnableCarry(item,data){
 const single=i=>i.kind==='task'&&(!i.repeat||i.repeat==='none')&&!(i.scheduledDays?.length>1)&&!i.skippedDays?.length;
 if(!single(item))return false;
 const previous=data.items?.find(i=>i.id===item.id);if(previous&&!single(previous))return false;
 return !item.id||![data.done,data.passes].some(table=>Object.keys(table||{}).some(k=>k.startsWith(item.id+'@')&&table[k]));
}
export function canCheckTask(item,day,done,now=today()){
 return !isCarryForward(item)||(!item.archived&&carryDate(item,done,now)===day&&(day===now||!!done?.[key(item.id,item.day)]));
}
export function setTaskCompletion(data,id,day,checked,now=today()){
 const item=data.items.find(i=>i.id===id&&i.kind==='task');
 if(!item||!isDateKey(day))return data;
 if(isCarryForward(item)){
  if(!canCheckTask(item,day,data.done,now))return data;
  const old=key(id,item.day),done={...data.done},passes={...data.passes};
  if(!checked){if(!done[old])return data;delete done[old];return {...data,done};}
  if(done[old])return data;
  // Only the day actually checked becomes a recorded occurrence.
  const next=key(id,now);delete done[old];delete passes[old];delete passes[next];done[next]=true;
  return {...data,done,passes,items:item.day===now?data.items:data.items.map(i=>i.id===id?{...i,day:now}:i)};
 }
 const occurrence=key(id,day),passes={...data.passes};delete passes[occurrence];
 return {...data,passes,done:{...data.done,[occurrence]:checked}};
}
