'use client';
import {useState,useMemo} from 'react';
import {useDeskLocale} from './locale';
import {add,first,monthOffset,parts,explicitDays,scheduleItemOnDays} from './dates.mjs';
import './entry-display-dates.css';

const validDay=k=>typeof k==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(k)&&Number.isFinite(Date.parse(k))&&new Date(k+'T00:00:00Z').toISOString().slice(0,10)===k;
const LIMIT=5000;
function allDates(start,end){
 if(!validDay(start)||!validDay(end)||end<start)return null;
 const count=Math.floor((Date.parse(end)-Date.parse(start))/86400000)+1;
 if(count>LIMIT)return null;
 return Array.from({length:count},(_,i)=>add(start,i));
}
export default function EntryDisplayDates({item,onChange}){
 const {t,fa,title,lang}=useDeskLocale();
 const recurring=item.kind==='task'&&item.repeat&&item.repeat!=='none';
 const days=useMemo(()=>explicitDays(item).filter(k=>!(item.skippedDays||[]).includes(k)),[item]);
 const [start,setStart]=useState(item.day),[end,setEnd]=useState(item.day),[limit,setLimit]=useState(12),[error,setError]=useState('');
 const count=days.length;
 function addRange(){
  const range=allDates(start,end);
  if(!range){setError(t('بازه نامعتبر یا بیش از حد طولانی است.','Invalid date range or too many days.'));return;}
  const next=scheduleItemOnDays(item,range);
  if(explicitDays(next).length>LIMIT){setError(t('حداکثر ۵۰۰۰ تاریخ نمایش برای یک مورد.','Up to 5,000 display dates per entry.'));return;}
  setError('');onChange(next);
 }
 function wholeYear(){
  if(!validDay(item.day))return;
  const p=parts(item.day,lang),a=first(monthOffset(item.day,1-p.month,lang),lang),b=add(monthOffset(a,12,lang),-1);
  setStart(a);setEnd(b);setError('');
 }
 function removeDay(k){
  if(!recurring&&days.length<=1)return;
  const remaining=explicitDays(item).filter(d=>d!==k);
  // A supplemental recurring date can be removed without altering its recurrence rule.
  if(recurring){onChange({...item,scheduledDays:remaining.length?remaining:undefined});return;}
  const live=remaining.filter(d=>!(item.skippedDays||[]).includes(d));
  if(!live.length)return;
  onChange({...item,day:remaining[0],scheduledDays:remaining.length>1?remaining:undefined});
 }
 return <details className="entryDisplayDates">
  <summary><span>{t('تاریخ‌های نمایش','Display dates')}</span><small>{recurring?t(fa(count)+' تاریخ اضافه',''+count+' extra dates'):fa(count)+' '+t('روز',count===1?'day':'days')}</small></summary>
  <div className="entryDisplayDatesBody">
   <p>{t('یک مورد مشترک در هر تعداد تاریخ نمایش داده می‌شود. تغییر متن در تمام تاریخ‌ها اعمال می‌شود.','One shared entry appears on all selected dates. Editing its content updates every appearance.')}</p>
   <div className="entryDisplayRange">
    <label>{t('از تاریخ','From')}<input type="date" value={start||''} onChange={e=>{setStart(e.target.value);if(!end||e.target.value>end)setEnd(e.target.value)}}/></label>
    <label>{t('تا تاریخ','To')}<input type="date" value={end||''} min={start||undefined} onChange={e=>setEnd(e.target.value)}/></label>
    <button type="button" onClick={wholeYear}>{t('کل سال','Whole year')}</button>
    <button type="button" className="primary" onClick={addRange} disabled={!start||!end||end<start}>{t('افزودن تاریخ‌ها','Add dates')}</button>
   </div>
   {error&&<p role="alert" className="warning">{error}</p>}
   {count>0&&<div className="entryDisplayChips">{days.slice(0,limit).map(day=><span key={day}>{title(day)}<button type="button" aria-label={t('حذف نمایش در ','Remove display on ')+title(day)} disabled={!recurring&&count===1} onClick={()=>removeDay(day)}>×</button></span>)}</div>}
   {count>limit&&<button type="button" className="entryDisplayMore" onClick={()=>setLimit(n=>n+31)}>{t('تاریخ‌های بیشتر','More dates')} ({fa(count-limit)})</button>}
  </div>
 </details>;
}
