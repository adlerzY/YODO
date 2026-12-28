import {normalize,dateSummary} from './search-groups.mjs';
import {explicitDays} from './dates.mjs';

export function groupCatalog(programs,locale){
 const index=new Map();
 for(const program of programs){
  const i=program.item;
  // A recurring program has its own schedule. Only equivalent separate entries share a display row.
  const key=(i.carryForward===true||i.repeat&&i.repeat!=='none'||i.scheduledDays?.length>1)?JSON.stringify(['series',i.id]):JSON.stringify(['entries',normalize(i.name),(i.body||'').trim(),i.kind,!!i.document,i.cat||'',i.time||'']);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(program);
 }
 return [...index].map(([id,list])=>{
  const programs=list.slice().sort((a,b)=>a.item.day.localeCompare(b.item.day)||a.id.localeCompare(b.id));
  const occurrences=programs.flatMap(p=>p.occurrences);
  const items=programs.map(p=>p.item);
  const displayDates=items.flatMap(item=>explicitDays(item).map(day=>({item,day}))).sort((a,b)=>a.day.localeCompare(b.day)||String(a.item.id).localeCompare(String(b.item.id)));
  const dayCount=new Set(displayDates.map(row=>row.day)).size;
  return {id,item:items[0],programs,occurrences,displayDates,dayCount,summary:dateSummary(items,locale).replace("Scattered dates","Variable dates").replace('تاریخ‌های پراکنده','روزهای متغیر')};
 });
}