import {deskBoards,withDeskBoards} from './desk-boards.mjs';
import {linkedEntries} from './entry-links.mjs';

export const folderLimit=5000;
export const explorerLinkLimit=12000;
const forbidden=new Set(['__proto__','constructor','prototype']);
const safeId=id=>typeof id==='string'&&id.length>0&&id.length<=128&&id===id.trim()&&!id.includes('@')&&!forbidden.has(id);
export const validFolderId=id=>safeId(id)&&!id.startsWith('cat:');
const cleanName=(value,max=100)=>typeof value==='string'?value.trim().slice(0,max):'';
const own=(o,k)=>Object.hasOwn(o,k);
export const defaultVaultId='default';
export const vaultLimit=500;
export const validVaultId=id=>safeId(id)&&id!==defaultVaultId&&!id.startsWith('cat:');
export const validVaultReference=id=>id===defaultVaultId||validVaultId(id);
export function explorerVault(record){return validVaultId(record?.vaultId)?record.vaultId:defaultVaultId;}
export function deskVaults(data){
 const rows=Array.isArray(data?.vaults)?data.vaults:[],seen=new Set();
 const custom=[];
 for(const row of rows){
  const name=cleanName(row?.name);
  if(!name||!validVaultId(row?.id)||seen.has(row.id))continue;
  seen.add(row.id);custom.push({id:row.id,name});
 }
 return [{id:defaultVaultId,name:'میز کار',virtual:true},...custom];
}
function vaultIndex(data){return new Set(deskVaults(data).map(v=>v.id));}
function actualVault(record,ids){
 const id=explorerVault(record);
 return ids.has(id)?id:defaultVaultId;
}
export function createVault(data,id,name){
 const title=cleanName(name),vaults=deskVaults(data).slice(1);
 if(!title||!validVaultId(id)||vaults.length>=vaultLimit||vaults.some(v=>v.id===id))return data;
 return {...data,vaults:[...vaults,{id,name:title}]};
}
export function renameVault(data,id,name){
 const title=cleanName(name),vaults=deskVaults(data).slice(1),selected=vaults.find(v=>v.id===id);
 if(!title||!selected||selected.name===title)return data;
 return {...data,vaults:vaults.map(v=>v===selected?{...v,name:title}:v)};
}
const withoutVault=({vaultId:_vault,...record})=>record;
export function removeVault(data,id){
 const vaults=deskVaults(data).slice(1);
 if(!vaults.some(v=>v.id===id))return data;
 let next={...data,vaults:vaults.filter(v=>v.id!==id)};
 if((data.items||[]).some(i=>i.kind==='note'&&i.vaultId===id))next.items=data.items.map(i=>i.kind==='note'&&i.vaultId===id?withoutVault(i):i);
 if((data.folders||[]).some(f=>f.vaultId===id))next.folders=data.folders.map(f=>f.vaultId===id?withoutVault(f):f);
 const boards=deskBoards(data);
 if(boards.some(b=>b.vaultId===id))next=withDeskBoards(next,boards.map(b=>b.vaultId===id?withoutVault(b):b));
 return next;
}
export function vaultData(data,id){
 const ids=vaultIndex(data),target=ids.has(id)?id:defaultVaultId;
 const items=(data.items||[]).filter(i=>i.kind!=='note'||actualVault(i,ids)===target);
 const boards=deskBoards(data).filter(b=>actualVault(b,ids)===target);
 const folders=deskFolders(data).filter(f=>actualVault(f,ids)===target);
 const next=withDeskBoards({...data,items,folders},boards);
 if(own(data,'explorerLinks')){
  const {get}=catalog(next);
  next.explorerLinks=activeExplorerLinks(next,get);
 }
 if(own(data,'bookmarks'))next.bookmarks=explorerBookmarks(data,target);
 return next;
}
const categoryFolder=id=>'cat:'+id;
function virtualCategory(folderId){
 if(typeof folderId!=='string'||!folderId.startsWith('cat:'))return null;
 const id=folderId.slice(4);
 return safeId(id)?id:null;
}
export function folderTreeValid(rows){
 if(!Array.isArray(rows)||rows.length>folderLimit)return false;
 const byId=new Map();
 for(const row of rows){
  if(!row||!validFolderId(row.id)||typeof row.name!=='string'||!row.name.trim()||row.name.length>100||
     (row.parentId!==null&&!validFolderId(row.parentId))||(own(row,'vaultId')&&!validVaultReference(row.vaultId))||byId.has(row.id))return false;
  byId.set(row.id,row);
 }
 const done=new Set();
 for(const id of byId.keys()){
  let current=id;const seen=new Set();
  while(current!==null&&!done.has(current)){
   if(seen.has(current)||!byId.has(current))return false;
   const row=byId.get(current),parent=byId.get(row.parentId);
   if(row.parentId!==null&&(!parent||explorerVault(parent)!==explorerVault(row)))return false;
   seen.add(current);current=row.parentId;
  }
  for(const key of seen)done.add(key);
 }
 return true;
}
export function deskFolders(data){
 const rows=Array.isArray(data?.folders)?data.folders:[];
 // Imported backups reject cycles. Normalize dangling/cyclic local rows to root
 // defensively so a temporarily invalid navigation graph never hides content.
 const byId=new Map();
 for(const row of rows){
  const name=cleanName(row?.name);
  if(name&&validFolderId(row?.id)&&!byId.has(row.id))byId.set(row.id,{id:row.id,name,parentId:row.parentId??null,...(validVaultReference(row.vaultId)?{vaultId:row.vaultId}:{})});
 }
 const done=new Set();
 for(const id of byId.keys()){
  let current=id,previous=null;
  const seen=new Set();
  while(current!==null&&!done.has(current)){
   if(seen.has(current)||!byId.has(current)){if(previous!==null)byId.get(previous).parentId=null;break;}
   const row=byId.get(current),parent=byId.get(row.parentId);
   if(parent&&explorerVault(parent)!==explorerVault(row))row.parentId=null;
   seen.add(current);previous=current;current=row.parentId;
  }
  for(const key of seen)done.add(key);
 }
 return [...byId.values()];
}
export function entryFolder(item){
 if(!item||item.kind!=='note')return null;
 if(own(item,'folderId'))return validFolderId(item.folderId)?item.folderId:null;
 return safeId(item.cat)?categoryFolder(item.cat):null;
}
export function boardFolder(board){
 return validFolderId(board?.folderId)?board.folderId:null;
}
const canUseParent=(folders,parentId)=>parentId===null||folders.some(f=>f.id===parentId);
export function createFolder(data,{id,name,parentId=null,vaultId}={}){
 const folders=deskFolders(data),title=cleanName(name);
 if(!title||!validFolderId(id)||folders.length>=folderLimit||folders.some(f=>f.id===id)||!canUseParent(folders,parentId))return data;
 const parent=folders.find(f=>f.id===parentId), vault=vaultId??explorerVault(parent);
 if(!vaultIndex(data).has(vault)||(parent&&explorerVault(parent)!==vault))return data;
 return {...data,folders:[...folders,{id,name:title,parentId,...(vault===defaultVaultId?{}:{vaultId:vault})}]};
}
export function renameFolder(data,id,name){
 const folders=deskFolders(data),title=cleanName(name),current=folders.find(f=>f.id===id);
 if(!current||!title||current.name===title)return data;
 return {...data,folders:folders.map(f=>f.id===id?{...f,name:title}:f)};
}
export function moveFolder(data,id,parentId){
 const folders=deskFolders(data),byId=new Map(folders.map(f=>[f.id,f])),folder=byId.get(id);
 if(!folder||folder.parentId===parentId||!canUseParent(folders,parentId))return data;
 if(parentId!==null&&explorerVault(byId.get(parentId))!==explorerVault(folder))return data;
 for(let current=parentId;current!==null;current=byId.get(current)?.parentId??null)if(current===id)return data;
 return {...data,folders:folders.map(f=>f.id===id?{...f,parentId}:f)};
}
export function removeFolder(data,id){
 const folders=deskFolders(data),folder=folders.find(f=>f.id===id);
 if(!folder)return data;
 const nextFolders=folders.filter(f=>f.id!==id).map(f=>f.parentId===id?{...f,parentId:folder.parentId}:f);
 const target=folder.parentId??'';
 let next={...data,folders:nextFolders};
 if((data.items||[]).some(i=>i.kind==='note'&&i.folderId===id))
  next={...next,items:data.items.map(i=>i.kind==='note'&&i.folderId===id?{...i,folderId:target}:i)};
 const boards=deskBoards(data);
 if(boards.some(b=>b.folderId===id))next=withDeskBoards(next,boards.map(b=>b.folderId===id?{...b,folderId:target}:b));
 return next;
}
export function explorerRefKey(ref){
 return ref&&['note','board'].includes(ref.kind)&&safeId(ref.id)?ref.kind+':'+ref.id:'';
}
function catalog(data){
 const notes=(data.items||[]).filter(i=>i.kind==='note'),boards=deskBoards(data);
 const noteIndex=new Map(notes.map(n=>[n.id,n])),boardIndex=new Map(boards.map(b=>[b.id,b]));
 const get=ref=>ref?.kind==='note'?noteIndex.get(ref.id):ref?.kind==='board'?boardIndex.get(ref.id):undefined;
 return {notes,boards,get};
}
export function moveExplorerItems(data,refs,folderId){
 const folders=deskFolders(data),catId=virtualCategory(folderId),{boards,get}=catalog(data);
 if(!Array.isArray(refs)||!refs.length||(!catId&&!canUseParent(folders,folderId))||
    refs.some(ref=>!explorerRefKey(ref)||!get(ref)||(catId&&ref.kind!=='note')))return data;
 const vaults=vaultIndex(data),source=actualVault(get(refs[0]),vaults),destination=folders.find(f=>f.id===folderId);
 if(refs.some(ref=>actualVault(get(ref),vaults)!==source)||(destination&&actualVault(destination,vaults)!==source))return data;
 const notesToMove=new Set(refs.filter(r=>r.kind==='note').map(r=>r.id));
 const boardsToMove=new Set(refs.filter(r=>r.kind==='board').map(r=>r.id));
 const target=folderId??'';
 let next=data;
 if(notesToMove.size){
  let changed=false;
  const items=data.items.map(item=>{
   if(item.kind!=='note'||!notesToMove.has(item.id))return item;
   if(catId){
    if(item.cat===catId&&!own(item,'folderId'))return item;
    const {folderId:_folder,...rest}=item;changed=true;return {...rest,cat:catId};
   }
   if(item.folderId===target)return item;
   changed=true;return {...item,folderId:target};
  });
  if(changed)next={...next,items};
 }
 if(boardsToMove.size){
  const updated=boards.map(b=>boardsToMove.has(b.id)&&b.folderId!==target?{...b,folderId:target}:b);
  if(updated.some((b,i)=>b!==boards[i]))next=withDeskBoards(next,updated);
 }
 return next;
}
export function renameExplorerItem(data,ref,name){
 const {boards,get}=catalog(data),item=get(ref),title=cleanName(name,ref?.kind==='note'?120:100);
 if(!item||!title||item.name===title)return data;
 if(ref.kind==='note')return {...data,items:data.items.map(i=>i.kind==='note'&&i.id===ref.id?{...i,name:title}:i)};
 return withDeskBoards(data,boards.map(b=>b.id===ref.id?{...b,name:title}:b));
}
export function explorerChildren(data,categories=[],parentId=null){
 const folders=deskFolders(data),{notes:allNotes,boards:allBoards}=catalog(data),ids=new Set(folders.map(f=>f.id));
 const notes=allNotes.filter(n=>!n.archived),activeParent=parentId??null;
 const categoryMap=new Map((categories||[]).filter(row=>Array.isArray(row)&&safeId(row[0])).map(row=>[row[0],row]));
 const virtualFolder=(id,info)=>({id:categoryFolder(id),parentId:null,name:info?.[1]||id,color:info?.[2],virtual:true,categoryId:id});
 const virtual=new Map([...categoryMap].map(([id,info])=>[categoryFolder(id),virtualFolder(id,info)]));
 const folderIndex=new Map(folders.map(f=>[f.id,f]));
 const matchVault=(record,id)=>ids.has(id)&&explorerVault(record)===explorerVault(folderIndex.get(id));
 const noteFolder=item=>{
  const target=entryFolder(item),catId=virtualCategory(target);
  if(catId){
   const info=categoryMap.get(catId);
   if(!virtual.has(target))virtual.set(target,virtualFolder(catId,info));
   return target;
  }
  return matchVault(item,target)?target:null;
 };
 const boardParent=item=>{const target=boardFolder(item);return matchVault(item,target)?target:null;};
 const noteChildren=notes.filter(n=>noteFolder(n)===activeParent);
 const folderChildren=folders.filter(f=>f.parentId===activeParent);
 if(activeParent===null)folderChildren.push(...virtual.values());
 return {folders:folderChildren,notes:noteChildren,boards:allBoards.filter(b=>boardParent(b)===activeParent)};
}
export function canonicalExplorerLink(a,b){
 const left=explorerRefKey(a),right=explorerRefKey(b);
 if(!left||!right||left===right||(a.kind==='note'&&b.kind==='note'))return null;
 const ref=value=>({kind:value.kind,id:value.id});
 return left<right?{a:ref(a),b:ref(b)}:{a:ref(b),b:ref(a)};
}
export function explorerLinkKey(link){
 const ordered=canonicalExplorerLink(link?.a,link?.b);
 return ordered?JSON.stringify([explorerRefKey(ordered.a),explorerRefKey(ordered.b)]):'';
}
function activeExplorerLinks(data,get){
 const result=[],keys=new Set();
 for(const raw of Array.isArray(data.explorerLinks)?data.explorerLinks:[]){
  const link=canonicalExplorerLink(raw?.a,raw?.b),key=explorerLinkKey(link);
  if(!link||!get(link.a)||!get(link.b)||keys.has(key))continue;
  keys.add(key);result.push(link);
 }
 return result;
}
export function reconcileExplorerLinks(data){
 if(!own(data,'explorerLinks'))return reconcileExplorerBookmarks(data);
 const {get}=catalog(data),links=activeExplorerLinks(data,get);
 return reconcileExplorerBookmarks(JSON.stringify(links)===JSON.stringify(data.explorerLinks)?data:{...data,explorerLinks:links});
}
function directsNote(source,target){
 return Array.isArray(source?.links)&&source.links.includes(target?.id);
}
export function isExplorerDirectLink(data,a,b){
 const left=explorerRefKey(a),right=explorerRefKey(b),{get}=catalog(data);
 const source=get(a),target=get(b);
 if(!left||!right||left===right||!source||!target)return false;
 if(a.kind==='note'&&b.kind==='note')return directsNote(source,target)||directsNote(target,source);
 const key=explorerLinkKey(canonicalExplorerLink(a,b));
 return Boolean(key&&activeExplorerLinks(data,get).some(l=>explorerLinkKey(l)===key));
}
export function toggleExplorerLink(data,a,b){
 const {get}=catalog(data),aKey=explorerRefKey(a),bKey=explorerRefKey(b),source=get(a),target=get(b);
 if(!aKey||!bKey||aKey===bKey||!source||!target||source.archived||target.archived)return data;
 const vaults=vaultIndex(data);
 if(actualVault(source,vaults)!==actualVault(target,vaults)&&!isExplorerDirectLink(data,a,b))return data;
 if(a.kind==='note'&&b.kind==='note'){
  const unlink=directsNote(source,target)||directsNote(target,source);
  const items=data.items.map(item=>{
   if(item.kind!=='note')return item;
   if(!unlink&&item.id===a.id)return {...item,links:[...(Array.isArray(item.links)?item.links:[]),b.id]};
   if(unlink&&item.id===a.id&&directsNote(item,target))return {...item,links:item.links.filter(id=>id!==b.id)};
   if(unlink&&item.id===b.id&&directsNote(item,source))return {...item,links:item.links.filter(id=>id!==a.id)};
   return item;
  });
  return {...data,items};
 }
 const link=canonicalExplorerLink(a,b);
 if(!link)return data;
 const links=activeExplorerLinks(data,get),key=explorerLinkKey(link);
 if(links.some(l=>explorerLinkKey(l)===key))return {...data,explorerLinks:links.filter(l=>explorerLinkKey(l)!==key)};
 if(links.length>=explorerLinkLimit)return data;
 return {...data,explorerLinks:[...links,link]};
}
export function explorerLinked(data,ref){
 const {notes,boards,get}=catalog(data),current=get(ref),key=explorerRefKey(ref),result=new Map();
 if(!current||current.archived||!key)return [];
 function add(candidate){
  const record=get(candidate),candidateKey=explorerRefKey(candidate);
  if(candidateKey&&candidateKey!==key&&record&&!record.archived)result.set(candidateKey,candidate);
 }
 for(const {a,b} of activeExplorerLinks(data,get)){
  if(explorerRefKey(a)===key)add(b);else if(explorerRefKey(b)===key)add(a);
 }
 if(ref.kind==='note'){
  for(const note of linkedEntries(current,notes))add({kind:'note',id:note.id});
  for(const board of boards)if((board.board?.nodes||[]).some(n=>n.itemId===ref.id))add({kind:'board',id:board.id});
 }else for(const node of current.board?.nodes||[])if(node.itemId)add({kind:'note',id:node.itemId});
 return [...result.values()];
}

