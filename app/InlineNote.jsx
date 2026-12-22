'use client';
import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import {NotePreview} from './NoteEditor';
import {EntryLinkButtons} from './EntryLinks';
import {entryKind} from './entry-links.mjs';
import {applyNoteCommand} from './note-markdown.mjs';
import './inline-note.css';

const paths={
 book:'M12 5.5C9.6 3.8 6.5 3.4 3 4v14c3.5-.6 6.6-.2 9 1.5 2.4-1.7 5.5-2.1 9-1.5V4c-3.5-.6-6.6-.2-9 1.5Zm0 0v14',
 pen:'m4 20 4.2-1 11-11a1.6 1.6 0 0 0 0-2.2l-1-1a1.6 1.6 0 0 0-2.2 0l-11 11L4 20Zm10-13 3 3',
 bookmark:'M6 4h12v17l-6-4-6 4V4Z',
 settings:'M4 7h5m5 0h6M4 17h8m5 0h3m-9-7a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm4 10a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z',
 note:'M6 3h8l4 4v14H6zM14 3v5h4M9 12h6m-6 4h6',
 save:'M5 4h12l3 3v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1Zm3 0v5h8V4m1 16v-7H7v7',
 back:'M19 12H5m7-7-7 7 7 7',
 forward:'M5 12h14m-7-7 7 7-7 7',
};
function Icon({kind,fill=false}){return <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill={fill?'currentColor':'none'} stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={paths[kind]}/></svg>;}
function Action({kind,label,pressed,onClick,filled=false,disabled=false}){
 return <button type="button" className="inlineNoteAction" aria-label={label} aria-pressed={pressed} disabled={disabled} title={label} onClick={onClick}><Icon kind={kind} fill={filled}/></button>;
}

