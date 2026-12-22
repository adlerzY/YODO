import test from 'node:test';
import assert from 'node:assert/strict';
import {rectBetween,collectSelection,selectedTaskRows,completeSelected} from './app/desk-selection.mjs';

test('one rectangle covers dates and tasks across panels, with duplicate dates counted once',()=>{
 const box={left:20,top:20,right:25,bottom:29};
 const targets=[{day:'2026-12-22',rect:box},{day:'2026-12-22',rect:box},{task:'a@2026-12-22',rect:box},{day:'2026-12-23',rect:{...box,left:35,right:40}}];
 assert.deepEqual(collectSelection(targets,rectBetween(30,40,15,12),['2026-12-21']),{days:['2026-12-21','2026-12-22'],tasks:['a@2026-12-22']});
});
test('bulk done changes only selected task occurrences and leaves notes alone',()=>{
 const day='2026-12-22',other='2026-12-23';
 const data={items:[{id:'a',kind:'task',day,repeat:'daily'},{id:'b',kind:'task',day},{id:'n',kind:'note',day}],done:{},passes:{['a@'+day]:{reason:'r'}}};
 const keys=['a@'+day,'n@'+day,'b@'+other];
 assert.equal(selectedTaskRows(data,keys).length,1);
 const result=completeSelected(data,keys);
 assert.deepEqual(result.done,{['a@'+day]:true});
 assert.deepEqual(result.passes,{});
 assert.equal(data.passes['a@'+day].reason,'r');
});