export const emptyBoard=()=>({nodes:[],edges:[]});
export function deskBoards(data){
 if(Array.isArray(data?.boards))return data.boards;
 const old=data?.board;
 return old&&(old.nodes?.length||old.edges?.length)?[{id:'legacy-board',name:data.language==='en'?'Previous canvas':'بوم قبلی',board:old}]:[];
}
export function withDeskBoards(data,boards){
 const {board,...next}=data;
 return {...next,boards};
}
export function createDeskBoard(data,name,id){
 const title=String(name??'').trim().slice(0,100);
 if(!title||!id||deskBoards(data).some(b=>b.id===id))return data;
 return withDeskBoards(data,[...deskBoards(data),{id,name:title,board:emptyBoard()}]);
}
export function updateDeskBoard(data,id,patch){
 if(!deskBoards(data).some(b=>b.id===id))return data;
 return withDeskBoards(data,deskBoards(data).map(b=>b.id===id?{...b,...patch,id}:b));
}
export function reconcileDeskBoards(data){
 if(!Array.isArray(data.boards))return data;
 const items=new Set((data.items||[]).map(i=>i.id));
 let changed=false;
 const boards=data.boards.map(b=>{
  const nodes=(b.board?.nodes||[]).filter(n=>!n.itemId||items.has(n.itemId));
  const ids=new Set(nodes.map(n=>n.id));
  const edges=(b.board?.edges||[]).filter(e=>ids.has(e.from)&&ids.has(e.to));
  if(nodes.length===(b.board?.nodes||[]).length&&edges.length===(b.board?.edges||[]).length)return b;
  changed=true;return {...b,board:{...b.board,nodes,edges}};
 });
 return changed?{...data,boards}:data;
}
