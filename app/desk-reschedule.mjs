import {applies,explicitDays,hasRecurrence,isDateKey,normalizeScheduledDays,scheduleItemOnDays} from './dates.mjs';
import {occurrenceKey} from './activity-metrics.mjs';
import {selectedTaskRows} from './desk-selection.mjs';

export const continuableTasks=(data,keys)=>selectedTaskRows(data,[...new Set(keys)].filter(k=>typeof k==='string'&&isDateKey(k.slice(-10)))).filter(r=>!r.item.archived&&r.item.carryForward!==true&&(r.status!=='pending'||applies(r.item,r.day)));
export const movableTasks=(data,keys)=>continuableTasks(data,keys).filter(r=>r.status==='pending');

/** Add a new occurrence of the same task, preserving every historical record. */
export function continueTasks(data,keys,destination){
 if(!isDateKey(destination))return {data,added:0,skipped:0,error:'date'};
 const wanted=[...new Set(keys)],rows=continuableTasks(data,wanted);
 if(!rows.length||rows.length!==wanted.length)return {data,added:0,skipped:0,error:'changed'};
 const replacements=new Map(),seen=new Set();let skipped=0;
 for(const {item} of rows){
  if(seen.has(item.id))continue;
  seen.add(item.id);
  const key=occurrenceKey(item.id,destination);
  if(applies(item,destination)||data.done?.[key]||data.passes?.[key]){skipped++;continue;}
  const next=scheduleItemOnDays(item,[destination]);
  if(next!==item)replacements.set(item.id,next);else skipped++;
 }
 if(!replacements.size)return {data,added:0,skipped,error:'exists'};
 return {data:{...data,items:data.items.map(i=>replacements.get(i.id)||i)},added:replacements.size,skipped,error:null};
}

/** Move occurrences, not task entities. A recurrence's anchor and rule never change. */
export function rescheduleTasks(data,keys,destination){
 if(!isDateKey(destination))return {data,moved:0,merged:0,error:'date'};
 const wanted=[...new Set(keys)],rows=movableTasks(data,wanted);
 if(!rows.length||rows.length!==wanted.length)return {data,moved:0,merged:0,error:'changed'};
 const groups=new Map();
 for(const r of rows){
  if(r.day===destination)continue;
  if(!groups.has(r.item.id))groups.set(r.item.id,{item:r.item,days:[]});
  groups.get(r.item.id).days.push(r.day);
 }
 if(!groups.size)return {data,moved:0,merged:0,error:'same'};
 let moved=0,merged=0;
 const replacements=new Map();
 for(const [id,{item,days}] of groups){
  const key=occurrenceKey(id,destination);
  // Never overwrite historical completion or excuse records at the destination.
  if(data.done?.[key]||data.passes?.[key])return {data,moved:0,merged:0,error:'resolved'};
  const sources=new Set(days),recurring=hasRecurrence(item);
  const existing=applies(item,destination);
  const explicit=normalizeScheduledDays(explicitDays(item).filter(d=>!sources.has(d)));
  const next={...item};
  if(recurring){
   // Exclude only the selected instances; extra dates and the series stay intact.
   if(explicit.length)next.scheduledDays=explicit;else delete next.scheduledDays;
   next.skippedDays=normalizeScheduledDays([...(item.skippedDays||[]).filter(d=>d!==destination),...days]);
   if(!applies(next,destination))next.scheduledDays=normalizeScheduledDays([...explicit,destination]);
  }else{
   const dates=normalizeScheduledDays([...explicit,destination]);
   next.day=dates[0];
   if(dates.length>1)next.scheduledDays=dates;else delete next.scheduledDays;
   if(item.skippedDays){const skipped=item.skippedDays.filter(d=>d!==destination);if(skipped.length)next.skippedDays=skipped;else delete next.skippedDays;}
  }
  replacements.set(id,next);
  moved+=days.length;
  merged+=days.length-(existing?0:1);
 }
 return {data:{...data,items:data.items.map(i=>replacements.get(i.id)||i)},moved,merged,error:null};
}
