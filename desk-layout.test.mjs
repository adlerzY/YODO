import {parseDeskBackup,serializeDeskBackup} from './app/desk-settings.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDeskLayout,changeHeaderLayout,headerPositions,setHeaderPosition,changeDeskView,changePanelVisibility,setExplorerSide,setFolderView,moveDeskPanel,deskDropTarget,deskDragTarget,deskDragPreview,deskDragScroll} from './app/desk-layout.mjs';
test('layout preserves old defaults and refuses an entirely hidden workspace',()=>{
 const initial=normalizeDeskLayout(undefined);
 assert.deepEqual(initial.visible,{calendar:true,focus:true,annual:true});
 const layout=changePanelVisibility(changePanelVisibility(initial,'annual'),'calendar');
 assert.deepEqual(layout.visible,{calendar:false,focus:true,annual:false});
 assert.equal(changePanelVisibility(layout,'focus'),null);
 assert.deepEqual(normalizeDeskLayout({visible:{calendar:false,focus:false,annual:false}}).visible,initial.visible);
});
test('move directions update only the requested layout axis',()=>{
 const first=moveDeskPanel(undefined,'focus','right');
 assert.equal(first.side,'calendar-left');
 assert.equal(first.annual,'below');
 const second=moveDeskPanel(first,'annual','up');
 assert.equal(second.side,'calendar-left');
 assert.equal(second.annual,'above');
 assert.equal(moveDeskPanel(second,'calendar','right').side,'calendar-right');
});

test('desktop drops use actual uneven panel boundaries, reject outside, and move annual to either edge',()=>{
 const rect=(left,top,right,bottom)=>({left,top,right,bottom});
 const boxes={focus:rect(0,40,260,490),calendar:rect(270,40,1050,490),annual:rect(0,500,1050,750)};
 assert.equal(deskDropTarget('calendar',{x:220,y:100},boxes).direction,'left');
 assert.equal(deskDropTarget('focus',{x:340,y:100},boxes).direction,'right');
 assert.equal(deskDropTarget('focus',{x:340,y:540},boxes),null);
 assert.deepEqual(deskDropTarget('annual',{x:550,y:150},boxes),{direction:'up',line:{left:0,top:40,width:1050,height:3}});
 assert.equal(deskDropTarget('annual',{x:500,y:700},boxes).direction,'down');
 assert.equal(deskDropTarget('annual',{x:1051,y:120},boxes),null);
 assert.equal(deskDropTarget('focus',{x:20,y:80},{focus:boxes.focus}),null);
});
test('mobile side panels use vertical drop zones with the correct visual order',()=>{
 const boxes={calendar:{left:0,top:50,right:370,bottom:400},focus:{left:0,top:410,right:370,bottom:650}};
 assert.equal(deskDropTarget('focus',{x:200,y:90},boxes,true).direction,'left');
 assert.equal(deskDropTarget('calendar',{x:200,y:90},boxes,true).direction,'right');
 assert.equal(deskDropTarget('calendar',{x:200,y:540},boxes,true).direction,'left');
 assert.equal(deskDropTarget('annual',{x:200,y:90},{annual:boxes.calendar}),null);
});

test('panel drag preview retains the grab offset and stays inside the viewport',()=>{
 const rect={left:40,top:50,width:300,height:240};
 assert.deepEqual(deskDragPreview(rect,{x:190,y:110},{x:330,y:200},{width:800,height:500}),{left:180,top:140,width:300,height:240});
 assert.deepEqual(deskDragPreview(rect,{x:190,y:110},{x:799,y:490},{width:800,height:500}),{left:492,top:252,width:300,height:240});
 assert.deepEqual(deskDragPreview({left:0,top:0,width:400,height:1200},{x:200,y:600},{x:5,y:5},{width:375,height:600}),{left:8,top:8,width:359,height:584});
});
test('edge drag scroll accelerates in either direction and stays still in the middle',()=>{
 assert.equal(deskDragScroll(300,600),0);
 assert.equal(deskDragScroll(0,600),-15);
 assert.equal(deskDragScroll(600,600),15);
 assert.ok(deskDragScroll(50,600)<0);
 assert.ok(deskDragScroll(550,600)>0);
});

