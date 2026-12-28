import {validDayIconCatalog} from './day-icons.mjs';
import {canonicalExplorerLink,explorerRefKey,explorerLinkKey,explorerLinkLimit,explorerBookmarkLimit,folderTreeValid,validFolderId,explorerVault,validVaultId,validVaultReference,vaultLimit} from './desk-explorer.mjs';
import {deskBoards} from './desk-boards.mjs';
import {headerKeys,headerPositions,viewKeys,isDeskView} from './desk-layout.mjs';
import {MIN_CARD_W,MAX_CARD_W,MIN_CARD_H,MAX_CARD_H,PORT_SIDES} from './canvas-model.mjs';
import {normalizeSwatch,dayColors} from './day-look.mjs';
export const erasePhrase='پاک کردن همه چیز';
export function freshDeskAfterConfirmation(phrase){
 return phrase.trim()===erasePhrase?{items:[],done:{},passes:{},boards:[]}:null;
}
export function changeCategory(data,defaults,id,name,hex){
 const value=normalizeSwatch({name,hex});
 if(!value||!id)return data;
 value.name=value.name.slice(0,24);
 const all=[...defaults.map(c=>data.categoryOverrides?.[c[0]]||c),...(data.categories||[])];
 if(all.some(c=>c[0]!==id&&c[1].trim()===value.name))return data;
 const row=[id,value.name.slice(0,24),value.hex];
 if(defaults.some(c=>c[0]===id))return {...data,categoryOverrides:{...data.categoryOverrides,[id]:row}};
 const rows=data.categories||[];
 return {...data,categories:rows.some(c=>c[0]===id)?rows.map(c=>c[0]===id?row:c):[...rows,row]};
}
export function changeSwatch(data,id,name,hex){
 const value=normalizeSwatch({name,hex});
 if(!value||!id||Object.hasOwn(dayColors,id))return data;
 return {...data,dayPalette:{...data.dayPalette,[id]:value},dayLooks:Object.fromEntries(Object.entries(data.dayLooks||{}).map(([k,look])=>[k,look.color===id?{...look,swatch:value}:look]))};
}

export const restorePhrase='بازیابی پشتیبان';
export const backupMaxBytes=12*1024*1024;
const dangerous=new Set(['__proto__','constructor','prototype']);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;
const fields=(v,allowed)=>obj(v)&&Object.keys(v).every(k=>allowed.includes(k));
const str=(v,max=120)=>typeof v==='string'&&v.length<=max;
const label=(v,max)=>str(v,max)&&Boolean(v.trim());
const id=v=>label(v,128)&&!dangerous.has(v)&&!v.includes('@');
const hex=v=>typeof v==='string'&&/^#[a-f\d]{6}$/i.test(v);
const day=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&(() => {const t=new Date(v+'T00:00:00Z');return Number.isFinite(+t)&&t.toISOString().slice(0,10)===v})();
const timestamp=v=>str(v,32)&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(v)&&Number.isFinite(Date.parse(v));
const opt=(v,check)=>v===undefined||check(v);
const flag=v=>typeof v==='boolean';
const list=(v,check,cap=30000)=>Array.isArray(v)&&v.length<=cap&&v.every(check);
const map=(v,check,cap=100000)=>obj(v)&&Object.keys(v).length<=cap&&Object.entries(v).every(([k,x])=>!dangerous.has(k)&&check(k,x));
const unique=(v,key)=>new Set(v.map(key)).size===v.length;
const repeatKinds=['none','daily','weekly','monthly','bimonthly','yearly'];
const validScheduledDays=(value,item)=>list(value,day)&&value.length>0&&unique(value,d=>d)&&
 ((item.kind==='task'&&item.repeat&&item.repeat!=='none')||(value.includes(item.day)&&value.every(d=>d>=item.day)));
const itemFields=['id','day','name','kind','cat','time','body','repeat','repeatCalendar','repeatUntil','weekdays','monthMode','monthOrdinal','scheduledDays','skippedDays','carryForward','document','archived','demo','links','folderId','vaultId'];
const isItem=v=>fields(v,itemFields)&&id(v.id)&&day(v.day)&&label(v.name,120)&&['task','note'].includes(v.kind)&&
 opt(v.cat,x=>x===''||id(x))&&opt(v.time,x=>x===''||typeof x==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(x))&&opt(v.body,x=>str(x,500000))&&
 opt(v.repeat,x=>repeatKinds.includes(x))&&opt(v.repeatUntil,x=>x===''||day(x))&&opt(v.weekdays,x=>list(x,n=>Number.isInteger(n)&&n>=0&&n<=6,7))&&
 opt(v.repeatCalendar,x=>['gregory','persian'].includes(x))&&opt(v.monthMode,x=>['date','nth','all'].includes(x))&&opt(v.monthOrdinal,x=>[-1,1,2,3,4].includes(x))&&
 opt(v.carryForward,x=>flag(x)&&(!x||(v.kind==='task'&&(!v.repeat||v.repeat==='none')&&!v.scheduledDays?.length&&!v.skippedDays?.length)))&&
 opt(v.scheduledDays,x=>validScheduledDays(x,v))&&opt(v.skippedDays,x=>list(x,day))&&opt(v.document,flag)&&opt(v.archived,flag)&&opt(v.demo,flag)&&opt(v.links,x=>list(x,id))&&opt(v.folderId,x=>v.kind==='note'&&(x===''||validFolderId(x)))&&opt(v.vaultId,x=>v.kind==='note'&&validVaultReference(x));
