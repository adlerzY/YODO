import {applies,fa,hasRecurrence,today} from './dates.mjs';
import {projectCarryItems} from './carry-forward.mjs';
export const occurrenceKey=(id,day)=>id+'@'+day;
export function taskProgress(items,done={},passes={},day,now=today()){
 const rows=[];items=projectCarryItems(items,done,now);
 for(const item of items){if(item.kind!=='task')continue;const key=occurrenceKey(item.id,day);const pass=passes?.[key];const completed=Boolean(done?.[key]);if(!completed&&!pass&&(item.archived||!applies(item,day)))continue;rows.push({item,key,day,pass,status:completed?'done':pass?'pass':'pending'});}
 const rank={done:0,pass:1,pending:2};
 rows.sort((a,b)=>rank[a.status]-rank[b.status]||(a.item.time||'99').localeCompare(b.item.time||'99'));
 const completed=rows.filter(x=>x.status==='done').length,passed=rows.filter(x=>x.status==='pass').length,total=rows.length,pending=total-completed-passed;
 return {rows,completed,passed,total,pending,ratio:fa(completed)+'/'+fa(total),badge:total&&!pending?(passed?'pass':'done'):null};
}
export function applyPasses(done={},passes={},keys,reason,at){const text=reason.trim().slice(0,240);if(!text)return passes;const next={...passes};for(const key of keys)if(!done[key]&&!next[key])next[key]={reason:text,at};return next;}
export function annualChecklistStatus(day,today,progress){
 return !day||!today||day>=today||!progress?.total?null:progress.pending?'missed':progress.passed?'pass':'done';
}

// Group one-off tasks once, retaining source order for ties. Historical
// statuses can outlive a schedule change, including on an archived task.
export function progressByDay(items,done={},passes={},dates,now=today()){
 items=projectCarryItems(items,done,now);
 const buckets=new Map(dates.filter(Boolean).map(day=>[day,[]]));
 if(!buckets.size)return {};
 const history=new Map();
 for(const table of [done,passes]){
  for(const [key,value] of Object.entries(table||{})){
   if(!value)continue;
   const at=key.lastIndexOf('@'),day=key.slice(at+1);
   if(at<1||!buckets.has(day))continue;
   const id=key.slice(0,at);
   if(!history.has(id))history.set(id,new Set());
   history.get(id).add(day);
  }
 }
 for(const item of items){
  if(item.kind!=='task')continue;
  const days=history.get(item.id)||new Set();
  if(!item.archived){
   if(hasRecurrence(item)){
    for(const day of buckets.keys())if(applies(item,day))days.add(day);
   }else{
    days.add(item.day);
    for(const day of item.scheduledDays||[])days.add(day);
   }
  }
  for(const day of days)buckets.get(day)?.push(item);
 }
 return Object.fromEntries(Array.from(buckets,([day,rows])=>[day,taskProgress(rows,done,passes,day,now)]));
}
