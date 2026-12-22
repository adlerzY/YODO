'use client';
import {useId,useMemo,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import {SectionIcon} from './DayIcon';
import {occurrenceKey} from './activity-metrics.mjs';
import {deletedRecoveryItems} from './desk-recovery.mjs';
import TabFrame from './TabFrame';
import RecoveryPanel from './RecoveryPanel';
import './desk-archive.css';

const step=24;
const tabs=[['archive','بایگانی‌شده','Archived'],['trash','سطل بازیافت','Trash'],['history','تاریخچه','History']];
const excerpt=value=>String(value||'').trim().replace(/\s+/g,' ');

function ArchiveCard({item,data,onOpen}){
 const {t,title}=useDeskLocale();
 const isTask=item.kind==='task',isDoc=item.document,kind=isTask?t('کار','Task'):isDoc?t('سند','Document'):t('یادداشت','Note');
 const key=occurrenceKey(item.id,item.day),done=isTask&&data.done?.[key],excused=isTask&&data.passes?.[key],repeat=isTask&&item.repeat&&item.repeat!=='none';
 const state=repeat?t('تکرارشونده','Recurring'):done?t('انجام‌شده','Completed'):excused?t('رد موجه','Excused'):isTask?t('باز','Open'):null;
 return <button type="button" className="deskArchiveCard" onClick={()=>onOpen?.(item)}>
  <span className="deskArchiveCardHeader"><span className="deskArchiveCardIcon" data-kind={item.kind}><SectionIcon id={isTask?'catalog':isDoc?'archive':'bank'}/></span><strong dir="auto">{item.name}</strong></span>
  <span className="deskArchivePreview" dir="auto" aria-hidden={!item.body||undefined}>{excerpt(item.body)||'\u00a0'}</span>
  <span className="deskArchiveCardMeta"><span>{kind} · {title(item.day)}</span>{state&&<span className="deskArchiveCardStatus" data-state={!repeat&&(done?'done':excused?'excused':undefined)||undefined}>{state}</span>}</span>
 </button>;
}

export default function DeskArchive({data,recovery=[],onOpen,onRestore,onClearDemo,hasDemo=false}){
 const {t,fa,dir}=useDeskLocale(),id=useId(),tabList=useRef(null),[tab,setTab]=useState('archive'),[limit,setLimit]=useState(step);
 const items=useMemo(()=>(data.items||[]).filter(i=>i.archived).sort((a,b)=>b.day.localeCompare(a.day)),[data.items]);
 const trashCount=useMemo(()=>{
  const live=new Set((data.items||[]).map(i=>i.id));
  return deletedRecoveryItems(recovery).filter(({entry})=>!live.has(entry.id)).length;
 },[data.items,recovery]);
 const counts={archive:items.length,trash:trashCount,history:recovery.length};
 function clickTab(next){setTab(next);setLimit(step);}
 function changeTabWithKeys(event){
  const at=tabs.findIndex(([key])=>key===tab);
  const delta=event.key==='ArrowRight'?(dir==='rtl'?-1:1):event.key==='ArrowLeft'?(dir==='rtl'?1:-1):0;
  let next;
  if(event.key==='Home')next=0;
  else if(event.key==='End')next=tabs.length-1;
  else if(delta)next=(at+delta+tabs.length)%tabs.length;
  else return;
  event.preventDefault();
  clickTab(tabs[next][0]);tabList.current?.querySelectorAll('[role=tab]')[next]?.focus();
 }
 return <section className="deskArchive" aria-labelledby={id+'-heading'}>
  <header className="deskArchiveHeader">
   <h2 id={id+'-heading'}><SectionIcon id="archive"/>{t('آرشیو','Archive')}</h2>
   {hasDemo&&tab==='archive'&&onClearDemo&&<button type="button" className="deskArchiveClear" onClick={onClearDemo}>{t('پاک کردن نمونه‌ها','Clear samples')}</button>}
  </header>
  <div ref={tabList}>
   <TabFrame className="deskArchiveTabs" active={tab} role="tablist" aria-label={t('بخش‌های آرشیو','Archive sections')} onKeyDown={changeTabWithKeys}>
    {tabs.map(([k,faName,enName])=><button type="button" key={k} id={id+'-'+k} role="tab" tabIndex={k===tab?0:-1} aria-selected={k===tab} aria-controls={id+'-panel-'+k} onClick={()=>clickTab(k)}>{t(faName,enName)} <small>{fa(counts[k])}</small></button>)}
   </TabFrame>
  </div>
  {tabs.map(([k])=><div key={k} hidden={k!==tab} id={id+'-panel-'+k} role="tabpanel" aria-labelledby={id+'-'+k} className="deskArchiveTabPanel" tabIndex={k===tab?0:-1}>
   {k===tab&&(k==='archive'?(items.length?<>
    <div className="deskArchiveGrid">{items.slice(0,limit).map(item=><ArchiveCard key={item.id} item={item} data={data} onOpen={onOpen}/>)}</div>
    {items.length>limit&&<button type="button" className="deskArchiveMore" onClick={()=>setLimit(n=>n+step)}>{t('نمایش بیشتر','Show more')}</button>}
   </>:<p className="deskArchiveEmpty">{t('هنوز موردی بایگانی نشده.','Nothing archived yet.')}</p>):<RecoveryPanel key={k} section={k} log={recovery} data={data} onRestore={onRestore}/>)}
  </div>)}
 </section>;
}