const category=v=>Array.isArray(v)&&v.length===3&&id(v[0])&&label(v[1],32)&&hex(v[2]);
const swatch=v=>fields(v,['name','hex'])&&label(v.name,32)&&hex(v.hex);
const look=v=>fields(v,['color','mode','label','icon','topicId','swatch'])&&id(v.color)&&['border','fill'].includes(v.mode)&&opt(v.label,x=>str(x,40))&&
 opt(v.icon,x=>str(x,64))&&opt(v.topicId,id)&&opt(v.swatch,swatch)&&(Object.hasOwn(dayColors,v.color)||swatch(v.swatch));
const statusKey=v=>{const [key,date,extra]=v.split('@');return extra===undefined&&id(key)&&day(date)};
const passStatus=v=>fields(v,['reason','at'])&&label(v.reason,240)&&opt(v.at,timestamp);
const coordinate=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<=100000;
const https=v=>str(v,16384)&&(()=>{try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false}})();
const node=v=>fields(v,['id','itemId','name','body','imageUrl','x','y','color','type','width','height'])&&id(v.id)&&coordinate(v.x)&&coordinate(v.y)&&
 opt(v.name,x=>str(x,120))&&opt(v.itemId,id)&&(id(v.itemId)||label(v.name,120)||v.type==='blank')&&opt(v.body,x=>str(x,4000))&&opt(v.imageUrl,https)&&opt(v.color,hex)&&opt(v.type,x=>x==='blank')&&opt(v.width,x=>typeof x==='number'&&x>=MIN_CARD_W&&x<=MAX_CARD_W)&&opt(v.height,x=>typeof x==='number'&&x>=MIN_CARD_H&&x<=MAX_CARD_H);
