export const CARD_W=224,CARD_H=96,POS_LIMIT=12000;
export const MIN_CARD_W=144,MAX_CARD_W=900,MIN_CARD_H=64,MAX_CARD_H=720;
export const PORT_SIDES=Object.freeze(['left','right','top','bottom']);
const vectors={left:{x:-1,y:0},right:{x:1,y:0},top:{x:0,y:-1},bottom:{x:0,y:1}};
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
export function nodeSize(node={}){
  return {width:Number.isFinite(node.width)?clamp(node.width,MIN_CARD_W,MAX_CARD_W):CARD_W,height:Number.isFinite(node.height)?clamp(node.height,MIN_CARD_H,MAX_CARD_H):CARD_H};
}
export function nodePort(node,side){
  const {width,height}=nodeSize(node);const v=vectors[side]??vectors.right;
  return {x:node.x+width*(v.x+1)/2,y:node.y+height*(v.y+1)/2};
}
export function nextPosition(nodes,x,y,newNode={}){
  const startX=clamp(x,16,POS_LIMIT),startY=clamp(y,16,POS_LIMIT),{width,height}=nodeSize(newNode);
  const shapes=nodes.map(n=>({...nodeSize(n),x:n.x,y:n.y}));
  const pad=14;
  for(let offset=0;offset<=POS_LIMIT;offset+=width+pad){
    const left=16+(startX-16+offset)%(POS_LIMIT-15);
    let top=startY;
    for(let i=0;i<=shapes.length;i++){
      const hit=shapes.filter(n=>left<n.x+n.width+pad&&left+width+pad>n.x&&top<n.y+n.height+pad&&top+height+pad>n.y);
      if(!hit.length)return {x:left,y:top};
      const next=Math.max(...hit.map(n=>n.y+n.height+pad));if(next>POS_LIMIT)break;top=next;
    }
  }
  return {x:startX,y:startY};
}
export function link(board,edge) {
  if(edge.from===edge.to || !board.nodes.some(n=>n.id===edge.from) || !board.nodes.some(n=>n.id===edge.to) || board.edges.some(e=>e.from===edge.from&&e.to===edge.to)) return board;
  return {...board,edges:[...board.edges,edge]};
}
export function removeCard(board,id) {
  return {...board,nodes:board.nodes.filter(n=>n.id!==id),edges:board.edges.filter(e=>e.from!==id&&e.to!==id)};
}
function towards(from,to){
  const a=nodeSize(from),b=nodeSize(to),dx=to.x+b.width/2-from.x-a.width/2,dy=to.y+b.height/2-from.y-a.height/2;
  return Math.abs(dx)>=Math.abs(dy)?(dx>=0?'right':'left'):(dy>=0?'bottom':'top');
}
function curve(a,d,fromSide,toSide){
  const distance=Math.hypot(d.x-a.x,d.y-a.y),bend=Math.min(180,Math.max(14,distance*.36));
  const f=vectors[fromSide],t=vectors[toSide]??{x:0,y:0};
  const b={x:a.x+f.x*bend,y:a.y+f.y*bend},c={x:d.x+t.x*bend,y:d.y+t.y*bend};
  const str=v=>v.x+','+v.y;
  return {d:`M ${str(a)} C ${str(b)} ${str(c)} ${str(d)}`,x:(a.x+3*b.x+3*c.x+d.x)/8,y:(a.y+3*b.y+3*c.y+d.y)/8};
}
export function pathFor(from,to,edge){
  const f=PORT_SIDES.includes(edge?.fromSide)?edge.fromSide:towards(from,to),t=PORT_SIDES.includes(edge?.toSide)?edge.toSide:towards(to,from);
  return curve(nodePort(from,f),nodePort(to,t),f,t);
}
export function connectionPreview(node,side,point){
  const f=PORT_SIDES.includes(side)?side:'right';return curve(nodePort(node,f),point,f);
}
