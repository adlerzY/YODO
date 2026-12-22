export const panelLabels={calendar:'تقویم',focus:'تمرکز امروز',annual:'فعالیت سالانه'};
export const panelKeys=Object.keys(panelLabels);
export const headerDefaults=Object.freeze({menuCompact:false,dateVisible:true,searchCompact:false,position:'top',collapsed:false});
export const headerKeys=Object.freeze(['menuCompact','dateVisible','searchCompact']);
export const headerPositions=Object.freeze(['top','bottom','left','right']);
export const deskViewDefaults=Object.freeze({bank:'grid',board:'grid',archive:'grid',canvasTools:'right',explorerSide:'auto',folderCards:'compact'});
export const viewKeys=Object.freeze(Object.keys(deskViewDefaults));
export const explorerSides=Object.freeze(['auto','left','right']);
export function isDeskView(key,value){
 if(key==='explorerSide')return explorerSides.includes(value);
 if(key==='folderCards')return value==='compact'||value==='large';
 return viewKeys.includes(key)&&(key==='canvasTools'?value==='left'||value==='right':value==='grid'||value==='list');
}
export function normalizeDeskLayout(value,lang){
 const visible=Object.fromEntries(panelKeys.map(key=>[key,value?.visible?.[key]!==false]));
 if(!panelKeys.some(k=>visible[k]))for(const k of panelKeys)visible[k]=true;
 const header=Object.fromEntries(headerKeys.map(key=>[key,typeof value?.header?.[key]==='boolean'?value.header[key]:headerDefaults[key]]));
 header.collapsed=value?.header?.collapsed===true;
 const views=Object.fromEntries(viewKeys.map(key=>[key,isDeskView(key,value?.views?.[key])?value.views[key]:deskViewDefaults[key]]));
 header.position=headerPositions.includes(value?.header?.position)?value.header.position:headerDefaults.position;
 return {visible,side:(value?.side==='calendar-left'||(!value?.side&&lang==='en'))?'calendar-left':'calendar-right',annual:value?.annual==='above'?'above':'below',header,views};
}
export function changeHeaderLayout(layout,key){
 const next=normalizeDeskLayout(layout);
 if(key==='collapsed'||headerKeys.includes(key))next.header[key]=!next.header[key];
 return next;
}
export function setHeaderPosition(layout,position){
 const next=normalizeDeskLayout(layout);
 if(headerPositions.includes(position))next.header.position=position;
 return next;
}
export function changeDeskView(layout,key){
 const next=normalizeDeskLayout(layout);
 if(key==='folderCards')next.views.folderCards=next.views.folderCards==='compact'?'large':'compact';
 else if(key!=='explorerSide'&&viewKeys.includes(key))next.views[key]=key==='canvasTools'?(next.views[key]==='right'?'left':'right'):(next.views[key]==='grid'?'list':'grid');
 return next;
}
export function setFolderView(layout,value){
 const next=normalizeDeskLayout(layout);
 if(isDeskView('folderCards',value))next.views.folderCards=value;
 return next;
}

export function setExplorerSide(layout,value){
 const next=normalizeDeskLayout(layout);
 if(explorerSides.includes(value))next.views.explorerSide=value;
 return next;
}
export function changePanelVisibility(layout,key){
 const next=normalizeDeskLayout(layout);
 if(!panelKeys.includes(key))return next;
 next.visible[key]=!next.visible[key];
 return panelKeys.some(k=>next.visible[k])?next:null;
}
export function moveDeskPanel(layout,key,direction){
 const next=normalizeDeskLayout(layout);
 if(key==='annual'&&['up','down'].includes(direction))next.annual=direction==='up'?'above':'below';
 if(['calendar','focus'].includes(key)&&next.visible.annual&&['up','down'].includes(direction))next.annual=direction==='down'?'above':'below';
 if(['calendar','focus'].includes(key)&&['left','right'].includes(direction))next.side=(key==='calendar')===(direction==='left')?'calendar-left':'calendar-right';
 return next;
}
export function deskDropTarget(item,point,boxes,vertical=false){
 const sides=[boxes.calendar,boxes.focus].filter(Boolean);
 if(item==='annual'&&!sides.length || item!=='annual'&&sides.length!==2)return null;
 const box={left:Math.min(...sides.map(b=>b.left)),right:Math.max(...sides.map(b=>b.right)),top:Math.min(...sides.map(b=>b.top)),bottom:Math.max(...sides.map(b=>b.bottom))};
 const {x,y}=point;
 if(x<box.left||x>box.right)return null;
 const byX=[...sides].sort((a,b)=>a.left-b.left),byY=[...sides].sort((a,b)=>a.top-b.top);
 const midY=item==='annual'?(box.top+box.bottom)/2:(byY[0].bottom+byY[1].top)/2,midX=sides.length===2?(byX[0].right+byX[1].left)/2:(box.left+box.right)/2;
 if(item==='annual'){
  const outerTop=Math.min(box.top,boxes.annual?.top??box.top),outerBottom=Math.max(box.bottom,boxes.annual?.bottom??box.bottom);
  if(y<outerTop||y>outerBottom)return null;
  const direction=y<midY?'up':'down';
  return {direction,line:{left:box.left,top:direction==='up'?box.top:box.bottom,width:box.right-box.left,height:3}};
 }
 if(y<box.top||y>box.bottom)return null;
 if(vertical){
  // On narrow screens calendar-right displays calendar first, focus second.
  const upper=y<midY;
  const direction=(item==='calendar')===upper?'right':'left';
  return {direction,line:{left:box.left,top:upper?box.top:box.bottom,width:box.right-box.left,height:3}};
 }
 const direction=x<midX?'left':'right';
 return {direction,line:{left:direction==='left'?box.left:box.right,top:box.top,width:3,height:box.bottom-box.top}};
}


