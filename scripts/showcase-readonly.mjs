export function buildReadOnly(staged){
 const insert=(source,anchor,replacement)=>{if(!source.includes(anchor))throw Error('Read-only staging anchor missing: '+anchor);return source.replace(anchor,replacement);};
 staged('app/page.jsx',s=>{
  s=insert(s,"const [focusMode,setFocusMode]", "const [demoItem,setDemoItem]=useState(null);\n const [focusMode,setFocusMode]");
  for(const name of ['persistDesk(next,replace=false)','save(next,{silentUndo=false,historyKind,recordHistory=true,noticeKind}={})','startDeskLayout()','openSettings()','openNoteMetadata(item)','startSelection()','openPass(days,one,onStage)']){
   const head='function '+name+'{';s=insert(s,head,head+'return false;');
  }
  s=insert(s,'requestedVault=null){setNoteOptions(false);','requestedVault=null){return;setNoteOptions(false);');
  s=insert(s,'function openEdit(item){','function openEdit(item){if(item){if(item.kind==="note"&&!item.archived)openReader(item);else setDemoItem(item);}return;');
  s=insert(s,'{routeReady&&<DeskHeader','{demoItem&&<EntryReader item={demoItem} items={data.items} onOpen={openReader} onClose={()=>setDemoItem(null)}/>}{routeReady&&<DeskHeader');
  const begin=s.indexOf('<InlineNote key={reader.id}'),end=s.indexOf('/>',begin);
  if(begin<0||end<0)throw Error('Read-only note view anchor missing');
  s=s.slice(0,begin)+'<EntryReader item={reader} items={data.items} onOpen={openReader} onClose={()=>movePage("bank")} inline/>'+s.slice(end+2);
  return s.replace(/^[ \t]*\{id:'(?:create-[^']+|settings)',.*\r?\n/gm,'');
 });
 staged('app/Canvas.jsx',s=>{
  for(const marker of ['function commit(next,operation="silent"){','function stepHistory(redo){','function startResize(e,n){','function startMove(e,n){']){
   if(s.includes(marker))s=s.replace(marker,marker+'return;');
  }
  return s;
 });
}
export const readOnlyCss=`
.explorerToolbar>button:nth-child(-n+3),.explorerVaultActions,.explorerContext,.explorerSelection,.explorerActionDialog,.headerSettings,.headerCreate,.createMenu,.focusSelect,.passAction,.entryEditShortcut,.canvasAddTools,.canvasCardActions,.canvasGroupTools,.canvasResize,.canvasGrip,.canvasForm,.canvasMessage,.canvasEdgeLabel button,.workspace input[type="checkbox"],.historyActions>button[aria-keyshortcuts],.historyActions>button[aria-pressed],.boardCard button:not(.boardOpen),button[aria-label*="Delete"],button[aria-label*="Rename"],button[aria-label*="Create"],button[aria-label*="حذف"],button[aria-label*="افزودن"],button[aria-label*="تغییر نام"]{display:none!important}
`;