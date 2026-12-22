'use client';
import {useDeskLocale} from './locale';
import {useEffect,useId,useMemo,useRef,useState} from 'react';
import {dateSummary,unifiedSearchGroups} from './search-groups.mjs';
import {commandMatches,normalizeCommand} from './desk-command.mjs';
import './desk-search.css';

const EMPTY=[];
const PAGE=35;
const showDates=rows=>rows.filter(row=>row.day).map(row=>row.matchedDate?{day:row.matchedDate}:row.item);
const datePattern=/^\d{4}-\d{2}-\d{2}$/;
function isDate(value){if(!datePattern.test(value))return false;const d=new Date(value+'T12:00:00Z');return Number.isFinite(+d)&&d.toISOString().slice(0,10)===value;}

export default function DeskSearch({scope='desk',compact=false,items=EMPTY,boards=EMPTY,categories=EMPTY,commands=EMPTY,onOpen,onOpenBoard,onJump}){
 const locale=useDeskLocale(),{t,fa,title}=locale;
 const ref=useRef(null),input=useRef(null),popup=useRef(null),id=useId();
 const [value,setValue]=useState(''),[dateOpen,setDateOpen]=useState(false),[manualDay,setManualDay]=useState(''),[open,setOpen]=useState(false),[expanded,setExpanded]=useState(''),[limit,setLimit]=useState(PAGE),[rowLimit,setRowLimit]=useState(PAGE);
 const commandOnly=/^\s*>/.test(value);
 const query=commandOnly?value.replace(/^\s*>\s*/,''):value;
 const groups=useMemo(()=>commandOnly||!open?[]:unifiedSearchGroups({items,boards,query,scope}),[commandOnly,open,items,boards,query,scope]);
 const actions=useMemo(()=>open?commandMatches({commands,query,limit:commandOnly?35:6}):[],[open,commandOnly,commands,query]);
 const names=useMemo(()=>new Map(categories.map(([key,label])=>[key,label])),[categories]);
 const hasQuery=Boolean(normalizeCommand(query)),jumpDay=onJump&&!commandOnly&&isDate(query.trim())?query.trim():'';
 function close(){setDateOpen(false);setManualDay('');setOpen(false);setValue('');setExpanded('');setLimit(PAGE);setRowLimit(PAGE);}
 function dismiss(){close();input.current?.blur();}
 useEffect(()=>{dismiss();},[scope]);
 useEffect(()=>{
  if(!open)return;
  const outside=e=>{if(!ref.current?.contains(e.target))dismiss();};
  document.addEventListener('pointerdown',outside,true);
  return()=>document.removeEventListener('pointerdown',outside,true);
 },[open]);
 useEffect(()=>{
  const hotkey=e=>{
   if(!(e.ctrlKey||e.metaKey)||e.altKey||e.isComposing||e.repeat||e.key.toLowerCase()!=='k')return;
   if(document.querySelector('dialog[open],[aria-modal=true]')||ref.current?.closest('[inert]')||!input.current?.getClientRects().length)return;
   const editable=e.target instanceof Element&&e.target.closest('input,textarea,select,[contenteditable]:not([contenteditable=false]),[role=textbox]');
   if(editable&&e.target!==input.current)return;
   e.preventDefault();
   input.current?.focus();input.current?.select();setOpen(true);
  };
  document.addEventListener('keydown',hotkey);
  return()=>document.removeEventListener('keydown',hotkey);
 },[]);
 function run(action){dismiss();action?.();}
 function choose({item,day}){run(()=>item.kind==='board'?onOpenBoard?.(item.id):onOpen?.(item,day));}
 function step(e){
  if(e.nativeEvent.isComposing)return;
  if(e.key==='Escape'&&open){e.preventDefault();e.stopPropagation();dismiss();return;}
  if(!open||!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  const buttons=Array.from(popup.current?.querySelectorAll('button:not(:disabled)')||[]);
  if(!buttons.length)return;
  if(e.target.type==='date')return;
  if(e.key==='Enter'){if(e.target===input.current){e.preventDefault();buttons[0].click();}return;}
  const index=buttons.indexOf(e.target);
  if(index<0&&e.target!==input.current)return;
  e.preventDefault();
  if(index===0&&e.key==='ArrowUp'){input.current?.focus();return;}
  buttons[index<0?(e.key==='ArrowDown'?0:buttons.length-1):(index+(e.key==='ArrowDown'?1:-1)+buttons.length)%buttons.length]?.focus();
 }
 function kind(row){
  const {item}=row;
  const base=item.kind==='board'?t('بوم','Canvas'):item.kind==='task'?t('کار','Task'):item.document||item.kind==='doc'?t('سند','Document'):t('یادداشت','Note');
  return [base,names.get(item.cat),item.archived?t('آرشیو','Archived'):''].filter(Boolean).join(' · ');
 }
 return <div className="search deskSearch" data-compact={compact||undefined} data-searching={open||undefined} ref={ref} onKeyDown={step} onClick={e=>{if(e.target.closest(".deskSearchResults,button,input"))return;input.current?.focus();setOpen(true)}}
  onBlur={e=>{if(e.relatedTarget&&!ref.current?.contains(e.relatedTarget))close();}}>
  <label htmlFor={id} className="deskSearchIcon" aria-hidden="true"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg></label>
  <input id={id} ref={input} type="search" dir={locale.dir} autoComplete="off" aria-controls={open?id+'-results':undefined} aria-keyshortcuts="Control+k Meta+k" aria-label={t('جستجوی میز کار','Search workspace')} placeholder={t('جستجو','Search')} value={value}
   onFocus={()=>setOpen(true)} onChange={e=>{setValue(e.target.value);setOpen(true);setExpanded('');setLimit(PAGE);setRowLimit(PAGE);}}/>
  {!open&&<kbd className="deskSearchShortcut" aria-hidden="true">Ctrl K</kbd>}
  {open&&<button type="button" className="deskSearchClose" aria-label={t('بستن جستجو','Close search')} onClick={dismiss}>×</button>}
  {open&&<section ref={popup} id={id+'-results'} className="deskSearchResults panel deskUnifiedResults" aria-label={t('نتیجهٔ جستجو','Search results')}>
   <header><strong>{commandOnly?t('فرمان‌ها','Commands'):t('جستجوی میز کار','Workspace search')}</strong><small>{hasQuery&&!commandOnly?fa(groups.length)+' '+t('عنوان','titles'):t('برای فرمان‌ها > را بنویس','Type > for commands')}</small></header>
   <div className="deskSearchList">
    {groups.slice(0,limit).map(({key,rows})=>{
     const row=rows[0],dates=showDates(rows);
     const occurrences=rows.flatMap(entry=>entry.days.length?entry.days.map(day=>({...entry,day})):[entry]);
     const dayCount=new Set(occurrences.map(entry=>entry.day).filter(Boolean)).size;
     const single=occurrences.length===1;
     const summary=dates.length?dateSummary(dates,locale):'';
     const detail=[rows.length===1?kind(row):fa(rows.length)+' '+t('مورد','items'),dayCount>1?fa(dayCount)+' '+t('روز','days'):'',summary].filter(Boolean).join(' · ');
     const caption=<><b dir="auto">{row.name}{!single&&<span className="deskSearchChevron" aria-hidden="true">{expanded===key?'▴':'▾'}</span>}</b><small>{detail}</small></>;
     return <div key={key} className="deskSearchGroup">
      <button className="deskSearchRow" type="button" aria-expanded={single?undefined:expanded===key} onClick={()=>single?choose(row):(setExpanded(expanded===key?'':key),setRowLimit(PAGE))}>{caption}</button>
      {!single&&expanded===key&&<div className="deskSearchOccurrences">{occurrences.slice(0,rowLimit).map(entry=><button className="deskSearchOccurrence" key={entry.item.kind+':'+entry.item.id+'@'+(entry.day||'')} type="button" onClick={()=>choose(entry)}><span>{[entry.day?title(entry.day):'',entry.item.time,kind(entry)].filter(Boolean).join(' · ')}</span>{entry.item.body&&<small dir="auto">{entry.item.body}</small>}</button>)}
       {occurrences.length>rowLimit&&<button className="deskSearchOccurrence" type="button" onClick={()=>setRowLimit(n=>n+PAGE)}>{t('موارد بیشتر','More items')}</button>}</div>}
     </div>;
    })}
    {groups.length>limit&&<button className="deskSearchRow" type="button" onClick={()=>setLimit(n=>n+PAGE)}>{t('نتایج بیشتر','More results')}</button>}
    {jumpDay&&<button className="deskSearchRow" type="button" onClick={()=>run(()=>onJump(jumpDay))}>{t('رفتن به','Go to')} {title(jumpDay)}</button>}
    {actions.length>0&&<div className="deskSearchCommands"><p>{t('فرمان‌ها','Commands')}</p>{actions.map(action=><button className="deskSearchRow" type="button" key={action.key} onClick={()=>run(action.run)}><b dir="auto">{action.label}</b></button>)}</div>}
    {onJump&&!hasQuery&&!commandOnly&&<div className="deskSearchCommands">
     <button className="deskSearchRow" type="button" aria-expanded={dateOpen} onClick={()=>setDateOpen(v=>!v)}>{t('رفتن به تاریخ','Jump to date')}</button>
     {dateOpen&&<form className="deskSearchDate" onSubmit={e=>{e.preventDefault();if(isDate(manualDay))run(()=>onJump(manualDay));}}><label>{t('تاریخ میلادی','Gregorian date')} <input type="date" required value={manualDay} onChange={e=>setManualDay(e.target.value)}/></label><button type="submit" disabled={!isDate(manualDay)}>{t('رفتن','Go')}</button></form>}
    </div>}
    {!groups.length&&!actions.length&&!jumpDay&&(hasQuery||commandOnly||!onJump)&&<p className="placeholder" role="status">{t('چیزی پیدا نشد','No results found')}</p>}
   </div>
  </section>}
 </div>;
}
