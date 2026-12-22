'use client';
import {useDeskLocale} from './locale';
import {useEffect,useRef,useState} from 'react';
import ChecklistGlyph from './ChecklistGlyph';

export default function DisplaySettings({calendar,annual,onCalendar,onAnnual,checklist,onChecklist}){
 const {t}=useDeskLocale();

 const [open,setOpen]=useState(false),anchor=useRef(null),trigger=useRef(null);
 useEffect(()=>{
  if(!open)return;
  const close=e=>{if(!anchor.current?.contains(e.target))setOpen(false)};
  const key=e=>{
   if(e.key!=='Escape')return;
   e.stopPropagation();
   setOpen(false);
   trigger.current?.focus();
  };
  document.addEventListener('pointerdown',close);
  document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',key,true)};
 },[open]);
 return <div className="displaySettings" ref={anchor}>
  <button type="button" ref={trigger} className="displaySettingsTrigger" aria-label={t("تنظیمات نمایش","Display settings")} aria-expanded={open} aria-controls={open?'desk-label-settings':undefined} onClick={()=>setOpen(!open)}>
   <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"><path d="M4 6h6m4 0h6M4 12h10m4 0h2M4 18h3m4 0h9"/><circle cx="12" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="9" cy="18" r="2"/></svg><span>{t("نمایش","Display")}</span>
  </button>
  {open&&<div className="displaySettingsPanel panel" id="desk-label-settings" role="group" aria-label={t("تنظیمات نمایش روزها","Day display settings")}>
   <strong>{t("برچسب‌های روز","Day labels")}</strong>
   <label><span>{t("برچسب‌های تقویم","Calendar labels")}</span><input type="checkbox" role="switch" checked={calendar} onChange={e=>onCalendar(e.target.checked)}/></label>
   <label><span>{t("برچسب‌های فعالیت سالانه","Annual activity labels")}</span><input type="checkbox" role="switch" checked={annual} onChange={e=>onAnnual(e.target.checked)}/></label>
   <label className="displaySettingsChecklist"><span>{t("وضعیت چک‌لیست","Checklist status")}</span><input type="checkbox" role="switch" checked={checklist} onChange={e=>onChecklist(e.target.checked)}/></label>
   {checklist&&<details className="checklistExample">
    <summary>{t("نمونهٔ تست وضعیت‌ها","Status examples")}</summary>
    <div>{[['done',t("انجام‌شده","Completed")],['missed',t("انجام‌نشده","Missed")],['pass',t("رد موجه","Excused")]].map(([state,label])=><span key={state}><i className="checklistExampleTile" data-checklist={state}><ChecklistGlyph state={state}/></i>{label}</span>)}</div>
   </details>}
  </div>}
 </div>;
}