export function deskDragPreview(rect,origin,point,viewport){
 const margin=8;
 const width=Math.max(1,Math.min(rect.width,viewport.width-margin*2));
 const height=Math.max(1,Math.min(rect.height,viewport.height-margin*2));
 const clamp=(n,max)=>Math.min(Math.max(margin,n),Math.max(margin,max-margin));
 const clampRatio=n=>Math.min(1,Math.max(0,n));
 const x=point.x-width*clampRatio((origin.x-rect.left)/Math.max(1,rect.width));
 const y=point.y-height*clampRatio((origin.y-rect.top)/Math.max(1,rect.height));
 return {left:clamp(x,viewport.width-width),top:clamp(y,viewport.height-height),width,height};
}
export function deskDragScroll(y,height){
 const edge=Math.min(84,height*.18);
 if(y<edge)return -Math.ceil(15*Math.min(1,(edge-y)/edge));
 if(y>height-edge)return Math.ceil(15*Math.min(1,(y-(height-edge))/edge));
 return 0;
}


// Test the moving panel itself against the midpoint of the destination.
// Keep the original geometry stable while the live preview reorders the grid.
export function deskDragTarget(item,origin,point,boxes,vertical=false){
 const source=boxes[item],rect=origin.rect;if(!source||!rect)return null;
 const dx=point.x-origin.x,dy=point.y-origin.y;
 const frame={left:rect.left+dx,right:rect.right+dx,top:rect.top+dy,bottom:rect.bottom+dy};
 const centerX=b=>(b.left+b.right)/2,centerY=b=>(b.top+b.bottom)/2;
 const intersectsX=(a,b)=>a.left<b.right&&a.right>b.left;
 const intersectsY=(a,b)=>a.top<b.bottom&&a.bottom>b.top;
 const sides=[boxes.calendar,boxes.focus].filter(Boolean);
 const row=sides.length?{left:Math.min(...sides.map(b=>b.left)),right:Math.max(...sides.map(b=>b.right)),top:Math.min(...sides.map(b=>b.top)),bottom:Math.max(...sides.map(b=>b.bottom))}:null;
 const lineY=(b,at)=>({left:b.left,top:at,width:b.right-b.left,height:3});
 const lineX=(b,at)=>({left:at,top:b.top,width:3,height:b.bottom-b.top});
 function verticalTarget(destination){
  if(!destination||!intersectsX(frame,destination))return null;
  const down=centerY(destination)>centerY(source);
  if(down?frame.bottom>=centerY(destination)&&frame.top>source.top:frame.top<=centerY(destination)&&frame.bottom<source.bottom){
   return {direction:down?'down':'up',line:lineY(destination,down?destination.bottom:destination.top)};
  }
  return null;
 }
 if(item==='annual')return verticalTarget(row);
 const annualDrop=verticalTarget(boxes.annual);
 const other=boxes[item==='calendar'?'focus':'calendar'];
 let sideDrop=null;
 if(other&&row){
  if(vertical){
   const below=centerY(other)>centerY(source);
   if(intersectsX(frame,other)&&(below?frame.bottom>=centerY(other)&&frame.top>source.top:frame.top<=centerY(other)&&frame.bottom<source.bottom)){
    const direction=(item==='calendar')===below?'left':'right';
    sideDrop={direction,line:lineY(row,below?row.bottom:row.top)};
   }
  }else{
   const right=centerX(other)>centerX(source);
   if(intersectsY(frame,other)&&(right?frame.right>=centerX(other)&&frame.left>source.left:frame.left<=centerX(other)&&frame.right<source.right)){
    sideDrop={direction:right?'right':'left',line:lineX(row,right?row.right:row.left)};
   }
  }
 }
 if(annualDrop&&sideDrop)return Math.abs(dy)>=Math.abs(dx)*.75?annualDrop:sideDrop;
 return annualDrop||sideDrop;
}