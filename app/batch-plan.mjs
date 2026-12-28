import {addOrScheduleEntry} from './desk-shared-entry.mjs';
import {normalizeScheduledDays,scheduleItemOnDays} from './dates.mjs';
import {dayColors,normalizeSwatch} from './day-look.mjs';
import {validDayIcon} from './day-icons.mjs';
import {applyPasses,taskProgress} from './activity-metrics.mjs';

export const batchDays=normalizeScheduledDays;
export const batchTime=days=>{const dates=batchDays(days);return dates.length?{start:dates[0],end:dates.at(-1),count:dates.length}:null;};
export const hasBatchPlan=plan=>!!(plan.color||plan.task||plan.category);
export function applyBatchPlan(data,days,plan,{newId,now,at}){
 const dates=batchDays(days);
 if(!dates.length||!hasBatchPlan(plan))return data;
 const next={...data};
 if(plan.color){
  const {id,mode,label,swatch,clear,icon}=plan.color;
  const custom=normalizeSwatch(swatch);
  if(clear||(Object.hasOwn(dayColors,id)||custom)&&['border','fill'].includes(mode)){
   const looks={...data.dayLooks},topicId=!clear&&dates.length>1?newId?.():null;
   for(const date of dates){
    if(clear)delete looks[date];
    else {const mark=validDayIcon(icon===undefined||icon==='keep'?looks[date]?.icon:icon,data.customDayIcons??{});looks[date]={color:id,mode,label:label?.trim().slice(0,40)||'',...(custom?{swatch:custom}:{}),...(mark?{icon:mark}:{}),...(topicId?{topicId}:{})};}
   }
   next.dayLooks=looks;
   if(!clear&&custom)next.dayPalette={...data.dayPalette,[id]:custom};
  }
 }
 if(plan.category){
  const {id,created}=plan.category;
  if(created&&!data.categories?.some(c=>c[0]===id))next.categories=[...(data.categories||[]),[id,created.name,created.hex]];
  next.dayCategories={...data.dayCategories};
  for(const date of dates)next.dayCategories[date]=id;
 }
 const task=plan.task;
 if(task?.kind==='pass'){
  const approved=new Set(task.keys);
  const keys=dates.filter(date=>date<=now).flatMap(date=>taskProgress(data.items,data.done,data.passes,date,now).rows.filter(r=>r.item.carryForward!==true&&r.status==='pending'&&approved.has(r.key)).map(r=>r.key));
  next.passes=applyPasses(data.done,data.passes,keys,task.reason,at);
 }else if(task?.kind==='existing'||task?.from){
  const source=(data.items||[]).find(i=>i.id===(task.sourceId??task.from)&&i.carryForward!==true&&!i.archived&&(i.kind==='note'||i.kind==='task'));
  if(source){
   const item=scheduleItemOnDays(source,dates);
   if(item!==source)next.items=data.items.map(i=>i.id===source.id?item:i);
  }
 }else if(task?.name?.trim()){
  const item=scheduleItemOnDays({id:newId(),day:dates[0],name:task.name.trim(),body:task.body||'',kind:task.kind==='note'?'note':'task',cat:plan.category?.id??task.cat??'',time:task.time||'',repeat:'none'},dates);
  next.items=addOrScheduleEntry(data.items,item).items;
 }
 return Object.keys(next).some(k=>next[k]!==data[k])?next:data;
}