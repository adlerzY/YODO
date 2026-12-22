import {anchor,entries,boards,categories} from './sample-fixture.mjs';
function shift(day,today){
 const ms=Date.parse(today)-Date.parse(anchor)+Date.parse(day);
 return new Date(ms).toISOString().slice(0,10);
}
export function showcaseSeed(today,language){
 const items=entries.map(e=>({id:e.id,day:shift(e.day,today),name:e.title[language],body:e.body[language],kind:e.kind,cat:'sample-'+e.cat,time:'',repeat:'none',...(e.archive?{archived:true}:{})}));
 const done=Object.fromEntries(entries.filter(x=>x.status==='done').map(x=>[x.id+'@'+shift(x.day,today),true]));
 return {language,items,done,passes:{},categories:Object.entries(categories).map(([id,c])=>['sample-'+id,c[language],c.color]),
  boards:boards.map(b=>({id:b.id,name:b.title[language],board:{nodes:b.nodes.map(n=>({id:n.id,itemId:n.id,x:n.x*10,y:n.y*5})),edges:b.edges.map(([from,to],i)=>({id:'edge-'+i,from,to}))}}))};
}