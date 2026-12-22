const sections=new Set(['desk','bank','board','archive']);
const validDay=x=>typeof x==='string'&&x>='0002-01-01'&&x<='9997-12-31'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const clean=x=>typeof x==='string'&&x.length>0&&x.length<=512?x:null;
export function parseDeskRoute(hash){
 if(typeof hash!=='string'||!hash.startsWith('#/'))return null;
 const [path,query='']=hash.slice(2).split('?'),parts=path.split('/'),section=parts[0];
 if(!sections.has(section)||parts.length>3||parts.length>1&&(!parts[1]||section==='desk'))return null;
 const p=new URLSearchParams(query),vault=clean(p.get('vault'))||'default',folder=clean(p.get('folder'))||'all';
 const kind=parts[1]||null;let id=null;
 try{id=clean(parts[2]&&decodeURIComponent(parts[2]))}catch{return null}
 if(section==='desk'){const day=p.get('day');return {tab:'desk',vault,folder:'all',...(validDay(day)?{day}:{})}}
 if(!kind)return {tab:section,vault,folder};
 if(kind==='new'&&(parts.length===2||parts.length===3&&id))return {tab:section,vault,folder,launcher:true,...(id?{launcherId:id}:{})};
 if(kind==='folder'&&id&&['bank','board'].includes(section))return {tab:section,vault,folder:id};
 if(kind==='note'&&id&&section==='bank')return {tab:section,vault,folder,note:id};
 if(kind==='canvas'&&id&&section==='board')return {tab:section,vault,folder,board:id};
 return null;
}
export function formatDeskRoute({tab='desk',vault='default',folder='all',note,board,launcher,day}={}){
 if(!sections.has(tab))tab='desk';let path='#/'+tab;const p=new URLSearchParams();
 if(tab!=='desk'){
  if(launcher)path+='/new'+(typeof launcher==='string'?'/'+encodeURIComponent(launcher):'');
  else if(tab==='bank'&&note)path+='/note/'+encodeURIComponent(note);
  else if(tab==='board'&&board)path+='/canvas/'+encodeURIComponent(board);
  else if(['bank','board'].includes(tab)&&folder&&folder!=='all')path+='/folder/'+encodeURIComponent(folder);
  if(folder&&folder!=='all'&&(launcher||note||board))p.set('folder',folder);
  if(vault&&vault!=='default')p.set('vault',vault);
 }
 if(tab==='desk'&&validDay(day))p.set('day',day);
 const query=p.toString();return path+(query?'?'+query:'');
}
