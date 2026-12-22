export const entryKind=(i,lang='fa')=>lang==='en'?(i?.kind==='note'?(i.document?'Document':'Note'):'Task'):(i?.kind==='note'?(i.document?'سند جامع':'یادداشت'):'کار');
export function linkedEntries(item,items){
 const chosen=new Set(Array.isArray(item?.links)?item.links:[]);
 return items.filter(target=>target.id!==item?.id&&!target.archived&&
  (chosen.has(target.id)||(item?.id!=null&&Array.isArray(target.links)&&target.links.includes(item.id))));
}
export function normalizeEntryLinks(ids,items,self){
 const allowed=new Set(items.filter(i=>i.id!==self&&!i.archived).map(i=>i.id));
 return [...new Set(Array.isArray(ids)?ids:[])].filter(id=>allowed.has(id));
}
