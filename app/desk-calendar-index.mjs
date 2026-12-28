import {applies,hasRecurrence,today} from './dates.mjs';
import {projectCarryItems} from './carry-forward.mjs';

/** Same order and historic visibility as the month view's per-day scan.
 * One-off entries are bucketed once, and only recurrence rules visit every day. */
export function entriesByDay(items,done={},passes={},dates,now=today()){
 items=projectCarryItems(items,done,now);
 const buckets=new Map(dates.map(day=>[day,[]]));
 if(!buckets.size)return {};
 const history=new Map();
 for(const table of [done||{},passes||{}]){
  for(const [key,value] of Object.entries(table)){
   if(!value)continue;
   const at=key.lastIndexOf('@'),day=key.slice(at+1);
   if(at<1||!buckets.has(day))continue;
   const id=key.slice(0,at);
   if(!history.has(id))history.set(id,new Set());
   history.get(id).add(day);
  }
 }
 for(const item of items){
  if(item.archived)continue;
  const previous=history.get(item.id);
  if(!hasRecurrence(item)&&!previous&&!item.scheduledDays?.length){
   if(!item.skippedDays?.includes(item.day))buckets.get(item.day)?.push(item);
   continue;
  }
  const days=new Set(previous);
  if(hasRecurrence(item)){
   for(const day of buckets.keys())if(applies(item,day))days.add(day);
  }else{
   if(buckets.has(item.day)&&!item.skippedDays?.includes(item.day))days.add(item.day);
   for(const day of item.scheduledDays||[])if(buckets.has(day)&&!item.skippedDays?.includes(day))days.add(day);
  }
  for(const day of days)buckets.get(day)?.push(item);
 }
 return Object.fromEntries(buckets);
}
