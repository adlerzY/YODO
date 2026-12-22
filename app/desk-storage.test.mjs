import test from 'node:test';
import assert from 'node:assert/strict';
import {readDesk,writeDesk} from './desk-storage.mjs';

const empty=()=>({items:[],done:{}});
function store(raw){return {getItem:()=>raw,setItem:(_,next)=>{raw=next}}}
test('corrupt and incompatible workspaces remain downloadable until explicit replacement',()=>{
 for(const raw of ['','{','null','{"items":[null],"done":{}}','{"items":[],"done":{},"boards":[{}]}']){
  const storage=store(raw),snapshot=readDesk(storage,'key',empty);
  assert.equal(snapshot.invalid,true);
  assert.equal(writeDesk(storage,'key',snapshot,empty()),'invalid');
  assert.equal(storage.getItem(),raw);
  assert.equal(writeDesk(storage,'key',snapshot,empty(),true),null);
  assert.deepEqual(readDesk(storage,'key',empty).data,empty());
 }
});
test('failed and stale writes cannot advance the expected local revision',()=>{
 const storage=store(null),snapshot=readDesk(storage,'key',empty);
 assert.throws(()=>writeDesk({...storage,setItem(){throw Error('quota')}},'key',snapshot,empty()));
 assert.equal(snapshot.raw,null);
 assert.equal(writeDesk(storage,'key',snapshot,empty()),null);
 storage.setItem('key','another revision');
 assert.equal(writeDesk(storage,'key',snapshot,empty(),true),'stale');
 assert.equal(storage.getItem(),'another revision');
});
test('opening a workspace preserves independent identities and bookmark targets',()=>{
 const note={kind:'note',id:'a',name:'QA',day:'2026-01-03'};
 const data={items:[note,{...note,id:'b',day:'2026-01-04'}],done:{},bookmarks:[{kind:'note',id:'b'}]};
 assert.deepEqual(readDesk(store(JSON.stringify(data)),'key',empty).data,data);
});

test('unreadable revisions never replace the last valid snapshot',()=>{
 const storage=store(JSON.stringify(empty())),snapshot=readDesk(storage,'key',empty);
 assert.equal(writeDesk(storage,'key',snapshot,{items:[null],done:{}}),'schema');
 assert.equal(storage.getItem(),JSON.stringify(empty()));
});
