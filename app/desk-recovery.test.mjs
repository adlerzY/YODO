import test from 'node:test';
import assert from 'node:assert/strict';
import {appendRecovery,deletedRecoveryItems,readRecovery,recoveryKey,recoveryLimit,restoreRecovery,writeRecovery} from './desk-recovery.mjs';

const item=(id,name=id)=>({id,name,kind:'task',day:'2026-12-22'});
const a=item('a'),b=item('b');
const data={items:[a,b],done:{'a@2026-12-22':true},passes:{'b@2026-12-22':{reason:'ill'}},language:'fa'};
const capture=(before,after,log=[],id='r',kind)=>appendRecovery(log,before,after,{id,kind,at:'2026-12-22T00:00:00Z'});

test('one entry can be reverted without discarding changes to unrelated entries',()=>{
 const after={...data,items:[{...a,name:'v2'},b]};
 const log=capture(data,after);
 assert.deepEqual(log[0].changes.map(c=>[c.field,c.key]),[['items','a']]);
 const result=restoreRecovery({...after,items:[after.items[0],{...b,name:'v3'}],language:'en'},log,'r');
 assert.equal(result.ok,true);
 assert.deepEqual(result.next.items,[a,{...b,name:'v3'}]);
 assert.equal(result.next.language,'en');
 assert.deepEqual(result.log,[]);
});

test('same-field divergent edits are not overwritten or removed from the log',()=>{
 const after={...data,items:[{...a,name:'v2'},b]};
 const log=capture(data,after);
 assert.deepEqual(restoreRecovery({...after,items:[{...a,name:'v3'},b]},log,'r'),{ok:false,reason:'conflict'});
 assert.equal(log.length,1);
});

test('batch deletion allows recovery of just one item and its occurrence marks',()=>{
 const after={...data,items:[],done:{},passes:{}};
 const log=capture(data,after);
 assert.deepEqual(deletedRecoveryItems(log).map(i=>i.entry.id),['a','b']);
 const first=restoreRecovery({...after,items:[item('new')]},log,'r','a');
 assert.equal(first.ok,true);
 assert.deepEqual(first.next.items,[a,item('new')]);
 assert.deepEqual(first.next.done,data.done);
 assert.deepEqual(first.next.passes,{});
 assert.deepEqual(deletedRecoveryItems(first.log).map(i=>i.entry.id),['b']);
 const second=restoreRecovery(first.next,first.log,'r','b');
 assert.deepEqual(second.next.items,[a,b,item('new')]);
 assert.deepEqual(second.next.passes,data.passes);
 assert.equal(restoreRecovery(second.next,second.log,'r','a').ok,false);
});

test('trash restore merges canvas nodes and edges without undoing newer canvas work',()=>{
 const nodeA={id:'na',itemId:'a',x:10,y:15},nodeB={id:'nb',itemId:'b',x:12,y:14},edge={id:'ab',from:'na',to:'nb'};
 const before={...data,boards:[{id:'one',name:'Canvas',board:{nodes:[nodeA,nodeB],edges:[edge]}}]};
 const after={...before,items:[b],done:{},boards:[{...before.boards[0],board:{nodes:[nodeB],edges:[]}}]};
 const live={...after,boards:[{...after.boards[0],name:'New name',board:{nodes:[{...nodeB,x:99}],edges:[]}}]};
 const result=restoreRecovery(live,capture(before,after),'r','a');
 assert.equal(result.ok,true);
 assert.deepEqual(result.next.boards,[{id:'one',name:'New name',board:{nodes:[{...nodeB,x:99},nodeA],edges:[edge]}}]);
});

test('reverting creation will not orphan a linked note or a new completion status',()=>{
 const before={...data,items:[b],done:{}},after={...before,items:[b,a]},log=capture(before,after);
 for(const live of [{...after,items:[{...b,links:['a']},a]},{...after,done:data.done}]){
  assert.deepEqual(restoreRecovery(live,log,'r'),{ok:false,reason:'conflict'});
 }
});

test('immediate Undo supersedes a deletion; a later deletion produces fresh trash',()=>{
 const removed={...data,items:[b],done:{}},original=capture(data,removed);
 const revived=capture(removed,data,original,'undo','undone');
 assert.equal(deletedRecoveryItems(revived).length,0);
 const fresh=capture(data,removed,revived,'fresh');
 assert.deepEqual(deletedRecoveryItems(fresh).map(x=>x.record.id),['fresh']);
});

test('history remains bounded and round-trips through isolated storage, including erase',()=>{
 const values=new Map();
 const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k)};
 let log=[];
 for(let i=0;i<recoveryLimit+8;i++)log=capture(data,{...data,items:[{...a,name:'v'+i},b]},log,'r'+i);
 assert.equal(log.length,recoveryLimit);
 assert.equal(writeRecovery(storage,log),true);
 assert.deepEqual(readRecovery(storage),log);
 assert.deepEqual(readRecovery({getItem:()=>JSON.stringify([{id:'oops'}])}),[]);
 assert.equal(writeRecovery(storage,[]),true);
 assert.equal(values.has(recoveryKey),false);
 assert.deepEqual(readRecovery(storage),[]);
});


test('view preferences never create persistent history, and legacy view-only records are ignored',()=>{
 const after={...data,language:'en',themeColor:'#123456',hideAnnualHover:true,layout:{annual:'above'}};
 assert.deepEqual(capture(data,after),[]);
 const log=capture(data,{...after,items:[{...a,name:'updated'},b]});
 assert.deepEqual(log[0].changes.map(c=>c.field),['items']);
 const legacy={id:'legacy',kind:'language',at:'2026-12-22T00:00:00Z',changes:[{field:'language',key:'value',before:{v:'fa'},after:{v:'en'}}]};
 assert.deepEqual(readRecovery({getItem:()=>JSON.stringify([legacy,...log])}),log);
});
test('canvas history tracks only deletions and safely restores after unrelated movement',()=>{
 const first={id:'n1',x:10,y:15},second={id:'n2',x:20,y:25};
 const edge={id:'e',from:'n1',to:'n2'};
 const before={...data,boards:[{id:'one',name:'Canvas',board:{nodes:[first,second],edges:[edge]}}]};
 const moved={...before,boards:[{...before.boards[0],board:{nodes:[{...first,x:100},second],edges:[edge]}}]};
 assert.deepEqual(capture(before,moved),[]);
 const deleted={...before,boards:[{...before.boards[0],board:{nodes:[second],edges:[]}}]};
 const log=capture(before,deleted);
 assert.equal(log[0].kind,'boardDeleted');
 const later={...deleted,boards:[{...deleted.boards[0],name:'New name',board:{nodes:[{...second,y:100}],edges:[]}}]};
 const result=restoreRecovery(later,log,'r');
 assert.equal(result.ok,true);
 assert.equal(result.next.boards[0].name,'New name');
 assert.deepEqual(result.next.boards[0].board.nodes,[{...second,y:100},first]);
 assert.deepEqual(result.next.boards[0].board.edges,[edge]);
 assert.deepEqual(capture(deleted,before,[],'undo','undone'),[]);
});