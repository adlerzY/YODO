'use client';
import {useDeskLocale} from './locale';
import {useState} from 'react';
import {entryKind,linkedEntries,normalizeEntryLinks} from './entry-links.mjs';
import {normalize} from './search-groups.mjs';
import './entry-links.css';

export function LinkGlyph(){return <svg aria-hidden="true" focusable="false" width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M5 2.8h7l3 3v11H5z M12 2.8v3h3 M7.5 9h5m-5 3h5"/></svg>}
export function EntryLinkButtons({item,items,onOpen}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
 const targets=linkedEntries(item,items);
 if(!targets.length)return null;
 return <div className="entryLinkButtons">{targets.map(target=><button type="button" className="entryLinkShortcut" key={target.id} aria-label={t('باز کردن ','Open linked ')+entryKind(target,lang)+t(' پیوندشده: ',': ')+target.name} title={target.name} onClick={e=>{e.stopPropagation();onOpen(target)}}><LinkGlyph/></button>)}</div>;
}

export default function EntryLinks({item,items,onChange,onOpen}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
 const [query,setQuery]=useState('');
 const selected=new Set(normalizeEntryLinks(item.links,items,item.id)),visible=linkedEntries(item,items);
 const q=normalize(query),choices=items.filter(target=>!target.archived&&target.id!==item.id&&!selected.has(target.id)&&normalize(target.name).includes(q));
 return <details className="entryLinks"><summary><LinkGlyph/> {t("پیوند به کار، یادداشت یا سند","Link to a task, note or document")} <small>{visible.length?fa(visible.length):''}</small></summary>
  <div className="entryLinkList">
   {visible.map(target=><div key={target.id} className="entryLinkLine">
    <button type="button" title={target.name} onClick={()=>onOpen(target)}><small>{entryKind(target,lang)}</small> {target.name} ↗</button>
    {selected.has(target.id)&&<button type="button" aria-label={t('برداشتن پیوند ','Remove link to ')+target.name} onClick={()=>onChange([...selected].filter(id=>id!==target.id))}>×</button>}
   </div>)}
  </div>
  <label> {t("جستجوی مورد برای پیوند","Find an item to link")} <input type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder={t("عنوان کار، یادداشت یا سند…","Task, note or document title…")}/></label>
  <div className="entryLinkList">{choices.slice(0,30).map(target=><button type="button" key={target.id} onClick={()=>onChange([...selected,target.id])}><small>{entryKind(target,lang)}</small> {target.name} ＋</button>)}
   {!choices.length&&<small> {t("مورد دیگری پیدا نشد.","No more items found.")} </small>}
  </div>
 </details>;
}
