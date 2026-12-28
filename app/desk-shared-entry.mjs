import {explicitDays,scheduleItemOnDays} from './dates.mjs';

const recurring=item=>item.kind==='task'&&item.repeat&&item.repeat!=='none';
const identity=item=>JSON.stringify([item.name?.trim(),item.body??'',item.kind,Boolean(item.document),item.cat??'',item.time??'',Boolean(item.archived),Boolean(item.demo),item.vaultId||'default',Object.hasOwn(item,'folderId')?item.folderId:null]);

/** Creating identical content on new dates extends an unambiguous original.
 * Existing separate entries with overlapping dates or different content remain distinct. */
export function addOrScheduleEntry(items,draft){
 if(!draft||draft.carryForward===true||recurring(draft))return {items:[...items,draft],item:draft};
 const matches=items.filter(item=>item.carryForward!==true&&!recurring(item)&&identity(item)===identity(draft));
 if(matches.length!==1)return {items:[...items,draft],item:draft};
 const source=matches[0];
 let item=scheduleItemOnDays(source,explicitDays(draft));
 const links=[...new Set([...(source.links||[]),...(draft.links||[])])].filter(id=>id!==source.id&&id!==draft.id);
 if(links.length!==(source.links||[]).length)item={...item,links};
 return {item,items:item===source?items:items.map(x=>x.id===source.id?item:x)};
}
