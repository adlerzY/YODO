import {anchor,entries,boards,categories} from '../docs/demo/fixture.mjs';
function shift(day,today){
 const ms=Date.parse(today)-Date.parse(anchor)+Date.parse(day);
 return new Date(ms).toISOString().slice(0,10);
}
export function showcaseSeed(today,language){
 const items=entries.map(e=>({id:e.id,day:shift(e.day,today),name:e.title[language],body:e.body[language],kind:e.kind,demo:true,cat:'sample-'+e.cat,time:'',repeat:'none',...(e.archive?{archived:true}:{})}));
 const done=Object.fromEntries(entries.filter(x=>x.status==='done').map(x=>[x.id+'@'+shift(x.day,today),true]));
 return {language,items,done,passes:{},categories:Object.entries(categories).map(([id,c])=>['sample-'+id,c[language],c.color]),
  boards:boards.map(b=>({id:b.id,name:b.title[language],board:{nodes:b.nodes.map(n=>({id:n.id,itemId:n.id,x:n.x*10,y:n.y*5})),edges:b.edges.map(([from,to],i)=>({id:'edge-'+i,from,to}))}}))};
}
// Remove only pristine fixture records. Retain anything renamed, rescheduled
// beyond the original pattern, linked from user content, or otherwise edited.
export function withoutShowcaseSamples(data){
 const refs=new Set((data.items||[]).flatMap(i=>i.links||[]));
 const linkedBoards=new Set();
 for(const link of data.explorerLinks||[])for(const ref of [link.a,link.b])if(ref.kind==='note')refs.add(ref.id);else linkedBoards.add(ref.id);
 const seedLanguages=['en','fa'];
 const same=(a,b)=>{if(!a||!b)return a===b;return Object.keys(a).length===Object.keys(b).length&&Object.keys(a).every(k=>JSON.stringify(a[k])===JSON.stringify(b[k]));};
 const seedDays=(data.items||[]).filter(i=>i.demo===true).flatMap(item=>{
  const fixture=entries.find(x=>x.id===item.id),ms=Date.parse(item.day)-Date.parse(fixture?.day)+Date.parse(anchor);
  return Number.isFinite(ms)?[new Date(ms).toISOString().slice(0,10)]:[];
 });
 const baseline=seedDays[0];
 if(!baseline)return data;
 const candidates=seedLanguages.map(lang=>showcaseSeed(baseline,lang));
 const cleanBoards=(data.boards||[]).filter(b=>!linkedBoards.has(b.id)&&candidates.some(c=>c.boards.some(e=>same(b,e))));
 for(const b of (data.boards||[]).filter(b=>!cleanBoards.includes(b)))for(const node of b.board.nodes||[])if(node.itemId)refs.add(node.itemId);
 const removeIds=new Set((data.items||[]).filter(item=>{
  if(item.demo!==true||refs.has(item.id)||Object.keys(data.passes||{}).some(k=>k.startsWith(item.id+'@')))return false;
  const state=Object.entries(data.done||{}).filter(([k])=>k.startsWith(item.id+'@'));
  return candidates.some(c=>c.items.some(e=>same(item,e))&&JSON.stringify(state)===JSON.stringify(Object.entries(c.done).filter(([k])=>k.startsWith(item.id+'@'))));
 }).map(x=>x.id));
 if(!removeIds.size&&!cleanBoards.length)return data;
 return {...data,items:data.items.filter(i=>!removeIds.has(i.id)),boards:(data.boards||[]).filter(b=>!cleanBoards.includes(b)),
  done:Object.fromEntries(Object.entries(data.done||{}).filter(([id])=>!removeIds.has(id.split('@')[0])))};
}
