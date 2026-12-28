import {add,applies,date,gregorianTitle,explicitDays,fa,title,weekday} from './dates.mjs';
import {normalizeCommand} from './desk-command.mjs';

export const normalize=s=>String(s??'').toLowerCase().replaceAll('ي','ی').replaceAll('ك','ک').replaceAll('‌',' ').replace(/\s+/g,' ').trim();
const weekdays=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const ruleLabels={daily:'هر روز',weekly:'هفتگی',monthly:'ماهانه',bimonthly:'دوماهه',yearly:'سالانه'};
export function searchGroups(items, query){
 const q=normalize(query);if(!q)return [];
 const groups=new Map();
 for(const item of items){
  if(!normalize(item.name+' '+(item.body||'')).includes(q))continue;
  const recurrence=item.carryForward===true||item.repeat&&item.repeat!=='none';
  const key=recurrence?item.id:JSON.stringify([normalize(item.name),(item.body||'').trim(),item.kind,!!item.document,item.cat,item.time||'',!!item.archived]);
  const list=groups.get(key)||[];list.push(item);groups.set(key,list);
 }
 return [...groups].map(([key,list])=>({key,list:list.sort((a,b)=>a.day.localeCompare(b.day)||a.id.localeCompare(b.id))})).sort((a,b)=>b.list.at(-1).day.localeCompare(a.list.at(-1).day)||a.list[0].name.localeCompare(b.list[0].name,'fa'));
}
export function dateSummary(list,locale){
 const days=[...new Set(list.flatMap(item=>[item.day,...explicitDays(item)]).filter(Boolean))].sort();
 const x=list[0],start=days[0],end=days.at(-1),n=days.length;
 if(!n)return '';
 if(list.length===1&&x.carryForward===true)return (locale==='en'||locale?.lang==='en')?'Until completed · '+(locale?.title||gregorianTitle)(start):'تا انجام شدن · '+title(start);
 if(locale==='en'||locale?.lang==='en'){
  const enTitle=locale?.title||gregorianTitle, enFa=locale?.fa||((n)=>String(n)), weekdays=locale?.weekdays||['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
  if(list.length===1&&x.repeat&&x.repeat!=='none'){
   const anchor=x.day||start;
   const selection=x.weekdays?.length?x.weekdays:[weekday(anchor)];
   const label=x.repeat==='weekly'?selection.slice().sort((a,b)=>(a+6)%7-(b+6)%7).map(d=>weekdays[d]).join(' and '):({daily:'Daily',monthly:'Monthly',bimonthly:'Every two months',yearly:'Yearly'})[x.repeat];
   const extras=explicitDays(x).length;
   return label+' · From '+enTitle(anchor)+(x.repeatUntil?' to '+enTitle(x.repeatUntil):'')+(extras?' · '+enFa(extras)+' extra '+(extras===1?'date':'dates'):'');
  }
  if(n===1)return enTitle(start);
  const all=step=>days.slice(1).every((d,i)=>d===add(days[i],step));
  const span='From '+enTitle(start)+' to '+enTitle(end);
  if(all(1))return span+' · '+enFa(n)+' consecutive days';
  if(n>=3&&all(7))return weekdays[weekday(start)]+'s · '+span;
  if(n<=3)return days.map(enTitle).join(', ');
  return 'Scattered dates · '+enFa(n)+' days · '+span;
 }

 if(list.length===1&&x.repeat&&x.repeat!=='none'){
  const anchor=x.day||start;
  const selection=x.weekdays?.length?x.weekdays:[weekday(anchor)];
  const label=x.repeat==='weekly'?selection.slice().sort((a,b)=>a-b).map(d=>weekdays[d]).join(' و '):ruleLabels[x.repeat];
  const ending=x.repeatUntil?' تا '+title(x.repeatUntil):'';
  const extras=explicitDays(x).length;
  return label+' · از '+title(anchor)+ending+(extras?' · '+fa(extras)+' تاریخ اضافه':'');
 }
 if(n===1)return title(start);
 const all=(step)=>days.slice(1).every((d,i)=>d===add(days[i],step));
 const span='از '+title(start)+' تا '+title(end);
 if(all(1))return span+' · '+fa(n)+' روز پشت‌سرهم';
 if(n>=3&&all(7))return weekdays[weekday(start)]+'‌ها · '+span;
 if(n<=3)return days.map(title).join('، ');
 return 'تاریخ‌های پراکنده · '+fa(n)+' روز · '+span;
}

const scopePriority=(item,scope)=>scope==='archive'?Number(!item.archived):item.archived?2:
 scope==='bank'?Number(!['note','doc'].includes(item.kind)):scope==='board'?Number(item.kind!=='board'):Number(item.kind==='board');

export function unifiedSearchGroups({items=[],boards=[],query='',scope='desk'}={}){
 const q=normalizeCommand(query);
 if(!q)return [];
 const dateTerm=q.split(' ').find(token=>/^\d{4}-\d{2}-\d{2}$/.test(token)&&Number.isFinite(+date(token))&&date(token).toISOString().slice(0,10)===token);
 const term=q.split(' ').filter(token=>token!==dateTerm).join(' ');
 const tokens=term.split(' ').filter(Boolean);
 const result=new Map();
 for(const item of [...items,...boards.map(board=>({id:board.id,name:board.name,kind:'board'}))]){
  if(!['task','note','doc','board'].includes(item.kind))continue;
  const name=String(item.name??item.title??'');
  const label=normalizeCommand(name);
  if(!label)continue;
  if(dateTerm&&(!item.day||!applies(item,dateTerm)))continue;
  const text=normalizeCommand(item.body);
  if(!tokens.every(token=>label.includes(token)||text.includes(token)))continue;
  const rank=!term||label===term?0:label.startsWith(term)?1:label.includes(term)?2:tokens.every(token=>label.includes(token))?3:4;
  const priority=scopePriority(item,scope);
  const key=label;
  const group=result.get(key)||{key,rows:[]};
  const days=dateTerm?[dateTerm]:[...new Set([item.day,...explicitDays(item)].filter(day=>day&&applies(item,day)))].sort();
  group.rows.push({item,name,day:dateTerm||item.day,days:days.length?days:item.day?[item.day]:[],matchedDate:dateTerm,rank,priority});
  result.set(key,group);
 }
 const compare=(a,b)=>a.rank-b.rank||a.priority-b.priority||(b.day||'').localeCompare(a.day||'')||String(a.item.id).localeCompare(String(b.item.id));
 return [...result.values()].map(group=>({...group,rows:group.rows.sort(compare)})).sort((a,b)=>compare(a.rows[0],b.rows[0])||a.key.localeCompare(b.key));
}
