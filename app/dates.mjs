const fmt=new Intl.DateTimeFormat('fa-IR-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
const tehran=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Tehran',year:'numeric',month:'2-digit',day:'2-digit'});
const M=86400000;
export const months='فروردین اردیبهشت خرداد تیر مرداد شهریور مهر آبان آذر دی بهمن اسفند'.split(' ');
export const fa=n=>Number(n).toLocaleString('fa-IR');
export function today(instant=new Date()){
 const {year,month,day}=Object.fromEntries(tehran.formatToParts(instant).map(part=>[part.type,part.value]));
 return year+'-'+month+'-'+day;
}
export const date=k=>new Date(k+'T12:00:00Z');
export const add=(k,n)=>new Date(+date(k)+n*M).toISOString().slice(0,10);
const englishDate=new Intl.DateTimeFormat('en-US',{timeZone:'UTC',year:'numeric',month:'long',day:'numeric'});
export const gregorianTitle=k=>k?englishDate.format(date(k)):'';
export const parts=(k,lang='fa')=>{
 if(lang==='en'){
  const [year,month,day]=k.split('-').map(Number);
  return {year,month,day};
 }
 return Object.fromEntries(fmt.formatToParts(date(k)).filter(p=>p.type!=='literal').map(p=>[p.type,+p.value]));
};
export const title=k=>{const p=parts(k);return fa(p.day)+' '+months[p.month-1]+' '+p.year.toLocaleString('fa-IR',{useGrouping:false})};
export const first=(k,lang)=>add(k,1-parts(k,lang).day);
export const monthNext=(k,v,lang)=>first(add(first(k,lang),v<0?-1:32),lang);
export const weekday=k=>(date(k).getUTCDay()+1)%7;
// Weekday IDs stay Saturday-based in storage, independent of display order.
export const weekIndex=(k,lang)=>lang==='en'?date(k).getUTCDay():weekday(k);
export function monthGrid(k,lang){const f=first(k,lang), s=add(f,-weekIndex(f,lang));return Array.from({length:42},(_,i)=>add(s,i))}
export function yearGrid(k){const start=add(k,-364),s=add(start,-weekday(start));return Array.from({length:Math.ceil((365+weekday(start))/7)*7},(_,i)=>{const a=add(s,i);return a>=start&&a<=k?a:null});}
export function isDateKey(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))return false;
 const d=date(value);return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;
}
export const normalizeScheduledDays=days=>Array.isArray(days)?[...new Set(days.filter(isDateKey))].sort():[];
export const hasRecurrence=item=>item.kind!=='note'&&!!item.repeat&&item.repeat!=='none';
// For recurring tasks, the list records deliberate extra dates; the recurrence has its own anchor.
export function explicitDays(item){
 return normalizeScheduledDays(hasRecurrence(item)?item.scheduledDays:[item.day,...(Array.isArray(item.scheduledDays)?item.scheduledDays:[])]);
}
export function scheduleItemOnDays(item,days){
 if(item.carryForward===true)return item;
 const requested=normalizeScheduledDays(days);
 if(!requested.length)return item;
 const recurring=hasRecurrence(item),dates=normalizeScheduledDays([...explicitDays(item),...requested]);
 const day=recurring?item.day:dates[0];
 const scheduled=recurring||dates.length>1?dates:undefined;
 const newDays=item.scheduledDays===undefined?scheduled!==undefined:!scheduled||!Array.isArray(item.scheduledDays)||item.scheduledDays.length!==scheduled.length||item.scheduledDays.some((d,i)=>d!==scheduled[i]);
 const selected=new Set(requested);
 const skipped=item.skippedDays?.filter(k=>!selected.has(k));
 const restored=skipped&&skipped.length!==item.skippedDays.length;
 if(!newDays&&day===item.day&&!restored)return item;
 const next={...item,day};
 if(scheduled)next.scheduledDays=scheduled;else delete next.scheduledDays;
 if(restored){if(skipped.length)next.skippedDays=skipped;else delete next.skippedDays;}
 return next;
}
// Legacy monthly rules use Persian months. A language change never moves an occurrence.
export function applies(item,k){
 if(item.skippedDays?.includes(k))return false;
 if(item.scheduledDays?.includes(k))return true;
 if(!hasRecurrence(item))return item.day===k;
 if(k<item.day||(item.repeatUntil&&k>item.repeatUntil))return false;
 if(item.repeat==='daily')return true;
 const days=(item.weekdays?.length?item.weekdays:[weekday(item.day)]);
 if(item.repeat==='weekly')return days.includes(weekday(k));
 const lang=item.repeatCalendar==='gregory'?'en':'fa';
 const a=parts(item.day,lang),b=parts(k,lang);const d=(b.year-a.year)*12+b.month-a.month;
 const step={monthly:1,bimonthly:2,yearly:12}[item.repeat];if(!step||d%step!==0)return false;
 const mode=item.monthMode||'date';const length=parts(add(monthNext(k,1,lang),-1),lang).day;
 if(mode==='nth'){if(!days.includes(weekday(k)))return false;return item.monthOrdinal===-1?b.day+7>length:Math.ceil(b.day/7)===(item.monthOrdinal??1);}
 if(mode==='all')return days.includes(weekday(k));
 return b.day===Math.min(a.day,length);
}
export function marks(items,completions,k){return items.filter(item=>completions[item.id+'@'+k]);}

