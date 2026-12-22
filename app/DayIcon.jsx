'use client';
import {createContext,useContext,useEffect,useMemo,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {customDayIconLimit,dayIcons,isCustomDayIconId,validDayIconAsset} from './day-icons.mjs';
import {readLocalDayIcon} from './day-icon-import.mjs';
import './day-icon-import.css';

const noIcons=Object.freeze({});
const DayIconContext=createContext({icons:noIcons,onImport:null});
export function DayIconsProvider({icons,onImport,children}){
 const safe=useMemo(()=>Object.fromEntries(Object.entries(icons||noIcons).slice(0,customDayIconLimit).filter(([id,icon])=>isCustomDayIconId(id)&&validDayIconAsset(icon))),[icons]);
 return <DayIconContext.Provider value={{icons:safe,onImport}}>{children}</DayIconContext.Provider>;
}
export function DayIcon({id}){
 const {icons}=useContext(DayIconContext),option=typeof id==='string'&&Object.hasOwn(dayIcons,id)?dayIcons[id]:null;
 const source=option?'/day-icons/'+option[1]:Object.hasOwn(icons,id)?icons[id].src:null;
 return source?<img className="dayIcon" data-icon-id={id} src={source} alt="" decoding="async" draggable={false}/>:null;
}
export function DayLabel({icon,children}){
 return <span className="dayLabelContent"><DayIcon id={icon}/><span className="dayLabelText">{children}</span></span>;
}
export function DayIconSelect({value='keep',onChange,disabled=false}){
 const {t}=useDeskLocale(),{icons,onImport}=useContext(DayIconContext);
 const file=useRef(null),active=useRef(false),busy=useRef(false),[status,setStatus]=useState('');
 useEffect(()=>{active.current=true;return()=>{active.current=false;};},[]);
 function choose(){
  if(busy.current)return;
  if(Object.keys(icons).length>=customDayIconLimit){setStatus(t('فهرست آیکون‌ها پر است.','The icon library is full.'));return;}
  setStatus('');file.current?.click();
 }
 async function importFile(event){
  const input=event.currentTarget,picture=input.files?.[0];input.value='';
  if(!picture||busy.current||!onImport)return;
  busy.current=true;setStatus(t('در حال وارد کردن…','Importing…'));
  try{
   const record=await readLocalDayIcon(picture,t('آیکون شخصی','Custom icon'));
   if(!active.current)return;
   const existing=Object.entries(icons).find(([,value])=>value.src===record.src);
   const id=existing?.[0]||'custom-'+crypto.randomUUID();
   if(!existing&&!onImport(id,record)){setStatus(t('آیکون ذخیره نشد.','The icon could not be saved.'));return;}
   onChange(id);setStatus('');
  }catch(error){
   if(active.current)setStatus(error?.message==='size'?t('حجم تصویر باید حداکثر ۱٫۵ مگابایت باشد.','Use an image up to 1.5 MB.'):t('تصویر معتبر PNG، JPG یا WebP تا ۲۰۴۸ پیکسل انتخاب کنید.','Choose a valid PNG, JPEG or WebP up to 2048 px.'));
  }finally{busy.current=false;}
 }
 return <span className="dayIconChoice" data-import-message={!!status||undefined}>
  <DayIcon id={value}/>
  <DeskSelect value={value} aria-label={t("آیکون عنوان روز","Day label icon")} disabled={disabled}
   actionLabel={onImport?t('＋ وارد کردن تصویر','＋ Import image'):undefined} onAction={choose} onChange={event=>onChange(event.target.value)}>
   <option value="keep">{t("آیکون روز","Day icon")}</option>
   <option value="">{t("بدون آیکون","No icon")}</option>
   {Object.entries(dayIcons).map(([id,[label]])=><option key={id} value={id}>{t(label,{'mark-v1':'Sprout',gift:'Gift','mark-star':'Star'}[id]||label)}</option>)}
   {Object.entries(icons).map(([id,{name}])=><option key={id} value={id}>{name}</option>)}
  </DeskSelect>
  {onImport&&<input hidden tabIndex={-1} aria-label={t('فایل آیکون','Icon image file')} ref={file} type="file" accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp" disabled={disabled} onChange={importFile}/>}
  {status&&<span className="dayIconImportStatus" role="status">{status}</span>}
 </span>;
}

const uiPaths={
 desk:'M3 4h14v11H3z M6 18h8 M10 15v3',
 bank:'M4 3h10a2 2 0 0 1 2 2v12H6a2 2 0 0 1-2-2z M4 14h12 M7 6h6',
 board:'M3 4h6v5H3z M12 11h5v5h-5z M9 7h3v5',
 archive:'M3 4h14v4H3z M5 8v9h10V8 M8 11h4',
 calendar:'M4 5h12v12H4z M4 8h12 M7 3v4 M13 3v4 M7 11h2 M11 11h2 M7 14h2',
 day:'M10 4v2 M10 14v2 M4 10h2 M14 10h2 M5.8 5.8l1.4 1.4 M12.8 12.8l1.4 1.4 M5.8 14.2l1.4-1.4 M12.8 7.2l1.4-1.4 M10 7a3 3 0 1 1 0 6 3 3 0 0 1 0-6',
 catalog:'M8 5h8 M8 10h8 M8 15h8 M4 5h.1 M4 10h.1 M4 15h.1',
 annual:'M4 15v-4 M8 15V8 M12 15v-3 M16 15V5'
};
export function SectionIcon({id}){
 return uiPaths[id]?<svg className="sectionIcon" aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={uiPaths[id]}/></svg>:null;
}