test('dragged panels swap rows once their leading edge crosses the target midpoint',()=>{
 const r=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
 const boxes={focus:r(0,40,260,490),calendar:r(270,40,1050,490),annual:r(0,500,1050,750)};
 const origin={x:900,y:450,rect:boxes.calendar};
 assert.equal(deskDragTarget('calendar',origin,{x:900,y:570},boxes),null);
 assert.equal(deskDragTarget('calendar',origin,{x:900,y:590},boxes).direction,'down');
 assert.equal(moveDeskPanel(undefined,'calendar','down').annual,'above');
 const above={annual:r(0,40,1050,290),calendar:r(270,300,1050,750),focus:r(0,300,260,750)};
 assert.equal(deskDragTarget('calendar',{x:900,y:380,rect:above.calendar},{x:900,y:240},above).direction,'up');
 assert.equal(moveDeskPanel({annual:'above'},'calendar','up').annual,'below');
});
test('halfway swap uses original panel geometry, even when grab starts near the edge',()=>{
 const r=(left,top,right,bottom)=>({left,top,right,bottom,width:right-left,height:bottom-top});
 const boxes={focus:r(0,40,260,490),calendar:r(270,40,1050,490),annual:r(0,500,1050,750)};
 const origin={x:1030,y:250,rect:boxes.calendar};
 assert.equal(deskDragTarget('calendar',origin,{x:900,y:250},boxes),null);
 assert.equal(deskDragTarget('calendar',origin,{x:880,y:250},boxes).direction,'left');
 assert.equal(deskDragTarget('annual',{x:500,y:700,rect:boxes.annual},{x:500,y:470},boxes),null);
 assert.equal(deskDragTarget('annual',{x:500,y:700,rect:boxes.annual},{x:500,y:460},boxes).direction,'up');
});
test('header defaults preserve legacy layouts and only boolean preferences',()=>{
 const legacy={visible:{calendar:true,focus:false,annual:true},side:'calendar-left',annual:'above'};
 assert.deepEqual(normalizeDeskLayout(legacy),{...legacy,header:{menuCompact:false,dateVisible:true,searchCompact:false,position:'top',collapsed:false},views:{bank:'grid',board:'grid',archive:'grid',canvasTools:'right',explorerSide:'auto',folderCards:'compact'}});
 assert.deepEqual(normalizeDeskLayout({...legacy,header:{menuCompact:'true',dateVisible:0,searchCompact:true,unknown:true}}).header,{menuCompact:false,dateVisible:true,searchCompact:true,position:'top',collapsed:false});
});
test('header toggles are surgical and stay intact through panel moves and visibility changes',()=>{
 const initial=normalizeDeskLayout(undefined);
 const selected=changeHeaderLayout(changeHeaderLayout(initial,'menuCompact'),'dateVisible');
 assert.deepEqual(selected.header,{menuCompact:true,dateVisible:false,searchCompact:false,position:'top',collapsed:false});
 assert.deepEqual(initial.header,{menuCompact:false,dateVisible:true,searchCompact:false,position:'top',collapsed:false});
 assert.deepEqual(changeHeaderLayout(selected,'__proto__'),selected);
 assert.deepEqual(changeHeaderLayout(selected,'constructor'),selected);
 const moved=moveDeskPanel(changePanelVisibility(selected,'focus'),'annual','up');
 assert.deepEqual(moved.header,selected.header);
 assert.equal(moved.annual,'above');
 assert.equal(moved.visible.focus,false);
 assert.deepEqual(changeHeaderLayout(selected,'searchCompact').header,{menuCompact:true,dateVisible:false,searchCompact:true,position:'top',collapsed:false});
});


