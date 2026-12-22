'use client';
import {useEffect,useRef,useState} from 'react';
import {dayColors,normalizeSwatch} from './day-look.mjs';
import {erasePhrase,restorePhrase,defaultThemeColor,backupMaxBytes,serializeDeskBackup,parseDeskBackup} from './desk-settings.mjs';
import {deskBoards} from './desk-boards.mjs';
import {deskVaults,deskFolders} from './desk-explorer.mjs';
import {useDeskLocale} from './locale';
import {normalizeDeskLayout,changePanelVisibility,moveDeskPanel,changeHeaderLayout,setHeaderPosition,changeDeskView} from './desk-layout.mjs';
import LanguageTabs from './LanguageTabs';
import DeskSelect from './DeskSelect';

import './desk-settings.css';

const themePresets=[['سبز','Green',defaultThemeColor],['آبی','Blue','#419bff'],['بنفش','Purple','#a679ff'],['کهربایی','Amber','#f7b84a'],['صورتی','Pink','#f47fa9'],['فیروزه‌ای','Teal','#16c4b8']];
function ThemeColorSetting({value,onChange}){
 const {t}=useDeskLocale();
 const color=typeof value==='string'&&/^#[a-f0-9]{6}$/i.test(value)?value.toLowerCase():defaultThemeColor;
 return <fieldset className="settingsThemeColor">
  <legend>{t('رنگ تأکیدی میز کار','Accent color')}</legend>
  <p>{t('رنگ اصلی دکمه‌ها، انتخاب‌ها و نشانگرها را تغییر بده. رنگ دسته‌بندی‌ها و روزها دست نمی‌خورد.','Change the accent for buttons, selections, and indicators. Category and day colors stay unchanged.')}</p>
  <div className="settingsThemePresets" aria-label={t('رنگ‌های آماده','Preset colors')} role="group">
   {themePresets.map(([label,english,hex])=><button type="button" className="settingsThemeSwatch" aria-pressed={color===hex} key={hex} onClick={()=>onChange(hex)}><i aria-hidden="true" style={{background:hex}}/><span>{t(label,english)}</span></button>)}
  </div>
  <div className="settingsThemeControls">
   <label className="settingsThemePicker"><span>{t('رنگ دلخواه','Custom color')}</span><input type="color" aria-label={t('انتخاب رنگ تأکیدی دلخواه','Choose a custom accent color')} value={color} onChange={e=>onChange(e.target.value)}/><output dir="ltr">{color.toUpperCase()}</output></label>
   <button type="button" onClick={()=>onChange(defaultThemeColor)} disabled={color===defaultThemeColor}>{t('بازگشت به سبز پیش‌فرض','Reset to default green')}</button>
  </div>
 </fieldset>;
}