export function monthOffset(k,offset,lang){
 const day=parts(k,lang).day;let dest=first(k,lang);
 for(let i=0;i<Math.abs(offset);i++)dest=monthNext(dest,Math.sign(offset),lang);
 const length=parts(add(monthNext(dest,1,lang),-1),lang).day;
 return add(dest,Math.min(length,day)-1);
}
export function annualOverview(k,page=0,span=12,lang){
 const {start,end}=annualBounds(k,page,span,lang),s=add(start,-weekIndex(start,lang));
 const days=Math.round((date(end)-date(s))/M);
 return Array.from({length:Math.ceil(days/7)*7},(_,i)=>{const a=add(s,i);return a>=start&&a<end?a:null;});
}

/** Each tile uses 24px plus a 3px gap. Reserve the weekday rail
 * and two edge columns so both navigation directions always fit. */
export function fitAnnualMonths(width){
 const maxWeeks=Math.floor((width-48)/27);
 for(let span=12;span>1;span--){
  if(Math.ceil((span*31+6)/7)+2<=maxWeeks)return span;
 }
 return 1;
}
export function annualBounds(k,page=0,span=12,lang){
 const removed=12-span;
 const past=Math.max(span>1?1:0,3-Math.ceil(removed/2));
 const offset=page*span-past;
 return {start:monthOffset(k,offset,lang),end:monthOffset(k,offset+span,lang)};
}

export const annualTileWidth=28;
export const annualTileGap=3;
export const annualWeekdayRail=48;
const edgeWeek=()=>Array(7).fill(null);
export function fitAnnualColumns(width){
 if(!Number.isFinite(width)||width<=0)return 56;
 return Math.max(3,Math.floor((width-annualWeekdayRail+annualTileGap)/(annualTileWidth+annualTileGap)));
}
function paddedAnnual(dates){
 return [...edgeWeek(),...dates,...edgeWeek()];
}
export function annualWeekView(k,page=0,columns=56,lang){
 columns=Number.isFinite(columns)?Math.max(3,Math.floor(columns)):56;
 const base=annualOverview(k,0,12,lang),full=paddedAnnual(base);
 if(columns>=full.length/7){
  const dates=page===0?base:annualOverview(k,page,12,lang),{start,end}=annualBounds(k,page,12,lang);
  return {dates,chart:paddedAnnual(dates),start,end,isFull:true};
 }
 const trimmed=Math.max(0,base.length/7-(columns-2));
 const leftTrim=Math.min(Math.ceil(trimmed/2),Math.floor(base.indexOf(k)/7));
 const rightLimit=Math.floor((base.length-1-base.indexOf(k))/7);
 const left=Math.max(leftTrim,trimmed-rightLimit);
 const visible=base.slice(left*7,(base.length/7-(trimmed-left))*7);
 const firstDay=visible.find(Boolean),lastDay=visible.findLast(Boolean);
 const count=visible.length;
 const nextStart=add(lastDay,1);
 const firstCol=page<0?add(add(firstDay,-weekIndex(firstDay,lang)),page*count):page>0?add(nextStart,-weekIndex(nextStart,lang)+(page-1)*count):null;
 const start=page===0?firstDay:page===1?nextStart:firstCol;
 const end=page===0?nextStart:page===-1?firstDay:add(firstCol,count);
 const dates=page===0?visible:Array.from({length:count},(_,i)=>{
  const d=add(firstCol,i);return d>=start&&d<end?d:null;
 });
 return {dates,chart:[...edgeWeek(),...dates,...edgeWeek()],start,end,isFull:false};
}

