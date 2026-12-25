'use client';
import {createPortal} from 'react-dom';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import './desk-undo.css';

const labels={
 deleted:['مورد حذف شد','Item deleted'],created:['مورد اضافه شد','Item added'],edited:['تغییرات ذخیره شد','Changes saved'],
 continued:['ادامهٔ برنامه‌ها ثبت شد','Task occurrences added'],moved:['برنامه‌ها منتقل شدند','Tasks rescheduled'],archive:['وضعیت آرشیو تغییر کرد','Archive status changed'],status:['وضعیت فعالیت تغییر کرد','Activity status changed'],
 board:['بوم به‌روزرسانی شد','Canvas updated'],boardDeleted:['مورد از بوم حذف شد','Canvas element deleted'],boardSaved:['تغییرات بوم ذخیره شد','Canvas changes saved'],layout:['چیدمان ذخیره شد','Layout saved'],
 day:['تنظیمات روز ذخیره شد','Day settings saved'],category:['دسته‌بندی به‌روزرسانی شد','Category updated'],
 language:['زبان رابط تغییر کرد','Interface language changed'],saved:['تغییرات ذخیره شد','Changes saved'],erased:['داده‌ها پاک شدند','Desk cleared'],restored:['پشتیبان بازیابی شد','Backup restored'],
 undone:['تغییرات برگشتند','Changes undone'],failed:['بازگشت ممکن نبود','Unable to undo']
};
export default function UndoToast({notice,onUndo,onDismiss}){
 const {t,dir}=useDeskLocale(),[host,setHost]=useState(null),root=useRef(null);
 useEffect(()=>{
  if(!notice)return;
  function place(){setHost(Array.from(document.querySelectorAll('dialog[open]')).at(-1)||document.body)}
  place();
  // A native dialog is a separate top layer. Keep the notification reachable there.
  const observer=new MutationObserver(place);observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['open']});
  return()=>observer.disconnect();
 },[notice?.id]);
 useLayoutEffect(()=>{if(!notice||!host)return;const target=Array.from(document.querySelectorAll("dialog[open]")).at(-1)||document.body;if(host!==target||!host.isConnected){setHost(target);return;}const el=root.current;if(!el?.isConnected)return;try{if(typeof el.showPopover==="function"&&!el.matches(":popover-open"))el.showPopover()}catch{const live=Array.from(document.querySelectorAll("dialog[open]")).at(-1)||document.body;if(live!==host)setHost(live);}},[notice?.id,host]);
 if(!notice||!host)return null;
 const label=labels[notice.kind]||labels.saved;
 const remaining=Math.max(0,notice.expires-Date.now()),duration=Math.max(1,remaining);
 return createPortal(<div key={notice.id} className="deskUndoToast panel" popover="manual" dir={dir} ref={root} role="status" aria-live="polite">
  <span className="undoGlyph" aria-hidden="true">{notice.kind==='failed'?'!':'✓'}</span><strong>{t(...label)}</strong>
  {notice.patch?.length>0&&<button type="button" className="undoAction" title="Ctrl+Z" aria-keyshortcuts="Control+z Meta+z" onClick={()=>onUndo(notice.id)}>{t('بازگشت','Undo')} <span aria-hidden="true">↶</span></button>}
  <button type="button" className="undoDismiss" aria-label={t('بستن اعلان','Dismiss notification')} onClick={()=>onDismiss(notice.id)}>×</button>
  <div className="undoTime" aria-hidden="true"><i style={{'--undo-duration':duration+'ms','--undo-start':Math.min(1,remaining/(notice.duration||7000))}}/></div>
 </div>,host);
}