function LanguageSetting({lang,onChange,t}){
 return <div className="settingsLanguage">
  <strong>{t('زبان رابط کاربری','Interface language')}</strong>
  <LanguageTabs lang={lang} onChange={onChange}/>
  <p>{t('فارسی با تقویم شمسی و انگلیسی با تقویم میلادی نمایش داده می‌شود.','English uses the Gregorian calendar. Persian uses the Jalali calendar.')}</p>
 </div>;
}
const sectionGroups=[
 ['میز کار','Workspace',[
  ['general','عمومی','General','globe','زبان رابط و تقویم','Interface language and calendar'],
  ['appearance','ظاهر','Appearance','palette','رنگ اصلی دکمه‌ها و انتخاب‌ها','Accent color for buttons and selections'],
  ['workspace','چیدمان','Layout','layout','پنل‌ها، جای هدر و نمای صفحه‌ها','Dashboard panels, header, and page views'],
  ['calendar','نمایش تقویم','Calendar display','calendar','برچسب‌ها، چک‌لیست و تعامل با روزها','Calendar labels, checklist, and hover actions'],
 ]],
 ['محتوا','Content',[
  ['category','دسته‌بندی‌ها','Categories','tag','نام و رنگ دسته‌های کار و یادداشت','Names and colors for activity categories'],
  ['colors','رنگ روز','Day colors','day','رنگ‌های آماده و شخصی برای روزها','Preset and custom colors for dates'],
 ]],
 ['داده و دستگاه','Data & device',[
  ['notifications','یادآورها','Notifications','bell','اعلان‌های این دستگاه','Device reminders'],
  ['sync','همگام‌سازی','Sync','cloud','حساب و پشتیبان ابری','Account and cloud backups'],
  ['data','داده‌ها و پشتیبان','Data & backup','data','دریافت پشتیبان، بازیابی و پاک‌سازی','Export, restore, and erase desk data'],
 ]],
];
const sectionIcons={
 globe:'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Zm-10-10h20M12 2c5 5 5 15 0 20-5-5-5-15 0-20Z',
 palette:'M12 3a9 9 0 1 0 0 18h1a2 2 0 0 0 1-3.7 1.7 1.7 0 0 1 1-3.3h2a4 4 0 0 0 4-4c0-4-4-7-9-7ZM7 11h.01M10 7h.01M15 7h.01',
 layout:'M3 5h18v14H3zM3 9h18m-7 0v10',
 calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16m-11 5h2m4 0h2',
 tag:'M4 4h7l9 9-7 7-9-9V4Zm3.5 3.5h.01',
 day:'M12 3v2m0 14v2M3 12h2m14 0h2M6 6l1.5 1.5m9 9L18 18M6 18l1.5-1.5m9-9L18 6m-2 6a4 4 0 1 0-8 0 4 4 0 0 0 8 0Z',
 bell:'M6 9a6 6 0 0 1 12 0c0 5 2 6 2 7H4c0-1 2-2 2-7Zm4 11h4',
 cloud:'M7 17a4 4 0 1 1 .8-7.9A5 5 0 0 1 17.5 8a4.5 4.5 0 1 1 0 9H7Zm3-3 2-2 2 2',
 data:'M4 7c0-2 3.5-3 8-3s8 1 8 3-3.5 3-8 3-8-1-8-3Zm0 0v10c0 2 3.5 3 8 3s8-1 8-3V7M4 12c0 2 3.5 3 8 3s8-1 8-3',
};
function SectionIcon({id}){return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={sectionIcons[id]}/></svg>;}
function SettingsToggle({label,checked,disabled=false,onChange}){
 return <label className="settingsSwitch" data-disabled={disabled||undefined}><span>{label}</span><span className="settingsToggle"><input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={onChange}/><span className="settingsToggleTrack" aria-hidden="true"/></span></label>;
}
function SettingsGroup({title,children}){return <section className="settingsGroup"><h3>{title}</h3>{children}</section>;}
function SettingsChoice({label,value,choices,onChange}){
 return <div className="settingsChoiceRow"><span>{label}</span><div className="settingsChoiceButtons" role="group" aria-label={label}>{choices.map(([key,name])=><button type="button" key={key} aria-pressed={key===value} onClick={()=>{if(key!==value)onChange(key)}}>{name}</button>)}</div></div>;
}
function CalendarSettings({data,onPatch,switches,t}){
 return <>
  <SettingsGroup title={t('برچسب‌ها و وضعیت','Labels and status')}>{switches.slice(0,3).map(([key,label,en])=><SettingsToggle key={key} label={t(label,en)} checked={data[key]!==true} onChange={e=>onPatch({[key]:!e.target.checked})}/>)}</SettingsGroup>
  <SettingsGroup title={t('کلیدها و اشاره‌گر','Pointer interactions')}>{switches.slice(3).map(([key,label,en])=><SettingsToggle key={key} label={t(label,en)} checked={data[key]!==true} onChange={e=>onPatch({[key]:!e.target.checked})}/>)}
  <p className="settingsHint">{t('دوبار کلیک برای باز کردن جزئیات روز همیشه فعال است.','Double-click to open day details at any time.')}</p></SettingsGroup>
 </>;
}
function WorkspaceSettings({data,onPatch,t,explorerOpen,explorerSide,onExplorerToggle,onExplorerFlip}){
 const layout=normalizeDeskLayout(data.layout),apply=next=>{if(next)onPatch({layout:next})};
 const panels=[['calendar','تقویم','Calendar'],['focus','تمرکز امروز','Focus'],['annual','فعالیت سالانه','Annual activity']];
 const visibleCount=panels.filter(([key])=>layout.visible[key]).length;
 const side=[['left',t('چپ','Left')],['right',t('راست','Right')]],vertical=[['up',t('بالا','Above')],['down',t('پایین','Below')]];
 const list=[['grid',t('کارت‌ها','Cards')],['list',t('فهرست','List')]];
 return <>
  <SettingsGroup title={t('پنل‌های میز کار','Dashboard panels')}>
   {panels.map(([key,fa,en])=><SettingsToggle key={key} label={t(fa,en)} checked={layout.visible[key]} disabled={visibleCount===1&&layout.visible[key]} onChange={()=>apply(changePanelVisibility(layout,key))}/>)}
   <p className="settingsHint">{t('حداقل یک پنل باید روشن بماند.','Keep at least one panel visible.')}</p>
   <SettingsChoice label={t('جای تقویم کنار تمرکز','Calendar placement beside Focus')} value={layout.side==='calendar-left'?'left':'right'} choices={side} onChange={value=>apply(moveDeskPanel(layout,'calendar',value))}/>
   <SettingsChoice label={t('جای فعالیت سالانه','Annual activity placement')} value={layout.annual==='above'?'up':'down'} choices={vertical} onChange={value=>apply(moveDeskPanel(layout,'annual',value))}/>
  </SettingsGroup>
  <SettingsGroup title={t('نوار بالای میز کار','Desk header')}>
   <SettingsChoice label={t('جای هدر','Header position')} value={layout.header.position} choices={[['top',t('بالا','Top')],['bottom',t('پایین','Bottom')],...side]} onChange={value=>apply(setHeaderPosition(layout,value))}/>
   {[
    ['menuCompact','منوی فشرده','Compact navigation'],['dateVisible','نمایش تاریخ','Show date'],['searchCompact','جستجوی فشرده','Compact search'],['collapsed','هدر جمع‌شده','Collapse header']
   ].map(([key,fa,en])=><SettingsToggle key={key} label={t(fa,en)} checked={layout.header[key]} onChange={()=>apply(changeHeaderLayout(layout,key))}/>)}
  </SettingsGroup>
  {(onExplorerToggle||onExplorerFlip)&&<SettingsGroup title={t('کاوشگر','Explorer')}>
   {onExplorerToggle&&<SettingsToggle label={t('نمایش کاوشگر','Show explorer')} checked={!!explorerOpen} onChange={()=>onExplorerToggle()}/>}
   {onExplorerFlip&&<SettingsChoice label={t('جای کاوشگر','Explorer position')} value={explorerSide==='right'?'right':'left'} choices={side} onChange={()=>onExplorerFlip()}/>}
  </SettingsGroup>}
  <SettingsGroup title={t('نمای صفحه‌ها','Page views')}>
   {[['bank','بانک دانش','Knowledge Bank'],['board','بوم‌ها','Canvases'],['archive','آرشیو','Archive'],['canvasTools','ابزارهای بوم','Canvas tools']].map(([key,fa,en])=><SettingsChoice key={key} label={t(fa,en)} value={layout.views[key]} choices={key==='canvasTools'?side:list} onChange={()=>apply(changeDeskView(layout,key))}/>)}
  </SettingsGroup>
 </>;
}