const edge=v=>fields(v,['id','from','to','label','fromSide','toSide'])&&id(v.id)&&id(v.from)&&id(v.to)&&opt(v.label,x=>str(x,90))&&opt(v.fromSide,x=>PORT_SIDES.includes(x))&&opt(v.toSide,x=>PORT_SIDES.includes(x));
function board(v){
 if(!fields(v,['nodes','edges'])||!list(v.nodes,node)||!list(v.edges,edge)||!unique(v.nodes,n=>n.id)||!unique(v.edges,e=>e.id))return false;
 const ids=new Set(v.nodes.map(n=>n.id));
 return v.edges.every(e=>ids.has(e.from)&&ids.has(e.to));
}
const boardRecord=v=>fields(v,['id','name','board','folderId','vaultId'])&&id(v.id)&&label(v.name,100)&&board(v.board)&&opt(v.folderId,x=>x===''||validFolderId(x))&&opt(v.vaultId,validVaultReference);
const viewFlags=['hideMonthTitles','hideYearTitles','hideAnnualChecklist','hideAnnualHover','disableAnnualHoverPage'];
const isLayout=v=>fields(v,['visible','side','annual','header','views'])&&opt(v.views,x=>fields(x,viewKeys)&&Object.keys(x).every(k=>isDeskView(k,x[k])))&&opt(v.header,x=>fields(x,[...headerKeys,'position','collapsed'])&&opt(x.collapsed,flag)&&headerKeys.every(k=>flag(x[k]))&&opt(x.position,p=>headerPositions.includes(p)))&&fields(v.visible,['calendar','focus','annual'])&&['calendar','focus','annual'].every(k=>flag(v.visible[k]))&&Object.values(v.visible).some(Boolean)&&['calendar-right','calendar-left'].includes(v.side)&&['above','below'].includes(v.annual);
export const defaultThemeColor='#00dc64';
const explorerRef=v=>fields(v,['kind','id'])&&['note','board'].includes(v.kind)&&id(v.id);
function validExplorerLinks(links,data){
 if(!list(links,l=>fields(l,['a','b'])&&explorerRef(l.a)&&explorerRef(l.b)&&explorerLinkKey(l),explorerLinkLimit)||!unique(links,explorerLinkKey))return false;
 const notes=new Set(data.items.filter(i=>i.kind==='note').map(i=>i.id)),boards=new Set(deskBoards(data).map(i=>i.id));
 const known=ref=>(ref.kind==='note'?notes:boards).has(ref.id);
 return links.every(l=>known(l.a)&&known(l.b));
}
const dataFields=['language','themeColor','items','done','passes','boards','board','categories','categoryOverrides','dayLooks','dayPalette','customDayIcons','dayCategories','layout','folders','explorerLinks','vaults','bookmarks',...viewFlags];
function validBookmarks(bookmarks,data){
 if(!list(bookmarks,ref=>explorerRef(ref)&&explorerRefKey(ref),explorerBookmarkLimit)||!unique(bookmarks,explorerRefKey))return false;
 const notes=new Set(data.items.filter(i=>i.kind==='note'&&!i.archived).map(i=>i.id)),boards=new Set(deskBoards(data).map(i=>i.id));
 return bookmarks.every(ref=>(ref.kind==='note'?notes:boards).has(ref.id));
}
const validVault=v=>fields(v,['id','name'])&&validVaultId(v.id)&&label(v.name,100);
function validateVaultMembership(data){
 const vaultIds=new Set(['default',...(data.vaults||[]).map(v=>v.id)]);
 const folders=new Map((data.folders||[]).map(f=>[f.id,f]));
 const rows=[...folders.values(),...data.items,...deskBoards(data)];
 return rows.every(row=>vaultIds.has(explorerVault(row))&&(!row.folderId||!folders.has(row.folderId)||explorerVault(row)===explorerVault(folders.get(row.folderId))));
}
export function isBackupData(v){
 return fields(v,dataFields)&&opt(v.customDayIcons,validDayIconCatalog)&&list(v.items,isItem)&&unique(v.items,i=>i.id)&&map(v.done,(k,x)=>statusKey(k)&&flag(x))&&
 opt(v.passes,x=>map(x,(k,p)=>statusKey(k)&&passStatus(p)))&&opt(v.board,board)&&opt(v.boards,x=>list(x,boardRecord,2000)&&unique(x,b=>b.id))&&
 opt(v.categories,x=>list(x,category,3000)&&unique(x,c=>c[0]))&&opt(v.categoryOverrides,x=>map(x,(k,c)=>category(c)&&k===c[0],3000))&&
 opt(v.dayLooks,x=>map(x,(k,l)=>day(k)&&look(l)))&&opt(v.dayPalette,x=>map(x,(k,c)=>id(k)&&!Object.hasOwn(dayColors,k)&&swatch(c),3000))&&
 opt(v.dayCategories,x=>map(x,(k,c)=>day(k)&&(c===''||id(c))))&&opt(v.layout,isLayout)&&opt(v.folders,x=>Array.isArray(x)&&x.every(row=>fields(row,['id','name','parentId','vaultId']))&&folderTreeValid(x))&&opt(v.vaults,x=>list(x,validVault,vaultLimit)&&unique(x,v=>v.id))&&validateVaultMembership(v)&&opt(v.explorerLinks,x=>validExplorerLinks(x,v))&&opt(v.bookmarks,x=>validBookmarks(x,v))&&opt(v.themeColor,hex)&&opt(v.language,x=>x==='fa'||x==='en')&&viewFlags.every(k=>opt(v[k],flag));
}
export function serializeDeskBackup(data,exportedAt=new Date().toISOString()){
 return JSON.stringify({version:1,exportedAt,data},null,2);
}
const invalidBackup=(code,message)=>Object.assign(new Error(message),{code});
export function parseDeskBackup(raw){
 if(typeof raw!=='string'||raw.length>backupMaxBytes||new TextEncoder().encode(raw).byteLength>backupMaxBytes)throw invalidBackup('size','حجم فایل پشتیبان بیش از حد مجاز است.');
 let v;
 try{v=JSON.parse(raw.replace(/^\uFEFF/,''),(k,x)=>{if(dangerous.has(k))throw new Error();return x})}
 catch{throw invalidBackup('json','این فایل JSON معتبر یا امن نیست.');}
 if(!fields(v,['version','exportedAt','data'])||v.version!==1)throw invalidBackup('version','نسخهٔ این فایل پشتیبان پشتیبانی نمی‌شود.');
 if(!timestamp(v.exportedAt)||!isBackupData(v.data))throw invalidBackup('schema','ساختار داده‌های فایل پشتیبان معتبر نیست.');
 const items=v.data.items.map(item=>item.scheduledDays?{...item,scheduledDays:[...item.scheduledDays].sort()}:item);
 const explorerLinks=v.data.explorerLinks?.map(({a,b})=>canonicalExplorerLink(a,b));
 return {exportedAt:v.exportedAt,data:{...v.data,items,...(explorerLinks?{explorerLinks}:{})}};
}


