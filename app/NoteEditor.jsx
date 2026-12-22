'use client';
import TabFrame from './TabFrame';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import {applyNoteCommand,noteInline,parseNoteMarkdown} from './note-markdown.mjs';
import './note-editor.css';

function inline(text){return noteInline(text).map(renderInline);}
function renderInline(token,key){
 if(token.type==='text')return token.text;
 if(token.type==='code')return <code key={key}>{token.text}</code>;
 const children=token.children.map(renderInline);
 if(token.type==='link')return <a key={key} href={token.href} target="_blank" rel="noopener noreferrer">{children}</a>;
 return token.type==='bold'?<strong key={key}>{children}</strong>:<em key={key}>{children}</em>;
}
const heading=['h2','h3','h4','h5','h6','h6'];
const lines=items=>items.map((line,i)=><span key={i}>{i>0&&<br/>}{inline(line)}</span>);
export function NotePreview({value}){
 const {t}=useDeskLocale(),blocks=useMemo(()=>parseNoteMarkdown(value),[value]);
 return <div className="notePreview" dir="auto">
  {blocks.length?blocks.map((b,i)=>{
   if(b.type==='heading'){const H=heading[b.level-1];return <H key={i}>{inline(b.text)}</H>;}
   if(b.type==='code')return <pre key={i} dir="ltr" data-language={b.language||undefined}><code>{b.text}</code></pre>;
   if(b.type==='rule')return <hr key={i}/>;
   if(b.type==='quote')return <blockquote key={i}>{lines(b.lines)}</blockquote>;
   if(b.type==='list'){
    const List=b.ordered?'ol':'ul';
    return <List key={i} start={b.start}>{b.items.map(({text,checked},j)=><li key={j} data-task={checked!==undefined||undefined}>{checked!==undefined&&<input type="checkbox" aria-label={t('مورد چک‌لیست','Checklist item')} disabled checked={checked}/>} {inline(text)}</li>)}</List>;
   }
   return <p key={i}>{lines(b.lines)}</p>;
  }):<p className="muted">{t('هنوز متنی نداره','Nothing written yet')}</p>}
 </div>;
}
const tools=[
 ['h1','H1','تیتر اصلی','Heading 1','عنوان','Heading'],
 ['h2','H2','تیتر فرعی','Heading 2','عنوان','Heading'],
 ['h3','H3','تیتر سطح سه','Heading 3','عنوان','Heading'],
 ['bold','B','پررنگ','Bold','متن پررنگ','Bold text'],
 ['italic','I','مورب','Italic','متن مورب','Italic text'],
 ['bullet','•','فهرست ساده','Bulleted list','مورد','List item'],
 ['ordered','1.','فهرست شماره‌دار','Numbered list','مورد','List item'],
 ['task','☑','چک‌لیست','Checklist','کار','Task'],
 ['quote','❝','نقل‌قول','Blockquote','نقل‌قول','Quote'],
 ['link','↗','پیوند','Link','متن پیوند','Link text'],
 ['inline','‹›','کد درون متن','Inline code','code','code'],
 ['code','{ }','بلوک کد','Code block','code','code'],
];
export default function NoteEditor({value='',onChange,pageMode=false}){
 const {t,fa}=useDeskLocale(),root=useRef(null),input=useRef(null),expand=useRef(null),pending=useRef(null);
 const [mode,setMode]=useState('write'),[expanded,setExpanded]=useState(false);
 const full=expanded||pageMode;const showInput=mode==='write'||mode==='split',showPreview=mode!=='write';
 function leaveFullScreen(){setExpanded(false);setMode(m=>m==='split'||m==='read'?'write':m);requestAnimationFrame(()=>expand.current?.focus({preventScroll:true}));}
 const wordCount=useMemo(()=>value.match(/\S+/g)?.length||0,[value]);
 useLayoutEffect(()=>{
  if(!pending.current||!input.current)return;
  const {start,end}=pending.current;pending.current=null;
  input.current.focus({preventScroll:true});input.current.setSelectionRange(start,end);
 },[value,mode]);
 useEffect(()=>{
  if(!expanded)return;
  const dialog=root.current?.closest('dialog');
  const onEscape=e=>{
   if(e.key&&e.key!=='Escape')return;
   e.preventDefault();e.stopImmediatePropagation();leaveFullScreen();
  };
  dialog?.addEventListener('keydown',onEscape,true);dialog?.addEventListener('cancel',onEscape,true);
  return()=>{dialog?.removeEventListener('keydown',onEscape,true);dialog?.removeEventListener('cancel',onEscape,true);};
 },[expanded]);
 function apply(kind){
  const el=input.current;if(!el)return;
  const tool=tools.find(item=>item[0]===kind);
  const next=applyNoteCommand(value,el.selectionStart,el.selectionEnd,kind,t(tool[4],tool[5]));
  if(next.value===value){el.focus({preventScroll:true});el.setSelectionRange(next.start,next.end);return;}
  pending.current=next;onChange(next.value);
 }
 function keyboard(e){
  if(e.nativeEvent.isComposing||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey)return;
  const action={b:'bold',i:'italic',k:'link'}[e.key.toLowerCase()];
  if(!action)return;e.preventDefault();e.stopPropagation();apply(action);
 }
 return <div ref={root} className="notesEditor noteStudio" data-expanded={expanded||undefined} data-page-editor={pageMode||undefined} data-mode={mode}>
  {full&&<div className="noteTools">
   <TabFrame className="noteModes" active={mode} role="group" aria-label={t('نمای ویرایشگر','Editor view')}>
    {[
     ['write',t('نوشتن','Write')],['preview',t('پیش‌نمایش','Preview')],['split',t('کنار هم','Side by side')],['read',t('فقط خواندنی','Read only')],
    ].map(([id,label])=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
   </TabFrame>
   {!pageMode&&<button type="button" className="noteExpand" onClick={leaveFullScreen}><span aria-hidden="true">↙</span> {t('بازگشت','Exit full screen')}</button>}
  </div>}
  {full&&showInput&&<div className="noteFormat" role="group" aria-label={t('ابزار قالب‌بندی مارک‌داون','Markdown formatting')}>
   {tools.map(([id,glyph,local,english],i)=><button type="button" key={id} data-command={id} data-group-start={[3,5,8,10].includes(i)||undefined} aria-label={t(local,english)} title={t(local,english)+({bold:' (Ctrl+B)',italic:' (Ctrl+I)',link:' (Ctrl+K)'}[id]||'')} onMouseDown={e=>e.preventDefault()} onClick={()=>apply(id)}>{glyph}</button>)}
  </div>}
  <div className="notePanes">
   {showInput&&<textarea dir="auto" ref={input} aria-label={t('متن یادداشت','Note text')} value={value} onChange={e=>onChange(e.target.value)} onKeyDown={keyboard} placeholder={t('یادداشتت رو اینجا بنویس…','Write your note here…')}/>}
   {showPreview&&<NotePreview value={value}/>}
  </div>
  {full?<div className="noteStatus"><span>Markdown</span><span>{fa(wordCount)} {t('واژه',wordCount===1?'word':'words')}</span></div>:<div className="noteCompactActions">
   <button type="button" aria-pressed={mode==='preview'} onClick={()=>setMode(m=>m==='preview'?'write':'preview')}>{mode==='preview'?t('نوشتن','Write'):t('پیش‌نمایش','Preview')}</button>
   <button type="button" onClick={()=>{setMode('read');setExpanded(true)}}>{t('فقط خواندنی','Read only')}</button><button ref={expand} type="button" className="noteExpand" onClick={()=>{setExpanded(true);if(mode!=='preview')requestAnimationFrame(()=>input.current?.focus({preventScroll:true}));}}><span aria-hidden="true">⛶</span> {t('ویرایشگر کامل','Full editor')}</button>
  </div>}
 </div>;
}