function EditPaletteRow({name,hex,onSave,label}){
 const {t}=useDeskLocale();
 const [title,setTitle]=useState(name),[color,setColor]=useState(hex);
 const valid=normalizeSwatch({name:title,hex:color});
 return <form className="settingsPaletteRow" onSubmit={e=>{e.preventDefault();if(valid)onSave(title,color)}}>
  <input aria-label={t('نام '+label,label+' name')} value={title} onChange={e=>setTitle(e.target.value)} maxLength={32} placeholder={t('عنوان','Name')} required/>
  <input aria-label={t('رنگ '+label,label+' color')} type="color" value={color} onChange={e=>setColor(e.target.value)}/>
  <button type="submit" disabled={!valid||(title===name&&color.toLowerCase()===hex.toLowerCase())}>{t('ذخیره','Save')}</button>
 </form>
}
function AddPaletteRow({onAdd,type}){
 const {t}=useDeskLocale();
 const [name,setName]=useState(''),[hex,setHex]=useState('#00dc64');
 const label=type==='category'?t('نام دستهٔ جدید','New category name'):t('نام رنگ جدید','New color name');
 return <form className="settingsPaletteRow" onSubmit={e=>{e.preventDefault();if(normalizeSwatch({name,hex})&&onAdd(name,hex)!==false)setName('')}}>
  <input aria-label={label} value={name} onChange={e=>setName(e.target.value)} maxLength={24} placeholder={label}/>
  <input type="color" aria-label={type==='category'?t('رنگ دستهٔ جدید','New category color'):t('رنگ سفارشی جدید','New custom color')} value={hex} onChange={e=>setHex(e.target.value)}/>
  <button type="submit" className="primary" disabled={!name.trim()}>{t('＋ افزودن','＋ Add')}</button>
 </form>
}
function DataCounts({data}){
 const {fa,t}=useDeskLocale(),boards=deskBoards(data).length,days=Object.keys(data.dayLooks||{}).length,vaults=deskVaults(data).length,folders=deskFolders(data).length;
 return <div className="settingsStats"><span>{fa(data.items.length)} {t('کار و یادداشت','tasks and notes')}</span><span>{fa(boards)} {t('بوم',boards===1?'board':'boards')}</span><span>{fa(days)} {t('روز رنگی',days===1?'colored day':'colored days')}</span><span>{fa(vaults)} {t('والت',vaults===1?'vault':'vaults')}</span><span>{fa(folders)} {t('پوشه',folders===1?'folder':'folders')}</span></div>;
}
export default function DeskSettings({data,categories,onPatch,onCategory,onSwatch,onErase,onRestore,onClose,onDocs,dataExtras,displayExtras,explorerOpen,explorerSide,onExplorerToggle,onExplorerFlip,initialTab="view"}){
 const {lang,t,colorName}=useDeskLocale();
 const restoreWord=t(restorePhrase,'RESTORE BACKUP'),eraseWord=t(erasePhrase,'ERASE EVERYTHING');
 const visibleGroups=sectionGroups.map(([fa,en,entries])=>[fa,en,entries.filter(([id])=>id==='notifications'?!!displayExtras:id==='sync'?!!dataExtras:true)]);
 const sections=visibleGroups.flatMap(([, ,entries])=>entries);
 const ref=useRef(null),contentRef=useRef(null),menu=useRef(null),fileInput=useRef(null),reading=useRef(0),[tab,setTab]=useState(()=>sections.some(([key])=>key===initialTab)?initialTab:'general'),[danger,setDanger]=useState(false),[phrase,setPhrase]=useState(''),[error,setError]=useState('');
 const [preview,setPreview]=useState(null),[restoreText,setRestoreText]=useState(''),[loading,setLoading]=useState(false),[notice,setNotice]=useState('');
 useEffect(()=>{ref.current?.showModal()},[]);
 function resetRestore(){reading.current++;setLoading(false);setPreview(null);setRestoreText('');}
 function chooseTab(id){setTab(id);setDanger(false);setPhrase('');setError('');setNotice('');resetRestore();if(contentRef.current)contentRef.current.scrollTop=0;}
 function moveTab(e){
  const at=sections.findIndex(([id])=>id===tab);
  const next=e.key==='Home'?0:e.key==='End'?sections.length-1:e.key==='ArrowDown'?(at+1)%sections.length:e.key==='ArrowUp'?(at-1+sections.length)%sections.length:-1;
  if(next<0)return;
  e.preventDefault();const [key]=sections[next];chooseTab(key);menu.current?.querySelector('#desk-settings-tab-'+key)?.focus();
 }
 function dismiss(){if(danger){setDanger(false);setPhrase('');setError('')}else if(preview||loading){resetRestore();setError('')}else onClose()}
 function backup(){
  const url=URL.createObjectURL(new Blob([serializeDeskBackup(data)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='personal-desk-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 function backupError(code){
  if(code==='size')return t('حجم فایل پشتیبان نباید بیشتر از ۱۲ مگابایت باشد.','The backup file must be 12 MB or smaller.');
  if(code==='json')return t('این فایل JSON معتبر یا امن نیست.','This file is not valid or safe JSON.');
  if(code==='version')return t('نسخهٔ این فایل پشتیبان پشتیبانی نمی‌شود.','This backup version is not supported.');
  if(code==='schema')return t('ساختار داده‌های فایل پشتیبان معتبر نیست.','This backup contains invalid data.');
  return t('خواندن فایل ممکن نبود.','The file could not be read.');
 }
 async function readBackup(event){
  const file=event.target.files?.[0];event.target.value='';
  if(!file)return;
  resetRestore();const turn=reading.current;setError('');setNotice('');setDanger(false);setPhrase('');
  if(file.size>backupMaxBytes){setError(backupError('size'));return;}
  setLoading(true);
  try{
   const result=parseDeskBackup(await file.text());
   if(turn===reading.current)setPreview({...result,filename:file.name});
  }catch(err){
   if(turn===reading.current)setError(backupError(err?.code));
  }finally{if(turn===reading.current)setLoading(false);}
 }
 function restore(event){
  event.preventDefault();
  if(!preview||restoreText.trim()!==restoreWord||!onRestore)return;
  const failed=t('بازیابی ذخیره نشد؛ داده‌های موجود دست نخورده‌اند.','Restore could not be saved. Existing data was not changed.');
  try{
   if(onRestore(preview.data)!==true){setError(failed);return;}
   resetRestore();setError('');setNotice('restored');
  }catch{setError(failed);}
 }
 const switches=[['hideMonthTitles','برچسب‌های تقویم','Calendar labels'],['hideYearTitles','برچسب‌های فعالیت سالانه','Yearly activity labels'],['hideAnnualChecklist','وضعیت چک‌لیست','Checklist status'],['hideAnnualHover','پیش‌نمایش روز با هاور','Preview days on hover'],['disableAnnualHoverPage','تغییر بازه با هاور روی فلش','Change range on arrow hover']];
 return <dialog ref={ref} className="entryDialog deskSettingsDialog" dir={lang==='en'?'ltr':'rtl'} aria-label={t('تنظیمات میز کار','Desk settings')} onCancel={e=>{e.preventDefault();dismiss()}}>
  <header className="panelHead entryHeader"><div><h2>{t('تنظیمات میز کار','Desk settings')}</h2><small>{t('شخصی‌سازی و مدیریت داده‌ها','Personalize your desk and manage data')}</small></div><div className="settingsHeaderActions"><button type="button" className="settingsDocsLink" onClick={()=>onDocs(tab)}><span>{t('مستندات','Documentation')}</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 17 17 7M7 7h10v10"/></svg></button><button autoFocus type="button" aria-label={t('بستن تنظیمات','Close settings')} onClick={dismiss}>×</button></div></header>
  <div className="settingsBody">
   <nav ref={menu} className="settingsSidebar" role="tablist" aria-orientation="vertical" aria-label={t('بخش‌های تنظیمات','Settings sections')} onKeyDown={moveTab}>
    {visibleGroups.filter(([, ,entries])=>entries.length>0).map(([fa,en,entries])=><div className="settingsNavGroup" role="group" aria-label={t(fa,en)} key={en}>
     <span className="settingsNavLabel" aria-hidden="true">{t(fa,en)}</span>
     {entries.map(([key,name,english,icon])=><button type="button" role="tab" id={'desk-settings-tab-'+key} aria-controls="desk-settings-panel" aria-selected={tab===key} tabIndex={tab===key?0:-1} key={key} onClick={()=>chooseTab(key)}><SectionIcon id={icon}/><span>{t(name,english)}</span></button>)}
    </div>)}
   </nav>
   <div className="settingsMobileNav"><span>{t('بخش تنظیمات','Settings section')}</span><DeskSelect aria-label={t('بخش تنظیمات','Settings section')} value={tab} onChange={e=>chooseTab(e.target.value)}>{sections.map(([key,name,english])=><option key={key} value={key}>{t(name,english)}</option>)}</DeskSelect></div>
   <div ref={contentRef} className="settingsContent" id="desk-settings-panel" role="tabpanel" aria-labelledby={'desk-settings-heading-'+tab}>
    {sections.filter(([id])=>id===tab).map(([key,name,english,icon,desc,enDesc])=><div key={key} className="settingsSectionIntro"><span className="settingsSectionIcon"><SectionIcon id={icon}/></span><div><h2 id={'desk-settings-heading-'+key}>{t(name,english)}</h2><p>{t(desc,enDesc)}</p></div></div>)}
    {tab==='general'&&<SettingsGroup title={t('زبان و تاریخ','Language and date')}><LanguageSetting lang={lang} t={t} onChange={language=>onPatch({language})}/></SettingsGroup>}
    {tab==='appearance'&&<ThemeColorSetting value={data.themeColor} onChange={hex=>onPatch({themeColor:hex})}/>}
    {tab==='workspace'&&<WorkspaceSettings data={data} onPatch={onPatch} t={t} explorerOpen={explorerOpen} explorerSide={explorerSide} onExplorerToggle={onExplorerToggle} onExplorerFlip={onExplorerFlip}/>}
    {tab==='calendar'&&<CalendarSettings data={data} onPatch={onPatch} switches={switches} t={t}/>}
    {tab==='notifications'&&displayExtras}
    {tab==='sync'&&dataExtras}
   {tab==='category'&&<><h3>{t('دسته‌بندی فعالیت‌ها','Activity categories')}</h3><AddPaletteRow type="category" onAdd={(name,hex)=>{const ok=onCategory(crypto.randomUUID(),name,hex);setError(ok===false?t('این نام از قبل وجود دارد.','This name already exists.'):'');return ok;}}/>{categories.map(([id,name,hex])=><EditPaletteRow key={id+name+hex} name={name} hex={hex} label={t('دسته '+name,'Category '+name)} onSave={(n,h)=>{setError(onCategory(id,n,h)===false?t('نام تکراری یا نامعتبر است.','This name is invalid or already exists.'):'')}}/>)}</>}
   {tab==='colors'&&<><h3>{t('رنگ‌های روز','Day colors')}</h3><div className="settingsBuiltinColors">{Object.entries(dayColors).map(([id,[name,hex]])=><span key={id}><i style={{background:hex}}/>{colorName(id)||name}</span>)}</div><h3>{t('رنگ‌های شخصی','Custom colors')}</h3><AddPaletteRow type="color" onAdd={(name,hex)=>onSwatch('custom-'+crypto.randomUUID(),name,hex)}/>{Object.entries(data.dayPalette||{}).map(([id,s])=><EditPaletteRow key={id+s.name+s.hex} name={s.name} hex={s.hex} label={t('رنگ '+s.name,'Color '+s.name)} onSave={(n,h)=>onSwatch(id,n,h)}/>)}</>}
   {tab==='data'&&<><h3>{t('داده‌های میز کار','Desk data')}</h3><DataCounts data={data}/><div className="settingsActionRow"><div><strong>{t('پشتیبان JSON','JSON backup')}</strong><small>{t('یک نسخه از تمام داده‌ها و تنظیمات برای نگهداری.','Keep a copy of all your desk data and settings.')}</small></div><div className="settingsBackupActions"><button type="button" onClick={backup}>{t('دریافت پشتیبان','Download backup')}</button><button type="button" onClick={()=>fileInput.current?.click()} disabled={loading||!onRestore}>{t('وارد کردن پشتیبان','Import backup')}</button><input ref={fileInput} hidden type="file" accept=".json,application/json" onChange={readBackup} aria-label={t('فایل پشتیبان JSON','JSON backup file')}/></div></div>
    {loading&&<p className="settingsHint" role="status">{t('در حال بررسی فایل…','Checking the file…')}</p>}
    {preview&&<form className="settingsRestorePreview" aria-label={t('پیش‌نمایش بازیابی','Restore preview')} onSubmit={restore}>
      <h3>{t('پیش‌نمایش بازیابی','Restore preview')}</h3><bdi className="settingsRestoreFilename">{preview.filename}</bdi><small className="settingsRestoreDate">{t('زمان تهیهٔ پشتیبان: ','Backup created: ')}<time dateTime={preview.exportedAt}>{new Intl.DateTimeFormat(lang==='en'?'en-US':'fa-IR',{dateStyle:'medium',timeStyle:'short'}).format(new Date(preview.exportedAt))}</time></small>
      <DataCounts data={preview.data}/>
      <p>{t('بازیابی، تمام داده‌ها و تنظیمات فعلی این مرورگر را جایگزین می‌کند. بهتر است اول از داده‌های فعلی پشتیبان بگیری.','Restoring replaces all current data and settings in this browser. Download a backup of your current data first.')}</p>
      <p>{t('پس از جایگزینی ۷ ثانیه برای بازگرداندن فرصت داری؛ بعد از آن قابل برگشت نیست.','After replacement, you have seven seconds to undo. Once that expires, it cannot be reversed.')}</p>
      {deskBoards(preview.data).some(b=>b.board.nodes.some(n=>n.imageUrl))&&<p>{t('فایل شامل نشانی تصویر است؛ هنگام باز کردن بوم، مرورگر تصاویر را از اینترنت دریافت می‌کند.','The file contains image URLs. Your browser will fetch them when you open their boards.')}</p>}
      <label>{t('برای ادامه بنویس','To continue, type')} <bdi>{restoreWord}</bdi><input autoFocus aria-label={t('عبارت تأیید بازیابی','Restore confirmation phrase')} value={restoreText} onChange={e=>setRestoreText(e.target.value)} autoComplete="off" placeholder={restoreWord}/></label>
      <div className="controls"><button type="button" onClick={()=>{resetRestore();setError('')}}>{t('لغو بازیابی','Cancel restore')}</button><button type="submit" className="settingsDangerButton" disabled={restoreText.trim()!==restoreWord}>{t('تأیید نهایی و جایگزینی','Confirm and replace')}</button></div>
    </form>}
    {notice&&<p className="settingsRestoreNotice" role="status">{t('پشتیبان بازیابی شد.','Backup restored.')}</p>}
    <section className="settingsDanger"><h3>{t('پاک کردن همه چیز','Erase everything')}</h3>
     <p>{t('همهٔ کارها، یادداشت‌ها، آرشیو، بوم‌ها، رنگ‌ها، دسته‌های شخصی و تنظیمات این میز کار پاک می‌شوند. فقط تا ۷ ثانیه بعد از حذف می‌توانی آن‌ها را برگردانی.','This erases your tasks, notes, archive, boards, colors, custom categories, and settings. You can only undo it for seven seconds.')}</p>
     {!danger?<button type="button" className="settingsDangerButton" onClick={()=>{resetRestore();setNotice('');setDanger(true);setError('')}}>{t('پاک کردن همه چیز…','Erase everything…')}</button>:<form onSubmit={e=>{e.preventDefault();if(phrase.trim()===eraseWord&&!onErase(erasePhrase))setError(t('ذخیره انجام نشد؛ داده‌ها پاک نشدند.','Changes could not be saved. No data was erased.'))}}>
      <label>{t('برای تأیید نهایی بنویس','To confirm, type')} <bdi>{eraseWord}</bdi><input autoFocus aria-label={t('عبارت تأیید پاک کردن همه چیز','Erase confirmation phrase')} value={phrase} onChange={e=>setPhrase(e.target.value)} autoComplete="off" placeholder={eraseWord}/></label>
      <div className="controls"><button type="button" onClick={()=>{setDanger(false);setPhrase('');setError('')}}>{t('لغو','Cancel')}</button><button type="submit" className="settingsDangerButton" disabled={phrase.trim()!==eraseWord}>{t('تأیید نهایی و حذف','Confirm and erase')}</button></div></form>}
    </section></>}
   {error&&<p className="settingsError" role="alert">{error}</p>}
   </div>
  </div>
 </dialog>
}



