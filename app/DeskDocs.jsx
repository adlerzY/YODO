'use client';
import {useEffect,useRef,useState} from 'react';
import {normalize} from './search-groups.mjs';
import {useDeskLocale} from './locale';
import LanguageTabs from './LanguageTabs';
import {docsChapters} from './desk-docs-content.mjs';
import './desk-docs.css';

const stripShots=new Set(['header','annual','batch']);
const smallShots=new Set(['day-popup','create','guide','settings','report','entry-form']);

function ZoomGlyph(){
 return <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/></svg>;
}
function ScreenshotZoom({src,alt,onClose}){
 const {t}=useDeskLocale();
 const ref=useRef(null);
 const [full,setFull]=useState(false);
 useEffect(()=>{const dialog=ref.current;if(dialog&&!dialog.open)dialog.showModal();return()=>dialog?.close();},[]);
 return <dialog ref={ref} className="deskDocZoom" aria-label={t('نمایش بزرگ تصویر','Enlarged image')} onCancel={e=>{e.preventDefault();onClose()}} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose()}else if(e.key==='Tab')e.stopPropagation()}}>
  <header className="deskDocZoomHeader"><strong>{alt}</strong><div><button type="button" aria-pressed={full} onClick={()=>setFull(v=>!v)}>{full?t('جا دادن در پنجره','Fit to window'):t('اندازهٔ اصلی','Original size')}</button><button type="button" autoFocus aria-label={t('بستن تصویر','Close image')} onClick={onClose}>×</button></div></header>
  <div className="deskDocZoomImage" data-full={full||undefined} tabIndex={0} aria-label={t('تصویر قابل پیمایش','Scrollable image')}>
   {/* eslint-disable-next-line @next/next/no-img-element */}
   <img src={src} alt={alt}/>
  </div>
 </dialog>;
}
function DocShot({name,alt}){
 const {t,lang}=useDeskLocale();
 const [format,setFormat]=useState('jpg'),[zoom,setZoom]=useState(false),trigger=useRef(null);
 if(process.env.NEXT_PUBLIC_DESK_STATIC==='1'||!format)return null;
 const src='/docs/'+(lang==='en'?'en':'fa')+'/'+name+'.'+format;
 const size=stripShots.has(name)?'strip':smallShots.has(name)?'compact':'wide';
 function close(){setZoom(false);requestAnimationFrame(()=>trigger.current?.focus({preventScroll:true}));}
 return <figure className="deskDocShot" data-shot-size={size}>
  <button type="button" ref={trigger} className="deskDocImageLink" aria-haspopup="dialog" aria-label={t('نمایش بزرگ تصویر: ','Enlarge image: ')+alt} onClick={()=>setZoom(true)}>
   <span className="deskDocImageStage">
    {/* eslint-disable-next-line @next/next/no-img-element */}
    <img src={src} alt={alt} loading="lazy" decoding="async" onError={()=>setFormat(v=>v==='jpg'?'png':null)}/>
   </span>
   <span className="deskDocZoomAffordance" aria-hidden="true"><ZoomGlyph/></span>
  </button>
  <figcaption><span>{alt}</span><small>{t('تصویر نمونه','Example screenshot')}</small></figcaption>
  {zoom&&<ScreenshotZoom src={src} alt={alt} onClose={close}/>}
 </figure>;
}

function Chapter({chapter,index}){
 const {fa}=useDeskLocale();
 return <section className="deskDocChapter" id={'guide-'+chapter.id} aria-labelledby={'guide-'+chapter.id+'-title'}>
  <header className="deskDocChapterHead"><span className="deskDocNumber" aria-hidden="true">{fa(index+1)}</span><div><span className="deskDocTag">{chapter.tag}</span><h2 id={'guide-'+chapter.id+'-title'}>{chapter.title}</h2></div></header>
  <div className="deskDocChapterBody">
   {chapter.image&&<DocShot name={chapter.image} alt={chapter.alt}/>}
   <ol className="deskDocSteps">{chapter.steps.map(text=><li key={text}>{text}</li>)}</ol>{chapter.extra&&<DocShot name={chapter.extra[0]} alt={chapter.extra[1]}/>}
   {chapter.keys&&<dl className="deskDocKeys">{chapter.keys.map(([key,meaning])=><div key={key}><dt><kbd>{key}</kbd></dt><dd>{meaning}</dd></div>)}</dl>}
   {chapter.note&&<aside className="deskDocNote">{chapter.note}</aside>}
  </div>
 </section>;
}

