'use client';
import TabFrame from './TabFrame';
import {useMemo,useState} from 'react';
import {useDeskLocale} from './locale';
import {deletedRecoveryItems,recoveryLimit} from './desk-recovery.mjs';
import './desk-recovery.css';

const label={
 deleted:['حذف موارد','Deleted entries'],created:['ثبت موارد','Added entries'],edited:['ویرایش موارد','Edited entries'],
 archive:['تغییر وضعیت بایگانی','Changed archive status'],status:['تغییر وضعیت انجام','Changed completion status'],
 board:['ویرایش بوم','Edited canvas'],boardDeleted:['حذف از بوم','Deleted canvas element'],layout:['ویرایش چیدمان','Edited layout'],language:['تغییر زبان','Changed language'],
 day:['ویرایش تنظیمات روز','Edited day settings'],category:['ویرایش دسته‌بندی','Edited categories'],
 settings:['ویرایش تنظیمات','Edited settings'],saved:['ذخیرهٔ تغییرات','Saved changes'],restored:['بازیابی تغییرات','Restored changes'],undone:['بازگشت تغییرات','Undid changes']
};
const pageSize=10;
function stamp(value,lang){
 return new Intl.DateTimeFormat(lang==='en'?'en-US':'fa-IR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(value));
}
function summary(record){
 const names=record.changes.filter(c=>c.field==='items').map(c=>c.after?.v?.name||c.before?.v?.name).filter(Boolean);
 return [...new Set(names)].slice(0,3).join(' · ');
}
export default function RecoveryPanel({log=[],data,onRestore,section}){
 const {t,fa,lang,title}=useDeskLocale(),[selected,setTab]=useState('trash'),[limit,setLimit]=useState(pageSize),[pending,setPending]=useState(null),[notice,setNotice]=useState(null);
 const tab=section||selected;
 const trash=useMemo(()=>deletedRecoveryItems(log),[log]);
 const existing=useMemo(()=>new Set((data?.items||[]).map(i=>i.id)),[data?.items]);
 const rows=tab==='trash'?trash.filter(r=>!existing.has(r.entry.id)):log;
 function switchTab(next){setTab(next);setLimit(pageSize);setPending(null);setNotice(null);}
 function restore(recordId,itemId){
  const result=onRestore?.(recordId,itemId);
  setPending(null);
  if(result===true||result?.ok){setNotice(t('بازیابی شد.','Restored.'));return;}
  if(result?.reason==='conflict')setNotice(t('این مورد بعداً تغییر کرده است. برای حفظ تغییرات جدید، بازیابی انجام نشد.','Newer changes would be overwritten, so nothing was restored.'));
  else if(result?.reason==='missing')setNotice(t('این نسخه دیگر در دسترس نیست.','This version is no longer available.'));
  else setNotice(t('بازیابی ذخیره نشد. فضای ذخیره‌سازی مرورگر را بررسی کنید.','Restore was not saved. Check your browser storage.'));
 }
 return <section className="deskRecovery" data-embedded={!!section||undefined} aria-label={t('تاریخچه و سطل بازیافت','History and trash')}>
  {!section&&<><div className="deskRecoveryHeading"><h3>{t('تاریخچه و سطل بازیافت','History and trash')}</h3><span>{t('روی این دستگاه','On this device')}</span></div>
  <TabFrame className="deskRecoveryTabs" active={tab} role="group" aria-label={t('نوع بازیابی','Recovery type')}>
   <button type="button" aria-pressed={tab==='trash'} onClick={()=>switchTab('trash')}>{t('سطل بازیافت','Trash')} <small>{fa(trash.filter(r=>!existing.has(r.entry.id)).length)}</small></button>
   <button type="button" aria-pressed={tab==='history'} onClick={()=>switchTab('history')}>{t('تاریخچه','History')} <small>{fa(log.length)}</small></button>
  </TabFrame></>}
  <p className="deskRecoveryMeta">{tab==='trash'?t('موارد حذف‌شده قابل بازیابی‌اند، تا جایی که تاریخچهٔ محلی جا داشته باشد.','Deleted entries can be restored while they remain in local history.'):t(`حداکثر ${fa(recoveryLimit)} تغییر اخیر، تا سقف فضای تاریخچه. بازگردانی فقط بدون تداخل با تغییرات جدید انجام می‌شود.`,`Up to ${recoveryLimit} recent changes within the storage limit. Restores never overwrite newer changes.`)}</p>
  {notice&&<p className="deskRecoveryNotice" role="status">{notice}</p>}
  {rows.length===0?<p className="deskRecoveryEmpty">{tab==='trash'?t('سطل بازیافت خالی است.','Trash is empty.'):t('هنوز تغییری ثبت نشده است.','No changes recorded yet.')}</p>:
   <ul className="deskRecoveryList">{rows.slice(0,limit).map(row=>{
    const record=row.record||row,entry=row.entry,recordId=record.id,itemId=entry?.id,key=recordId+(itemId?'@'+itemId:''),isPending=pending===key;
    const caption=entry?title(entry.day):summary(record),disabled=!entry&&record.restored?.length>0;
    return <li key={key} className="deskRecoveryRow">
     <div className="deskRecoveryRowText"><strong>{entry?.name||t(...(label[record.kind]||label.saved))}</strong><small>{stamp(record.at,lang)}{caption?' · '+caption:''}</small></div>
     {isPending?<div className="deskRecoveryActions"><button type="button" onClick={()=>setPending(null)}>{t('لغو','Cancel')}</button><button type="button" className="primary" onClick={()=>restore(recordId,itemId)}>{t('تأیید','Confirm')}</button></div>:<button type="button" className="deskRecoveryRestore" onClick={()=>{setNotice(null);setPending(key);}} disabled={disabled}>{disabled?t('بازیابی‌شده','Restored'):t('بازیابی','Restore')}</button>}
    </li>;
   })}</ul>}
  {rows.length>limit&&<button type="button" className="deskRecoveryMore" onClick={()=>setLimit(n=>n+pageSize)}>{t('نمایش بیشتر','Show more')}</button>}
 </section>;
}

