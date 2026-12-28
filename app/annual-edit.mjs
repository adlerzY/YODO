import {explicitDays,normalizeScheduledDays} from './dates.mjs';
import {validQuickEnd} from './annual-entry.mjs';

export const repeatModes=['none','daily','weekly','monthly','bimonthly','yearly'];
const scheduleKeys=['repeat','repeatCalendar','repeatUntil','weekdays','monthMode','monthOrdinal'];
export function editAnnualPrograms(data,patches,categories){
 if(!patches?.length)return {data};
 const allowed=new Set(categories.map(c=>c[0])),updates=new Map();
 for(const {id,patch} of patches){
  const current=data.items.find(i=>i.id===id&&!i.archived);
  if(!current)return {error:'یکی از برنامه‌ها دیگه در دسترس نیست.',data};
  let item={...current};
  if(Object.hasOwn(patch,'name'))item.name=patch.name.trim().slice(0,120);
  if(Object.hasOwn(patch,'body'))item.body=patch.body;
  if(Object.hasOwn(patch,'day'))item.day=patch.day;
  if(Object.hasOwn(patch,'cat')&&(patch.cat===''||allowed.has(patch.cat)))item.cat=patch.cat;
  if(Object.hasOwn(patch,'time'))item.time=patch.time;
  if(current.kind==='task')for(const field of scheduleKeys)if(Object.hasOwn(patch,field))item[field]=patch[field];
  const repeated=current.kind==='task'&&item.repeat&&item.repeat!=='none';
  if(current.carryForward===true&&(repeated||patch.scheduledDays?.length||(data.done?.[id+'@'+current.day]&&item.day!==current.day)))return {error:'کار ماندگار فقط یک تاریخ دارد.',data};
  if(!item.name||!validQuickEnd(item.day,item.day))return {error:'عنوان و تاریخ شروع باید درست باشن.',data};
  if(Object.hasOwn(patch,'scheduledDays')){
   if(!Array.isArray(patch.scheduledDays)||patch.scheduledDays.some(day=>!validQuickEnd(day,day)))return {error:'عنوان و تاریخ شروع معتبر وارد کنید.',data};
   const days=normalizeScheduledDays(repeated?patch.scheduledDays:[item.day,...patch.scheduledDays]);
   if(!repeated)item.day=days[0];
   if(days.length>(repeated?0:1))item.scheduledDays=days;else delete item.scheduledDays;
  }else if(!repeated&&(item.day!==current.day||current.repeat!==item.repeat)){
   const days=normalizeScheduledDays([item.day,...explicitDays(current).filter(day=>day!==current.day)]);
   item.day=days[0];
   if(days.length>1)item.scheduledDays=days;else delete item.scheduledDays;
  }
  if(repeated&&item.repeatUntil&&!validQuickEnd(item.day,item.repeatUntil))return {error:'پایان تکرار «'+item.name+'» نمی‌تونه قبل از شروعش باشه.',data};
  if(repeated&&!repeatModes.includes(item.repeat))return {error:'نوع تکرار معتبر نیست.',data};
  updates.set(id,item);
 }
 return {data:{...data,items:data.items.map(i=>updates.get(i.id)||i)}};
}