export default function InlineNote({item,onPatch,onOpen,onSettings,onBookmark,bookmarked=false,items=[],autoFocus=false,onFlush,breadcrumb=[],onBack,onForward,canGoBack=!!onBack,canGoForward=!!onForward}){
 const {lang,t,fa}=useDeskLocale();
 const [reading,setReading]=useState(false),[editingBody,setEditingBody]=useState(false);
 const titleField=useRef(null),bodyField=useRef(null),pendingSelection=useRef(null),focusToken=useRef(null),focusBody=useRef(false),lastCaret=useRef(null);
 const name=item?.name??'',body=item?.body??'';
 const words=body.match(/\S+/g)?.length||0;
 const kind=entryKind(item,lang);
 const untitled=t('بدون عنوان','Untitled');
 const crumbs=Array.isArray(breadcrumb)?breadcrumb.filter(segment=>typeof segment==='string'&&segment.trim()):[];
 useEffect(()=>{
  if(!autoFocus||focusToken.current===item?.id)return;
  focusToken.current=item?.id;
  titleField.current?.focus({preventScroll:true});
  titleField.current?.select();
 },[autoFocus,item?.id]);
 useLayoutEffect(()=>{
  const input=bodyField.current;
  if(!input)return;
  if(!globalThis.CSS?.supports?.('field-sizing','content')){
   input.style.height='auto';
   input.style.height=input.scrollHeight+'px';
  }
  if(focusBody.current){
   focusBody.current=false;
   input.focus({preventScroll:true});
   const start=Math.min(lastCaret.current??body.length,body.length);
   input.setSelectionRange(start,start);
  }
  if(pendingSelection.current){
   const {start,end}=pendingSelection.current;pendingSelection.current=null;
   input.setSelectionRange(start,end);
  }
 },[body,reading,editingBody,item?.id]);
 function editSource(){
  focusBody.current=true;
  setEditingBody(true);
 }
 function endEditing(event){
  lastCaret.current=event.currentTarget.selectionStart;
  onFlush?.();setEditingBody(false);
 }
 function previewClick(event){
  if(reading||event.target.closest('a,button,input,textarea')||window.getSelection()?.isCollapsed===false)return;
  editSource();
 }
 function switchView(){
  onFlush?.();
  if(reading){setReading(false);editSource();}
  else{setEditingBody(false);setReading(true);}
 }
 function keyboard(event){
  if(event.nativeEvent.isComposing||!(event.ctrlKey||event.metaKey)||event.altKey||event.shiftKey)return;
  const key=event.key.toLowerCase(),op={b:'bold',i:'italic',k:'link'}[key];
  if(!op)return;
  event.preventDefault();event.stopPropagation();
  const el=bodyField.current;
  if(!el)return;
  const next=applyNoteCommand(body,el.selectionStart,el.selectionEnd,op,op==='bold'?t('متن پررنگ','Bold text'):op==='italic'?t('متن مورب','Italic text'):t('متن پیوند','Link text'));
  if(next.value===body){el.setSelectionRange(next.start,next.end);return;}
  pendingSelection.current=next;
  if(next.value.length>500000)return;
  onPatch({body:next.value});
 }
 function saveShortcut(event){
  if(!onFlush||event.nativeEvent.isComposing||!(event.ctrlKey||event.metaKey)||event.shiftKey||event.altKey||event.key.toLowerCase()!=='s')return;
  event.preventDefault();event.stopPropagation();onFlush();
 }
 if(!item)return null;
 return <section className="inlineNote" aria-label={name||untitled} data-reading={reading||undefined} data-editing-body={editingBody||undefined} lang={lang} dir={lang==='en'?'ltr':'rtl'} onKeyDown={saveShortcut}>
  <header className="inlineNoteBar" data-history={!!(onBack||onForward)||undefined}>
   {(onBack||onForward)&&<div className="inlineNoteActions inlineNoteHistory" role="group" aria-label={t('پیمایش یادداشت‌ها','Note navigation')}>
    {onBack&&<Action kind={lang==='en'?'back':'forward'} label={t('قبلی','Back')} disabled={!canGoBack} onClick={()=>{onFlush?.();onBack()}}/>}
    {onForward&&<Action kind={lang==='en'?'forward':'back'} label={t('بعدی','Forward')} disabled={!canGoForward} onClick={()=>{onFlush?.();onForward()}}/>}
   </div>}
   <div className="inlineNotePath">
    <Icon kind="note"/>
    {(crumbs.length?crumbs:[kind]).map((part,i)=><span className="inlineNotePathStep" key={part+'-'+i}><span dir="auto" title={part}>{part}</span><b aria-hidden="true">/</b></span>)}
    <span dir="auto" className="inlineNoteCrumb" title={name||untitled}>{name||untitled}</span>
   </div>
   <div className="inlineNoteActions inlineNoteCommands" role="group" aria-label={t('ابزار یادداشت','Note actions')}>
    {onFlush&&<Action kind="save" label={t('ذخیرهٔ یادداشت','Save note')} onClick={()=>onFlush()}/>}
    <Action kind={reading?'pen':'book'} label={reading?t('ویرایش متن','Edit text'):t('نمای خواندن','Reading view')} pressed={reading} onClick={switchView}/>
    {onBookmark&&<Action kind="bookmark" label={bookmarked?t('برداشتن نشانک','Remove bookmark'):t('نشانک‌گذاری','Bookmark')} pressed={!!bookmarked} filled={!!bookmarked} onClick={()=>{onFlush?.();onBookmark(item)}}/>}
    {onSettings&&<Action kind="settings" label={t('تنظیمات یادداشت','Note settings')} onClick={()=>{onFlush?.();onSettings(item)}}/>}
   </div>
  </header>
  <div className="inlineNoteScroll">
   <article className="inlineNotePaper">
    {reading?<h1 className="inlineNoteTitle" dir="auto">{name||untitled}</h1>:<input className="inlineNoteTitle" dir="auto" ref={titleField} type="text" aria-label={t('عنوان یادداشت','Note title')} maxLength={120} value={name} onChange={event=>onPatch({name:event.target.value})} onBlur={()=>onFlush?.()} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(bodyField.current)bodyField.current.focus();else editSource();}}} placeholder={untitled}/>}
    {!reading&&editingBody
     ?<textarea ref={bodyField} className="inlineNoteText" maxLength={500000} dir="auto" aria-label={t('متن یادداشت','Note text')} aria-keyshortcuts="Control+B Meta+B Control+I Meta+I Control+K Meta+K" value={body} onChange={event=>onPatch({body:event.target.value})} onBlur={endEditing} onKeyDown={keyboard} placeholder={t('بنویس…','Start writing…')}/>
     :<div className="inlineNoteRendered" data-editable={!reading||undefined} onClick={previewClick}>
       {body.trim()||reading?<NotePreview value={body}/>:<p className="inlineNoteEmpty">{t('بنویس…','Start writing…')}</p>}
       {!reading&&<button type="button" className="inlineNoteEditSource" aria-label={t('ویرایش متن مارک‌داون','Edit Markdown source')} title={t('ویرایش متن','Edit text')} onClick={editSource}><Icon kind="pen"/></button>}
      </div>}
    {onOpen&&<div className="inlineNoteLinks"><EntryLinkButtons item={item} items={items} onOpen={target=>{onFlush?.();onOpen(target)}}/></div>}
   </article>
  </div>
  <footer className="inlineNoteStatus"><span>{fa(words)} {t('واژه',words===1?'word':'words')}</span></footer>
 </section>;
}



