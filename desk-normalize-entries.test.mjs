import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDeskEntries} from './app/desk-normalize-entries.mjs';
const a='2026-12-01',b='2026-12-08',c='2026-12-15',d='2026-12-22';
const entry=(id,day,patch={})=>({id,day,name:'Study',kind:'task',body:'Read',...patch});
test('migration shares one ID across distinct dates and remaps links, statuses and canvas references',()=>{
 const first=entry('a',a,{links:['b','n']});
 const second=entry('b',b,{links:['n','external']});
 const note=entry('n',d,{kind:'note',document:true,links:['b','a','other']});
 const primary={nodes:[{id:'one',itemId:'b',x:10,y:15},{id:'other',itemId:'n',x:20,y:25}],edges:[{from:'one',to:'other'}]};
 const before={items:[second,first,note],done:{['b@'+b]:true,['n@'+d]:false},passes:{['a@'+a]:{reason:'ill'}},board:primary,boards:[{id:'canvas',name:'One',board:primary}],language:'fa'};
 const snapshot=structuredClone(before),next=normalizeDeskEntries(before);
 assert.deepEqual(next.items,[{...first,links:['n','external'],scheduledDays:[a,b]},{...note,links:['a','other']}]);
 assert.deepEqual(next.done,{['a@'+b]:true,['n@'+d]:false});
 assert.deepEqual(next.passes,before.passes);
 assert.deepEqual(next.board.nodes.map(n=>n.itemId),['a','n']);
 assert.deepEqual(next.boards[0].board.nodes.map(n=>n.itemId),['a','n']);
 assert.equal(next.board.edges,primary.edges);
 assert.equal(next.language,'fa');
 assert.deepEqual(before,snapshot);
 assert.equal(normalizeDeskEntries(next),next);
});
test('same-day duplicates and overlapping preexisting schedules are not ambiguous merges',()=>{
 for(const items of [
  [entry('a',a),entry('b',a),entry('c',c)],
  [entry('a',a,{scheduledDays:[a,c]}),entry('b',c),entry('c',d)]
 ]){
  const before={items};assert.equal(normalizeDeskEntries(before),before);
 }
});
test('disjoint existing multi-date schedules merge into one sorted schedule',()=>{
 const before={items:[entry('z',b,{scheduledDays:[d,b,d]}),entry('s',c,{scheduledDays:[c,a]})]};
 assert.deepEqual(normalizeDeskEntries(before).items,[entry('s',a,{scheduledDays:[a,b,c,d]})]);
});
test('different content, type, metadata, archive or recurrence are not merged',()=>{
 for(const patch of [{name:'study'},{body:'Read.'},{kind:'note'},{document:true},{cat:'work'},{time:'08:00'},{archived:true},{demo:true},{repeat:'weekly'},{monthOrdinal:3},{customTag:'new'}]){
  const before={items:[entry('a',a),entry('b',b,patch)]};
  assert.equal(normalizeDeskEntries(before),before,JSON.stringify(patch));
 }
 const recurring={items:[entry('a',a,{repeat:'weekly'}),entry('b',b,{repeat:'weekly'})]};
 assert.equal(normalizeDeskEntries(recurring),recurring);
});
test('status data never collides on migration, including orphan legacy occurrence dates',()=>{
 const items=[entry('a',a),entry('b',b)];
 for(const maps of [
  {done:{['a@'+b]:false,['b@'+b]:true}},
  {done:{['a@'+b]:true},passes:{['b@'+b]:{reason:'ill'}}},
  {passes:{['a@'+b]:{reason:'ill'},['b@'+b]:{reason:'travel'}}}
 ]){
  const before={items,...maps};
  assert.equal(normalizeDeskEntries(before),before);
 }
 const before={items,done:{['a@'+b]:true,['b@'+b]:true}};
 assert.deepEqual(normalizeDeskEntries(before).done,{['a@'+b]:true});
});
test('note documents merge with only matching note documents and already unified inputs are stable',()=>{
 const first=entry('a',a,{kind:'note',document:true}),second=entry('b',b,{kind:'note',document:true}),plain=entry('plain',c,{kind:'note'});
 const next=normalizeDeskEntries({items:[plain,second,first]});
 assert.deepEqual(next.items,[plain,{...first,scheduledDays:[a,b]}]);
 assert.equal(normalizeDeskEntries(next),next);
});

