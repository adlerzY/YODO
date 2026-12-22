'use client';
import {useDeskLocale} from './locale';
import {useEffect,useMemo,useRef,useState} from 'react';
import {useLibrarySelection,LibrarySelectionOverlay} from './LibrarySelection';

import {SectionIcon} from './DayIcon';
import LibraryFolders from './LibraryFolders';

export default function BoardLibrary({boards,onCreate,onOpen,onRename,onBulkDelete,onBulkMove,folders=[],onFolder,folderFilter,onFolderDrop}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
 const keys=useMemo(()=>boards.map(b=>b.id),[boards]);
 const selection=useLibrarySelection({keys,kind:'board'});
 return <section {...selection.surface} className="boardLibrary" aria-label={t("بوم‌ها","Canvases")}>
  <LibraryFolders folders={folders} onFolder={onFolder} onFolderDrop={onFolderDrop}/>
  {boards.length>0?<div className="boardCards">{boards.map(b=><div key={b.id} className="boardCard">
   <button type="button" className="boardOpen" title={b.name} {...selection.card(b.id,()=>onOpen(b.id))}><div className="boardThumbnail" aria-hidden="true"><SectionIcon id="board"/></div><strong dir="auto">{b.name}</strong><small>{fa(b.board?.nodes?.length||0)} {t("کارت","cards")} · {fa(b.board?.edges?.length||0)} {t("اتصال","links")}</small></button>
   <button type="button" className="boardRename" data-selection-ignore aria-label={t('تنظیمات ','Settings: ')+b.name} title={t("تغییر نام","Rename")} onClick={()=>onRename(b)}><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="m15 4 2-1 4 4-1 2 1 1h2v5h-2l-1 1 1 2-4 4-2-1-1 1v1h-4v-1l-1-1-2 1-4-4 1-2-1-1H1v-5h2l1-1-1-2 4-4 2 1 1-1V1h4v2z"/><circle cx="12" cy="12" r="3.5"/></svg></button>
  </div>)}</div>:!folders.length?<div className="boardLibraryEmpty">
   <SectionIcon id="board"/>
   <h2>{folderFilter&&folderFilter!=='all'?t('این پوشه هنوز بومی ندارد','This folder has no canvases yet'):t('هنوز بومی نداری','No canvases yet')}</h2>
   <div className="boardEmptyAction">
    <p>{t('با یک بوم جدید، کارت‌ها را به هم وصل کن.','Create a canvas to connect your cards.')}</p>
    <button type="button" data-selection-ignore className="boardCreateTile" onClick={onCreate}>
     <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M5 12h14M12 5v14"/></svg>
     <span>{t('بوم جدید','New canvas')}</span>
    </button>
   </div>
  </div>:null}
  <LibrarySelectionOverlay selection={selection} onBulkDelete={onBulkDelete} onBulkMove={onBulkMove}/>
 </section>
}

export function BoardNameDialog({draft,onClose,onSave}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
 const ref=useRef(null),[name,setName]=useState(draft?.name||'');
 useEffect(()=>{const el=ref.current;if(el&&!el.open)el.showModal()},[]);
 return <dialog className="entryDialog boardNameDialog" ref={ref} data-entry-origin={!!draft.origin||undefined} style={draft.origin?{'--entry-from-x':draft.origin.x+'px','--entry-from-y':draft.origin.y+'px'}:undefined} aria-label={draft?.id?t("تغییر نام بوم","Rename canvas"):t("بوم جدید","New canvas")} onCancel={e=>{e.preventDefault();onClose()}}>
  <form onSubmit={e=>{e.preventDefault();if(name.trim())onSave(name.trim().slice(0,100));}}>
   <header className="panelHead entryHeader"><h2>{draft?.id?t("تغییر نام بوم","Rename canvas"):t("بوم جدید","New canvas")}</h2><button type="button" aria-label={t("بستن","Close")} onClick={onClose}>×</button></header>
   <label> {t("نام بوم","Canvas name")} <input autoFocus required value={name} onChange={e=>setName(e.target.value)} placeholder={t("مثلاً برنامه پروژه","e.g. Project plan")} maxLength={100}/></label>
   <div className="controls entryActions"><button type="button" onClick={onClose}> {t("لغو","Cancel")} </button><button type="submit" className="primary" disabled={!name.trim()}>{draft?.id?t("ذخیره","Save"):t("ساخت بوم","Create canvas")}</button></div>
  </form>
 </dialog>;
}
