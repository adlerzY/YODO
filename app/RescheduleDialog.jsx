'use client';
import {useEffect,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import {add,isDateKey} from './dates.mjs';
import {continueTasks,rescheduleTasks} from './desk-reschedule.mjs';
import './desk-reschedule.css';

export default function RescheduleDialog({data,rows,now,onSave,onClose}){
 const {t,fa,title}=useDeskLocale(),ref=useRef(null);
 const tomorrow=add(now,1);
 const [mode,setMode]=useState(rows.some(r=>r.status!=='pending')?'continue':'move');
 const [destination,setDestination]=useState(rows.every(r=>r.day<now)?now:rows.every(r=>r.day===tomorrow)?add(tomorrow,1):tomorrow);
 const [chosen,setChosen]=useState(()=>rows.map(r=>r.key));
 const [saveError,setSaveError]=useState(false);
 const continuing=mode==='continue',selectedResolved=rows.some(r=>chosen.includes(r.key)&&r.status!=='pending');
 const preview=chosen.length?(continuing?continueTasks:rescheduleTasks)(data,chosen,destination):null;
 useEffect(()=>{const el=ref.current;el.showModal();return()=>{if(el.open)el.close()}},[]);
 const messages={
  date:t('تاریخ معتبری انتخاب کن.','Choose a valid date.'),
  same:t('این برنامه‌ها از قبل برای همین تاریخ ثبت شده‌اند.','These tasks are already scheduled for this date.'),
  exists:t('این کارها از قبل در تاریخ مقصد ثبت شده‌اند.','These tasks are already on the destination date.'),
  resolved:t('یکی از برنامه‌ها در تاریخ مقصد انجام شده یا رد موجه دارد. تاریخ دیگری انتخاب کن.','A task at the destination is already completed or excused. Choose another date.'),
  changed:t('وضعیت یکی از برنامه‌ها تغییر کرده. دوباره انتخابش کن.','A task has changed. Select it again.')
 };
 const count=continuing?preview?.added:preview?.moved;
 const ready=!!preview&&!preview.error&&count>0;
 return <dialog ref={ref} className="passDialog rescheduleDialog" aria-labelledby="reschedule-title" onCancel={e=>{e.preventDefault();onClose()}}>
  <form onSubmit={e=>{e.preventDefault();if(ready&&!onSave(chosen,destination,mode))setSaveError(true)}}>
   <div className="panelHead"><div><h2 id="reschedule-title">{t('زمان‌بندی برنامه‌ها','Schedule tasks')}</h2></div><button type="button" onClick={onClose} aria-label={t('بستن','Close')}>×</button></div>
   <div className="rescheduleModes" role="group" aria-label={t('نوع زمان‌بندی','Schedule action')}>
    <button type="button" aria-pressed={!continuing} onClick={()=>{setMode('move');setSaveError(false)}}>{t('انتقال','Move')}</button>
    <button type="button" aria-pressed={continuing} onClick={()=>{setMode('continue');setSaveError(false)}}>{t('ادامهٔ کار','Continue task')}</button>
   </div>
   <p className="rescheduleHint">{continuing?t('کار قبلی می‌ماند؛ یک نوبت جدید برای انجام در تاریخ مقصد ثبت می‌شود.','The original stays; a new pending occurrence is scheduled.'):t('فقط نوبت‌های انتخاب‌شدهٔ انجام‌نشده جابه‌جا می‌شوند.','Only the selected unfinished occurrences will move.')}</p>
   {rows.length>1&&<button type="button" onClick={()=>setChosen(chosen.length===rows.length?[]:rows.map(r=>r.key))}>{chosen.length===rows.length?t('برداشتن همه','Deselect all'):t('انتخاب همه','Select all')}</button>}
   <div className="passList">{rows.map(r=><label key={r.key}><input type="checkbox" checked={chosen.includes(r.key)} onChange={()=>{setSaveError(false);setChosen(v=>v.includes(r.key)?v.filter(k=>k!==r.key):[...v,r.key])}}/><span>{r.item.name}</span><small>{title(r.day)}{r.status==='done'?' ✓':r.status==='pass'?' · '+t('رد موجه','Excused'):''}</small></label>)}</div>
   <div className="rescheduleQuick" role="group" aria-label={t('انتخاب سریع تاریخ','Quick date selection')}>
    <button type="button" aria-pressed={destination===now} onClick={()=>{setDestination(now);setSaveError(false)}}>{t('امروز','Today')}</button>
    <button type="button" aria-pressed={destination===tomorrow} onClick={()=>{setDestination(tomorrow);setSaveError(false)}}>{t('فردا','Tomorrow')}</button>
   </div>
   <label className="rescheduleDate"><span>{t('تاریخ مقصد','Destination date')}</span><input type="date" required aria-label={t('تاریخ مقصد','Destination date')} value={destination} onChange={e=>{setDestination(e.target.value);setSaveError(false)}}/><small>{isDateKey(destination)?title(destination):''}</small></label>
   {!continuing&&selectedResolved?<p className="rescheduleHint" role="status">{t('برای کارهای انجام‌شده یا رد موجه، «ادامهٔ کار» را انتخاب کن.','For completed or excused tasks, choose Continue task.')}</p>:preview?.error&&<p className="rescheduleHint" role="status">{messages[preview.error]}</p>}
   {!!preview?.merged&&<p className="rescheduleHint" role="status">{t('برنامه‌های مشترک در مقصد یکی می‌شوند تا تکراری ثبت نشوند.','Overlapping occurrences will be combined at the destination, without duplicates.')}</p>}
   {continuing&&ready&&!!preview?.skipped&&<p className="rescheduleHint" role="status">{fa(preview.skipped)} {t('کار از قبل در مقصد ثبت شده؛ تکراری اضافه نمی‌شود.','already scheduled; no duplicates will be added.')}</p>}
   {saveError&&<p role="alert" className="rescheduleHint">{t('تغییر ذخیره نشد. دوباره تلاش کن.','Could not save the change. Try again.')}</p>}
   <div className="controls"><button type="submit" className="primary" disabled={!ready}>{continuing?t('ثبت ادامه','Add occurrence'):t('انتقال','Move')}{ready?' ('+fa(count)+')':''}</button><button type="button" onClick={onClose}>{t('لغو','Cancel')}</button></div>
  </form>
 </dialog>;
}