export default function DeskDocs({onBack,onLanguage}){
 const {t,fa,lang}=useDeskLocale();
 const localized=docsChapters(lang);
 const [q,setQ]=useState(''),[active,setActive]=useState('start');
 const page=useRef(null),scrollArea=useRef(null),back=useRef(null);
 const needles=normalize(q).split(/\s+/).filter(Boolean);
 const visible=localized.filter(c=>{const haystack=normalize([c.title,c.tag,c.alt,c.extra?.[1],...c.steps,...(c.keys||[]).flat(),c.note||''].join(' '));return needles.every(t=>haystack.includes(t));});
 useEffect(()=>{page.current?.scrollTo(0,0);back.current?.focus({preventScroll:true});},[]);
 useEffect(()=>{
  if(!('IntersectionObserver' in window))return;
  const observer=new IntersectionObserver(entries=>{
   const first=entries.filter(e=>e.isIntersecting).sort((a,b)=>a.boundingClientRect.top-b.boundingClientRect.top)[0];
   if(first)setActive(first.target.id.slice('guide-'.length));
  },{root:page.current,rootMargin:'-65px 0px -58% 0px'});
  scrollArea.current?.querySelectorAll('section[id]').forEach(section=>observer.observe(section));
  return()=>observer.disconnect();
 },[q]);
 function jump(e,id){
  e.preventDefault();
  const el=document.getElementById('guide-'+id);if(!el)return;
  setActive(id);
  el.scrollIntoView({block:'start',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
 }
 function updateQuery(value){setQ(value);}
 function keepFocus(e){
  if(e.key!=='Tab')return;
  const nodes=[...e.currentTarget.querySelectorAll('button:not(:disabled),input:not(:disabled),a[href]')];
  const first=nodes[0],last=nodes.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
 }
 return <main ref={page} className="deskDocsPage" role="dialog" aria-modal="true" onKeyDown={keepFocus} dir={lang==='en'?'ltr':'rtl'} aria-label={t('مستندات و آموزش میز کار','Desk documentation and tutorials')}>
  <header className="deskDocsBar"><div className="deskDocsBarInner"><span className="deskDocsBrand"><svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M4 5h14a2 2 0 0 1 2 2v13H6a2 2 0 0 1-2-2V5Z"/><path d="M8 5v15m3-10h5m-5 4h5"/></svg> {t('راهنمای میز کار','Desk guide')}</span><div className="deskDocsLanguage"><LanguageTabs lang={lang} onChange={onLanguage}/></div><button ref={back} type="button" className="deskDocsBack" onClick={onBack}><svg className="docsBackArrow" aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={lang==="en"?"M16 10H4m5-5-5 5 5 5":"M4 10h12m-5-5 5 5-5 5"}/></svg> {t('بازگشت','Back')}</button></div></header>
  <div className="deskDocsShell">
   <div className="deskDocsHero"><span className="deskDocTag">{t('راهنمای تصویری','Visual guide')}</span><h1>{t('مستندات و آموزش میز کار','Desk documentation and tutorials')}</h1><p>{t('از ثبت اولین کار تا بوم، انتخاب گروهی و پشتیبان‌گیری. هر بخش کنار تصویر همان قسمت توضیح داده شده است.','From your first task to canvases, group actions, and backups. Use the contents or search to jump to the feature you need.')}</p>
    <div className="deskDocSearch"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg><input type="search" aria-label={t('جستجو در مستندات','Search documentation')} placeholder={t('جستجو در آموزش‌ها؛ مثلاً رد موجه…','Search tutorials; try “excused skip”…')} value={q} onChange={e=>updateQuery(e.target.value)}/></div>
   </div>
   <div className="deskDocsGrid">
    <aside className="deskDocSide"><nav className="deskDocToc" aria-label={t('فهرست آموزش‌ها','Tutorial contents')}><strong>{t('فهرست آموزش‌ها','Tutorial contents')}</strong><ul>{visible.map(c=><li key={c.id}><a href={'#guide-'+c.id} onClick={e=>jump(e,c.id)} aria-current={active===c.id?'location':undefined}>{c.title}</a></li>)}</ul></nav></aside>
    <div className="deskDocContent" ref={scrollArea}>
     {needles.length>0&&<p className="deskDocResults" aria-live="polite">{fa(visible.length)} {t('بخش پیدا شد',visible.length===1?'section found':'sections found')}</p>}
     {!visible.length&&<div className="deskDocEmpty"><h2>{t('آموزشی با این عبارت پیدا نشد','No tutorials match your search')}</h2><p>{t('عبارت دیگری مثل «بوم»، «رد موجه» یا «تکرار» را امتحان کن.','Try searching for “canvas,” “excused skip,” or “recurrence.”')}</p><button type="button" onClick={()=>updateQuery('')}>{t('نمایش همهٔ آموزش‌ها','Show all tutorials')}</button></div>}
     {visible.map(c=><Chapter key={lang+':'+c.id} chapter={c} index={localized.indexOf(c)}/>)}
    </div>
   </div>
  </div>
 </main>;
}








