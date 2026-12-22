// Empty workspace tabs are view state only, never persisted as content.
export function normalizeWorkspaceTabs(value){
 if(!Array.isArray(value))return [];
 const seen=new Set(),out=[];
 for(const raw of value){
  if(!raw||!['note','board','new'].includes(raw.kind)||typeof raw.id!=='string'||!raw.id||raw.id.length>512)continue;
  const key=raw.kind+':'+raw.id;if(seen.has(key))continue;seen.add(key);
  out.push(raw.kind==='new'?{kind:'new',id:raw.id,section:['bank','board','archive'].includes(raw.section)?raw.section:'bank',folder:typeof raw.folder==='string'&&raw.folder!=='all'?raw.folder:null,vault:typeof raw.vault==='string'&&raw.vault?raw.vault:'default'}:{kind:raw.kind,id:raw.id});
 }
 return out;
}
export function insertWorkspaceTab(list,ref,replaceId=null){
 const exists=list.some(r=>r.kind===ref.kind&&r.id===ref.id);
 if(!replaceId)return exists?list:[...list,ref];
 const at=list.findIndex(r=>r.kind==='new'&&r.id===replaceId);
 if(at<0)return exists?list:[...list,ref];
 if(exists)return list.filter((_,i)=>i!==at);
 return list.map((r,i)=>i===at?ref:r);
}

export function previousWorkspaceTab(tabs,closing,recent){
 const same=(a,b)=>a.kind===b.kind&&a.id===b.id;
 const index=tabs.findIndex(tab=>same(tab,closing));
 if(index<0)return null;
 for(const ref of recent){
  if(same(ref,closing))continue;
  const match=tabs.find(tab=>same(tab,ref));
  if(match)return match;
 }
 return tabs[index-1]||tabs[index+1]||null;
}
