'use client';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {useEffect,useRef,useState} from 'react';
import {weekday} from './dates.mjs';
import {dayColors} from './day-look.mjs';
import {validQuickEnd} from './annual-entry.mjs';
import {DayIconSelect} from './DayIcon';

function Icon({kind}){
 return <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
 {kind==='repeat'?<><path d="M3 8a3 3 0 0 1 3-3h10m-3-3 3 3-3 3M17 12a3 3 0 0 1-3 3H4m3-3-3 3 3 3"/></>:kind==='color'?<><path d="M10 3c1.7 2.8 4.5 5.2 4.5 8a4.5 4.5 0 0 1-9 0C5.5 8.2 8.3 5.8 10 3Z"/><path d="M8 12.5c.3.8 1 1.2 1.8 1.3"/></>:<><path d="M4 5h12M4 10h8M4 15h5"/><path d="M15 12v5m-2.5-2.5h5"/></>}
 </svg>;
}
export default function AnnualQuickEntry({day,empty,categories,palette,onSave,onJump}){
 const {t,title,weekdays,colorName}=useDeskLocale();

 const formRef=useRef(null),input=useRef(null),trigger=useRef(null);
 const [open,setOpen]=useState(false),[name,setName]=useState(''),[kind,setKind]=useState('task'),[cat,setCat]=useState(''),[repeat,setRepeat]=useState(false),[until,setUntil]=useState(''),[colorOpen,setColorOpen]=useState(false),[color,setColor]=useState(''),[icon,setIcon]=useState('keep'),[more,setMore]=useState(false);
 const repeated=repeat&&kind==='task',endOK=!repeated||validQuickEnd(day,until);
 const colors=[...Object.entries(dayColors).map(([id,[label]])=>[id,label]),...Object.entries(palette||{}).map(([id,c])=>[id,c.name])];
 useEffect(()=>{if(open){input.current?.focus({preventScroll:true});formRef.current?.scrollIntoView({block:'nearest',inline:'nearest'});}},[open]);
 function reset(){setOpen(false);setName('');setKind('task');setCat('');setRepeat(false);setUntil('');setColor('');setIcon('keep');setColorOpen(false);setMore(false);}
 function submit(e){
  e.preventDefault();
  if(!name.trim()||!endOK)return;
  onSave({day,name,kind,cat,repeat:repeated,until,color,icon});
  reset();
 }
 if(!open)return <div className="annualQuickFooter" data-empty={empty||undefined}><button ref={trigger} type="button" className={'annualAdd '+(empty?'empty':'')} onClick={()=>setOpen(true)}>{t("＋ افزودن مورد","＋ Add item")}</button><button type="button" className="annualJump" onClick={onJump}>{t('رفتن به این روز','Go to this day')} <span aria-hidden="true">↗</span></button></div>;
 return <form ref={formRef} className="annualAddForm" aria-label={t("افزودن مورد به این روز","Add an item to this day")} onSubmit={submit}
 onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();reset();requestAnimationFrame(()=>trigger.current?.focus());}}}>
  <strong className="annualComposerTitle">{kind==='task'?t("کارهایی برای انجام","Tasks"):t("یادداشت","Note")}</strong><input ref={input} aria-label={t("عنوان مورد جدید","New item title")} placeholder={t("عنوان مورد جدید…","New item title…")} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/>
  <div className="annualQuickActions">
   <button type="button" aria-label={t("تکرار هفتگی تا تاریخ پایان","Repeat weekly until an end date")} title={t("تکرار هفتگی تا تاریخ پایان","Repeat weekly until an end date")} aria-pressed={repeated} disabled={kind==='note'} onClick={()=>setRepeat(v=>!v)}><Icon kind="repeat"/></button>
   <button type="button" aria-label={t("رنگ این روز","Color for this day")} title={t("رنگ این روز","Color for this day")} aria-expanded={colorOpen} data-active={!!color||undefined} onClick={()=>setColorOpen(v=>!v)}><Icon kind="color"/></button>
   <button type="button" aria-label={t("نوع مورد و دسته‌بندی","Item type and category")} title={t("نوع مورد و دسته‌بندی","Item type and category")} aria-expanded={more} data-active={kind==='note'||!!cat||undefined} onClick={()=>setMore(v=>!v)}><Icon kind="more"/></button>
   <button className="primary annualSave" type="submit" disabled={!name.trim()||!endOK}>{t("ثبت","Save")}</button>
   <button type="button" className="annualCancel" onClick={reset}>{t("لغو","Cancel")}</button>
  </div>
  {repeated&&<label className="annualQuickField">{t('هر ','Every ')}{weekdays[weekday(day)]}{t(' تا ',' until ')}<input type="date" aria-label={t("تاریخ پایان تکرار","Repeat end date")} min={day} value={until} onChange={e=>setUntil(e.target.value)} required/>{validQuickEnd(day,until)&&<small>{title(until)}</small>}</label>}
  {colorOpen&&<div className="annualQuickFields"><label className="annualQuickField">{t("رنگ","Color")}
   <DeskSelect aria-label={t("انتخاب رنگ این روز","Select a color for this day")} value={color} onChange={e=>setColor(e.target.value)}><option value="">{t("بدون تغییر","No change")}</option>{colors.map(([id,label])=><option key={id} value={id}>{colorName(id,label)}</option>)}</DeskSelect></label><DayIconSelect value={icon} onChange={setIcon}/></div>}
  {more&&<div className="annualQuickFields"><DeskSelect aria-label={t("نوع مورد","Item type")} value={kind} onChange={e=>{setKind(e.target.value);if(e.target.value==='note')setRepeat(false);}}><option value="task">{t("کارهایی برای انجام","Tasks")}</option><option value="note">{t("یادداشت","Note")}</option></DeskSelect>
   <DeskSelect aria-label={t("دسته‌بندی مورد","Item category")} value={cat} onChange={e=>setCat(e.target.value)}><option value="">{t("بدون دسته‌بندی","Uncategorized")}</option>{categories.map(c=><option key={c[0]} value={c[0]} data-tone={c[2]}>{c[1]}</option>)}</DeskSelect></div>}
 </form>;
}