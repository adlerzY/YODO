import {test} from 'node:test';
import assert from 'node:assert/strict';
import {undoPatch,reverseUndo,undoLabel,pureAddition} from './app/desk-undo.mjs';
test('undo removes a created item while preserving newer unrelated settings',()=>{
 const before={items:[],done:{},themeColor:'#00dc64'},after={...before,items:[{id:'one'}]};
 const patch=undoPatch(before,after);
 assert.equal(undoLabel(before,after,patch),'created');
 assert.deepEqual(reverseUndo({...after,themeColor:'#a679ff'},patch),{...before,themeColor:'#a679ff'});
});
test('undo guards against intervening edits of the same field',()=>{
 const before={items:[{id:'a'}],done:{}},after={...before,items:[]};
 const patch=undoPatch(before,after);assert.equal(undoLabel(before,after,patch),'deleted');
 assert.equal(reverseUndo({...after,items:[{id:'b'}]},patch),null);
});
test('reset reversal restores keys that were removed and deletes keys newly added',()=>{
 const before={items:[{id:'a'}],done:{},dayLooks:{some:'x'},themeColor:'#a679ff'};
 const after={items:[],done:{},boards:[]};const patch=undoPatch(before,after,{includeView:true});
 assert.deepEqual(reverseUndo(after,patch),before);
});
test('view switches alone do not add an undo notification',()=>{
 assert.deepEqual(undoPatch({items:[],language:'fa'},{items:[],language:'fa',themeColor:'#f00abc'}),[]);
});

test('language changes are undoable without changing other settings',()=>{
 const before={items:[],language:'fa'},after={...before,language:'en'};
 const patch=undoPatch(before,after);
 assert.equal(undoLabel(before,after,patch),'language');
 assert.deepEqual(reverseUndo({...after,themeColor:'#a679ff'},patch),{...before,themeColor:'#a679ff'});
});
test('quiet creation does not suppress edits, removals or mixed changes',()=>{
 const board={id:'b',name:'Canvas',board:{nodes:[{id:'a',x:1}],edges:[]}};
 const before={items:[{id:'a',name:'Old'}],categories:[['c','Existing','#fff']],boards:[board]};
 const cases=[
  [{...before,items:[...before.items,{id:'b',name:'New'}]},true],
  [{...before,items:[{id:'a',name:'Changed'},{id:'b',name:'New'}]},false],
  [{...before,items:[]},false],
  [{...before,categories:[...before.categories,['d','New','#000']]},true],
  [{...before,boards:[{...board,board:{nodes:[...board.board.nodes,{id:'b',x:3}],edges:[]}}]},true],
  [{...before,boards:[{...board,board:{nodes:[{id:'a',x:2}],edges:[]}}]},false],
  [{...before,boards:[{...board,name:'Renamed'}]},false],
  [{...before,boards:[...before.boards,{id:'new',name:'New',board:{nodes:[],edges:[]}}]},true],
  [{...before,done:{'a@2026-01-01':true}},false],
 ];
 for(const [next,want] of cases)assert.equal(pureAddition(before,next,undoPatch(before,next)),want);
});