test('header positions are independent of compact settings and panel ordering',()=>{
 const initial=changeHeaderLayout(undefined,'searchCompact');
 for(const position of headerPositions){
  const next=setHeaderPosition(initial,position);
  assert.deepEqual(next.header,{...initial.header,position});
  assert.deepEqual(next.visible,initial.visible);
  assert.equal(next.side,initial.side);
  assert.equal(next.annual,initial.annual);
  assert.equal(moveDeskPanel(next,'annual','up').header.position,position);
 }
 assert.equal(initial.header.position,'top');
 const bottom=setHeaderPosition(initial,'bottom');
 assert.deepEqual(setHeaderPosition(bottom,'__proto__'),bottom);
 assert.equal(normalizeDeskLayout({header:{position:'vertical'}}).header.position,'top');
});


test('header collapse is persistent and independent of placement and other flags',()=>{
 const legacy=setHeaderPosition(undefined,'left');
 assert.equal(legacy.header.collapsed,false);
 const collapsed=changeHeaderLayout(legacy,'collapsed');
 assert.deepEqual(collapsed.header,{...legacy.header,collapsed:true});
 assert.equal(setHeaderPosition(collapsed,'bottom').header.collapsed,true);
 assert.equal(changeHeaderLayout(collapsed,'collapsed').header.collapsed,false);
 assert.equal(normalizeDeskLayout({header:{collapsed:1}}).header.collapsed,false);
});
test('page views toggle independently and survive header and panel changes',()=>{
 const initial=normalizeDeskLayout(undefined);
 assert.deepEqual(initial.views,{bank:'grid',board:'grid',archive:'grid',canvasTools:'right',explorerSide:'auto',folderCards:'compact'});
 const board=changeDeskView(initial,'board');
 const both=changeDeskView(board,'canvasTools');
 assert.deepEqual(both.views,{bank:'grid',board:'list',archive:'grid',canvasTools:'left',explorerSide:'auto',folderCards:'compact'});
 assert.deepEqual(changeDeskView(both,'__proto__'),both);
 assert.deepEqual(moveDeskPanel(setHeaderPosition(both,'bottom'),'annual','up').views,both.views);
 assert.deepEqual(normalizeDeskLayout({views:{bank:'bad',archive:'list',canvasTools:'center'}}).views,{bank:'grid',board:'grid',archive:'list',canvasTools:'right',explorerSide:'auto',folderCards:'compact'});
});


test('explorer side sets independently and only accepts automatic, left or right',()=>{
 const layout=changeDeskView(setHeaderPosition(undefined,'left'),'board');
 for(const side of ['auto','left','right']){
  const next=setExplorerSide(layout,side);
  assert.equal(next.views.explorerSide,side);
  assert.equal(next.views.board,'list');
  assert.equal(next.header.position,'left');
  assert.equal(changeDeskView(next,'explorerSide').views.explorerSide,side);
 }
 assert.equal(setExplorerSide(layout,'top').views.explorerSide,'auto');
 assert.equal(normalizeDeskLayout({views:{explorerSide:'middle'}}).views.explorerSide,'auto');
});


test('folder tile size is independent of bank and board grid/list and validated in backups',()=>{
 const base=changeDeskView(normalizeDeskLayout(undefined),'bank');
 assert.equal(base.views.folderCards,'compact');
 const large=setFolderView(base,'large');
 assert.deepEqual(large.views,{...base.views,folderCards:'large'});
 assert.equal(large.views.bank,'list');
 assert.equal(changeDeskView(large,'board').views.folderCards,'large');
 assert.equal(changeDeskView(large,'folderCards').views.folderCards,'compact');
 assert.deepEqual(setFolderView(large,'tiles'),large);
 assert.deepEqual(normalizeDeskLayout({views:{folderCards:123}}).views.folderCards,'compact');
 const saved={items:[],done:{},layout:large};
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(saved)).data.layout,large);
});

