'use client';
import {useState} from 'react';
import {useDeskLocale} from './locale';
import './library-folders.css';

const MIME='application/x-desk-item';
function dropRefs(dt){
 try{
  const value=JSON.parse(dt.getData(MIME)),refs=Array.isArray(value?.refs)?value.refs:[value];
  return refs.filter(ref=>ref&&['note','board','folder'].includes(ref.kind)&&typeof ref.id==='string'&&ref.id);
 }catch{return [];}
}
function FolderIcon(){
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/></svg>;
}
export default function LibraryFolders({folders=[],onFolder,onFolderDrop}){
 const {t,fa}=useDeskLocale(),[hover,setHover]=useState(null);
 if(!folders.length)return null;
 return <section className="libraryFolders" aria-label={t('پوشه‌ها','Folders')}>
  {folders.map(f=>{
   const count=Number(f.count)||0;
   return <button type="button" className="libraryFolderCard" title={f.name} key={f.id} data-selection-ignore data-folder-over={hover===f.id||undefined} data-folder-virtual={!!f.virtual||undefined} onClick={()=>onFolder?.(f.id)}
    onDragOver={e=>{if(onFolderDrop&&Array.from(e.dataTransfer.types).includes(MIME)){e.preventDefault();e.dataTransfer.dropEffect='move';setHover(f.id);}}}
    onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))setHover(id=>id===f.id?null:id);}}
    onDrop={e=>{if(!onFolderDrop)return;e.preventDefault();e.stopPropagation();setHover(null);const refs=dropRefs(e.dataTransfer).filter(ref=>ref.id!==f.id||ref.kind!=='folder');if(refs.length)onFolderDrop(refs,f.id);}}>
    <span className="libraryFolderIcon" style={f.color?{'--folder-tone':f.color}:undefined}><FolderIcon/></span>
    <strong dir="auto">{f.name}</strong><small>{fa(count)} {t('مورد',count===1?'item':'items')}</small>
   </button>;
  })}
 </section>;
}