export const explorerBookmarkLimit=32000;
function activeBookmarks(data,get){
 const result=[],keys=new Set();
 for(const ref of Array.isArray(data.bookmarks)?data.bookmarks:[]){
  const key=explorerRefKey(ref),record=get(ref);
  if(!key||!record||record.archived||keys.has(key))continue;
  keys.add(key);result.push({kind:ref.kind,id:ref.id});
 }
 return result;
}
export function explorerBookmarks(data,vaultId=defaultVaultId){
 const {get}=catalog(data),ids=vaultIndex(data),selected=ids.has(vaultId)?vaultId:defaultVaultId;
 return activeBookmarks(data,get).filter(ref=>actualVault(get(ref),ids)===selected);
}
export function toggleBookmark(data,ref){
 const key=explorerRefKey(ref),{get}=catalog(data),record=get(ref);
 if(!key||!record||record.archived)return data;
 const bookmarks=activeBookmarks(data,get);
 if(bookmarks.some(row=>explorerRefKey(row)===key))
  return {...data,bookmarks:bookmarks.filter(row=>explorerRefKey(row)!==key)};
 if(bookmarks.length>=explorerBookmarkLimit)return data;
 return {...data,bookmarks:[...bookmarks,{kind:ref.kind,id:ref.id}]};
}
export function reconcileExplorerBookmarks(data){
 if(!own(data,'bookmarks'))return data;
 const bookmarks=activeBookmarks(data,catalog(data).get);
 return JSON.stringify(bookmarks)===JSON.stringify(data.bookmarks)?data:{...data,bookmarks};
}
const foldedName=name=>name.normalize('NFC').trim().toLowerCase();
export function uniqueNoteName(data,vaultId,folderId,base='Untitled'){
 const ids=vaultIndex(data),selected=ids.has(vaultId)?vaultId:defaultVaultId;
 const folderIds=new Set(deskFolders(data).filter(f=>actualVault(f,ids)===selected).map(f=>f.id));
 const validLocation=value=>virtualCategory(value)||folderIds.has(value)?value:null;
 const target=validLocation(folderId);
 const seen=new Set((data.items||[]).filter(i=>i.kind==='note'&&actualVault(i,ids)===selected&&validLocation(entryFolder(i))===target)
  .map(i=>typeof i.name==='string'?foldedName(i.name):''));
 const name=cleanName(base,120)||'Untitled';
 if(!seen.has(foldedName(name)))return name;
 for(let seq=2;;seq++){
  const suffix=' '+seq,candidate=name.slice(0,120-suffix.length).trimEnd()+suffix;
  if(!seen.has(foldedName(candidate)))return candidate;
 }
}
