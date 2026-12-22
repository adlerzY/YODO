'use client';
import {useDeskLocale} from './locale';
import {useEffect,useRef,useState} from 'react';
export default function PassDialog({rows,initial=[],staged=false,onSave,onClose}){
 const {t,fa,title}=useDeskLocale();

 const ref=useRef(null);const [chosen,setChosen]=useState(initial),[reason,setReason]=useState('');
 useEffect(()=>{const e=ref.current;e.showModal();return()=>{if(e.open)e.close()}},[]);
 return <dialog ref={ref} className="passDialog" aria-labelledby="pass-title" onCancel={e=>{e.preventDefault();onClose()}}><form onSubmit={e=>{e.preventDefault();if(reason.trim()&&chosen.length)onSave(chosen,reason)}}>
  <div className="panelHead"><div><h2 id="pass-title">{t("رد موجه","Excused")}</h2><p>{t("این کارها انجام‌شده حساب نمی‌شن. دلیل توی گزارش می‌مونه.","These tasks do not count as completed. The reason is kept in the report.")}</p></div><button type="button" onClick={onClose} aria-label={t("بستن","Close")}>×</button></div>
  {rows.length?<><button type="button" onClick={()=>setChosen(chosen.length===rows.length?[]:rows.map(r=>r.key))}>{chosen.length===rows.length?t("برداشتن همه","Deselect all"):t("انتخاب همه","Select all")}</button>
  <div className="passList">{rows.map(r=><label key={r.key}><input type="checkbox" checked={chosen.includes(r.key)} onChange={()=>setChosen(v=>v.includes(r.key)?v.filter(k=>k!==r.key):[...v,r.key])}/><span>{r.item.name}</span><small>{title(r.day)}</small></label>)}</div>
  <label>{t("دلیل رد موجه","Reason for excusing")}<textarea maxLength={240} rows={3} value={reason} onChange={e=>setReason(e.target.value)} required placeholder={t("مثلاً جلسه به روز دیگری منتقل شد","For example, the meeting was rescheduled")}/></label></>:<p className="placeholder">{t("کار انجام‌نشده‌ای برای رد موجه در امروز یا روزهای گذشته نیست.","No unfinished tasks from today or earlier to excuse.")}</p>}
  <div className="controls"><button className="primary" type="submit" disabled={!reason.trim()||!chosen.length}>{staged?t("تأیید بخش","Confirm this step"):t("ثبت رد موجه","Mark as excused")}{chosen.length?' ('+fa(chosen.length)+')':''}</button><button type="button" onClick={onClose}>{t("لغو","Cancel")}</button></div>
 </form></dialog>;
}
