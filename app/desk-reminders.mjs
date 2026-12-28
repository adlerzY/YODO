import {add,applies} from './dates.mjs';
import {projectCarryItems} from './carry-forward.mjs';

/** Scheduling follows the same Tehran wall time as the desk calendar. */
const wallClock=new Intl.DateTimeFormat('en-CA-u-nu-latn-hc-h23',{
 timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit',
 hour:'2-digit',minute:'2-digit',
});
export function reminderWallTime(instant){
 const parts=Object.fromEntries(wallClock.formatToParts(instant).map(x=>[x.type,x.value]));
 return {date:parts.year+'-'+parts.month+'-'+parts.day,minute:Number(parts.hour)*60+Number(parts.minute)};
}
function minuteFor(value){
 if(typeof value!=='string'||!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(value))return null;
 return Number(value.slice(0,2))*60+Number(value.slice(3,5));
}
/**
 * Return only recently due, unresolved task occurrences. Never alert long-overdue
 * items merely because the user opened the app. A bounded lookback handles timer jitter.
 */
export function dueDeskReminders(data,instant=new Date(),{lookbackMinutes=3,limit=20}={}){
 if(!Array.isArray(data?.items)||!Number.isFinite(+instant))return [];
 const clock=reminderWallTime(instant),window=Math.min(15,Math.max(0,lookbackMinutes));
 const days=[{date:clock.date,offset:0}];
 if(clock.minute<window)days.push({date:add(clock.date,-1),offset:-1440});
 const results=[];
 for(const item of projectCarryItems(data.items,data.done,clock.date)){
  if(item?.kind!=='task'||item.archived||typeof item.id!=='string'||!item.id||typeof item.name!=='string'||typeof item.day!=='string')continue;
  const minute=minuteFor(item.time);
  if(minute===null)continue;
  for(const candidate of days){
   const dueMinute=minute+candidate.offset,age=clock.minute-dueMinute,key=item.id+'@'+candidate.date;
   if(age<0||age>window||data.done?.[key]||data.passes?.[key]||!applies(item,candidate.date))continue;
   results.push({key,tag:'desk-reminder:'+key+'@'+item.time.slice(0,5),itemId:item.id,date:candidate.date,time:item.time.slice(0,5),title:item.name});
  }
 }
 return results.sort((a,b)=>a.date.localeCompare(b.date)||a.time.localeCompare(b.time)||a.key.localeCompare(b.key)).slice(0,Math.max(0,limit));
}
/** Per-device delivery receipts remain bounded; only an identifier, not task content, is stored. */
export function freshReminderReceipts(value,now=Date.now()){
 if(!value||typeof value!=='object'||Array.isArray(value))return {};
 return Object.fromEntries(Object.entries(value).filter(([id,at])=>{
  return id.startsWith('desk-reminder:')&&Number.isFinite(at)&&at>now-48*3600*1000&&at<=now+60000;
 }).sort((a,b)=>b[1]-a[1]).slice(0,600));
}
