'use client';
import {useDeskLocale} from './locale';
import {useLibrarySelection,LibrarySelectionOverlay} from './LibrarySelection';
import {useEffect,useMemo,useRef,useState} from 'react';
import LibraryFolders from './LibraryFolders';
import {SectionIcon} from './DayIcon';
import './knowledge-bank.css';

const perPage=18;
const clean=text=>String(text||'').replace(/\s+/g,' ').trim();
export default function KnowledgeBank({items,categories,onOpen,onBulkArchive,onBulkDelete,onBulkMove,folders=[],onFolder,folderFilter,onFolderDrop}){
 const {t,fa}=useDeskLocale();
 const [page,setPage]=useState(0);
 const body=useRef(null);
 const notes=useMemo(()=>items.filter(i=>i.kind==='note'&&!i.archived),[items]);
 const visible=useMemo(()=>notes.slice().sort((a,b)=>(b.day||'').localeCompare(a.day||'')||a.name.localeCompare(b.name)),[notes]);
 const keys=useMemo(()=>visible.map(i=>i.id),[visible]);
 const selection=useLibrarySelection({keys,kind:'note'});
 const count=visible.length,pages=Math.max(1,Math.ceil(count/perPage)),index=Math.min(page,pages-1);
 function updatePage(n){setPage(n);body.current?.scrollTo({top:0});}
 useEffect(()=>{updatePage(0);},[folderFilter]);
 return <section {...selection.surface} className="knowledgeBank knowledgeBare" aria-label={t('بانک دانش','Knowledge bank')}>
  <div className="knowledgeBody" ref={body}>
  <LibraryFolders folders={folders} onFolder={onFolder} onFolderDrop={onFolderDrop}/>
  {count>0&&<div className="knowledgeFilterBar">
   <small aria-live="polite">{fa(count)} {t('یادداشت',count===1?'note':'notes')}</small>
  </div>}
  {!count&&!folders.length?<div className="knowledgeEmpty" role="status"><SectionIcon id="bank"/><p>{folderFilter&&folderFilter!=='all'?t('این پوشه هنوز یادداشتی ندارد.','This folder has no notes yet.'):t('هنوز یادداشتی ثبت نشده.','No notes yet.')}</p></div>:count>0?<div className="knowledgeGrid">
   {visible.slice(index*perPage,index*perPage+perPage).map(item=>{
    const tone=categories.find(c=>c[0]===item.cat),excerpt=clean(item.body);
    return <button type="button" className="knowledgeCard" key={item.id} {...selection.card(item.id,()=>onOpen(item,item.day))}>
     <span className="knowledgeTitle"><i aria-hidden="true" style={{background:tone?.[2]||'var(--sub)'}}/><strong>{item.name}</strong>{item.document&&<span className="knowledgeDocumentLabel">{t('سند جامع','Document')}</span>}</span>
     {excerpt&&<small className="knowledgeExcerpt">{excerpt}</small>}
     {tone&&<span className="knowledgeMeta"><span className="tag" style={{'--tone':tone[2]}}>{tone[1]}</span></span>}
    </button>;
   })}
  </div>:null}
  </div>
  {pages>1&&<footer className="knowledgeFooter" aria-label={t('صفحه‌بندی بانک دانش','Knowledge bank pages')}><button type="button" disabled={index===0} onClick={()=>updatePage(index-1)}>{t('قبلی','Previous')}</button><span>{t('صفحهٔ','Page')} {fa(index+1)} {t('از','of')} {fa(pages)}</span><button type="button" disabled={index+1>=pages} onClick={()=>updatePage(index+1)}>{t('بعدی','Next')}</button></footer>}
  <LibrarySelectionOverlay selection={selection} onBulkArchive={onBulkArchive} onBulkDelete={onBulkDelete} onBulkMove={onBulkMove}/>
 </section>;
}
