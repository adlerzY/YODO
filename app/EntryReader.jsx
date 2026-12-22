'use client';
import {useDeskLocale} from './locale';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {entryKind} from './entry-links.mjs';
import {NotePreview} from './NoteEditor';
import {EntryLinkButtons,LinkGlyph} from './EntryLinks';
export default function EntryReader({item,items,onOpen,onEdit,onClose,full=false,inline=false}){
 const {lang,t}=useDeskLocale(),ref=useRef(null),[reading,setReading]=useState(full);
 useEffect(()=>{const el=ref.current;if(!inline&&el&&!el.open)el.showModal()},[inline]);
 const page=full||reading||inline;
 const content=<article><header className="panelHead entryHeader">
 {page?<><button className="notePageBack" type="button" onClick={full||inline?onClose:()=>setReading(false)} aria-label={t('بازگشت','Back')}><span aria-hidden="true">{lang==='en'?'←':'→'}</span>{t('بازگشت','Back')}</button><span className="notePageKind">{entryKind(item,lang)} · {t('مطالعه','Reading')}</span><div className="readerHeaderActions">{onEdit&&<button type="button" className="readerEditPage" onClick={()=>onEdit(item)}>{t('ویرایش','Edit')}</button>}{!inline&&<button type="button" aria-label={t('بستن','Close')} onClick={onClose}>×</button>}</div></>:<><div><small>{entryKind(item,lang)}</small><h2><LinkGlyph/> {item.name}</h2></div><div className="readerHeaderActions"><button type="button" className="readerReadToggle" onClick={()=>setReading(true)}>{t('مطالعه · فقط خواندنی','Read only')}</button><button type="button" aria-label={t('بستن','Close')} onClick={onClose}>×</button></div></>}
 </header>
 <div className="entryReaderBody">{page&&<h1 className="notePageTitle" dir="auto">{item.name}</h1>}<NotePreview value={item.body||''}/>{page&&<div className="notePageLinks"><EntryLinkButtons item={item} items={items} onOpen={onOpen}/></div>}</div>
 {!page&&<footer className="controls entryActions"><EntryLinkButtons item={item} items={items} onOpen={onOpen}/>{onEdit&&<button type="button" onClick={()=>onEdit(item)}>{t('ویرایش','Edit')}</button>}</footer>}
 </article>;
 if(inline)return <section className="entryReader noteInlineReader" data-reading aria-label={item.name}>{content}</section>;
 return createPortal(<dialog ref={ref} className="entryDialog entryReader" data-reading={page||undefined} data-note-page={full||undefined} onCancel={e=>{e.preventDefault();!full&&reading?setReading(false):onClose()}} aria-label={item.name} onClick={e=>{if(e.target===e.currentTarget&&!page){const r=e.currentTarget.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)onClose()}}}>{content}</dialog>,document.body)
}
