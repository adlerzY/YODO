'use client';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {useState} from 'react';
import {dayColors} from './day-look.mjs';
import {DayIconSelect} from './DayIcon';

export default function DayTopicEditor({look,palette,count,onSave,onClose}){
 const {t,fa,colorName,dayCaption}=useDeskLocale();

 const [title,setTitle]=useState(look.label||''),[color,setColor]=useState(look.color),[mode,setMode]=useState(look.mode),[icon,setIcon]=useState(look.icon||''),[scope,setScope]=useState(count>1?'topic':'day');
 const caption=dayCaption(look);
 const options=[...Object.entries(dayColors).map(([id,[label]])=>[id,label]),...Object.entries(palette||{}).map(([id,s])=>[id,s.name])];
 if(!options.some(([id])=>id===look.color)&&look.swatch)options.push([look.color,look.swatch.name]);
 return <form className="dayTopicEditor" aria-label={t("ویرایش تنظیمات عنوان روز","Edit day label settings")} onSubmit={e=>{e.preventDefault();onSave({color,label:title,mode,icon},scope);}}
  onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}}}>
  <strong>{t('ویرایش «','Edit “')}{caption}{t('»','”')}</strong>
  <input aria-label={t("عنوان جدید","New label")} value={title} onChange={e=>setTitle(e.target.value)} placeholder={t("عنوان روز","Day label")} maxLength={40}/>
  <div className="dayTopicFields">
   <DeskSelect aria-label={t("رنگ جدید عنوان","New label color")} value={color} onChange={e=>setColor(e.target.value)}>{options.map(([id,text])=><option key={id} value={id}>{colorName(id,text)}</option>)}</DeskSelect>
   <DeskSelect aria-label={t("نمایش رنگ","Color style")} value={mode} onChange={e=>setMode(e.target.value)}><option value="border">{t("فقط حاشیه","Border only")}</option><option value="fill">{t("پس‌زمینه","Fill")}</option></DeskSelect>
   <DayIconSelect value={icon} onChange={setIcon}/>
  </div>
  {count>1&&<DeskSelect aria-label={t("محدودهٔ تغییر","Apply changes to")} value={scope} onChange={e=>setScope(e.target.value)}><option value="topic">{t('همهٔ ','All ')}{fa(count)}{t(' روز این عنوان',' days with this label')}</option><option value="day">{t("فقط همین روز","Only this day")}</option></DeskSelect>}
  <div className="controls"><button type="submit" className="primary">{t("ذخیرهٔ عنوان","Save label")}</button><button type="button" onClick={onClose}>{t("لغو","Cancel")}</button></div>
 </form>;
}