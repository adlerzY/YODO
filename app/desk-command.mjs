export const normalizeCommand = value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[يى]/g,'ی').replace(/ك/g,'ک').replace(/[\u064B-\u065F]/g,'').replace(/[\u200B-\u200D_]/g,' ').replace(/\s+/g,' ').trim();
export function commandMatches({commands=[],items=[],query='',limit=35}){
 const term=normalizeCommand(query),parts=term.split(' ').filter(Boolean);
 const result=[];
 for(const c of commands){const label=normalizeCommand(c.label),hay=normalizeCommand([c.label,...(Array.isArray(c.keywords)?c.keywords:[c.keywords])].join(' '));if(parts.every(x=>hay.includes(x)))result.push({...c,key:'command:'+c.id,type:'command',rank:label.startsWith(term)?0:2});}
 for(const item of items){if(item.archived||!['task','note','doc'].includes(item.kind))continue;const label=normalizeCommand(item.name??item.title),hay=normalizeCommand([label,item.body,item.kind,item.kind==='task'?'کار تسک':'یادداشت سند'].join(' '));if(parts.every(x=>hay.includes(x)))result.push({item,key:'item:'+item.id,label:item.name??item.title,type:'item',rank:!term||label.startsWith(term)?1:3});}
 return result.sort((a,b)=>a.rank-b.rank).slice(0,limit);
}
