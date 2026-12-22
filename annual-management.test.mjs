import assert from 'node:assert/strict';
import test from 'node:test';
import {applies} from './app/dates.mjs';
import {selectedOccurrences,removeAnnualItems} from './app/annual-management.mjs';
const a='2026-12-20',b='2026-12-21',c='2026-12-22';
const task=(id,repeat='daily')=>({id,day:a,kind:'task',name:id,cat:'same',repeat});
const data={items:[task('first'),task('second'),{...task('note','none'),kind:'note'},{...task('archive'),archived:true}],done:{['first@'+a]:true,['first@'+c]:true},passes:{['first@'+b]:{reason:'away'}},board:{nodes:[{id:'f',itemId:'first'},{id:'s',itemId:'second'},{id:'n',itemId:'note'},{id:'t'}],edges:[{from:'f',to:'s'},{from:'t',to:'n'},{from:'t',to:'s'}]}};
test('groups by program ID across dates, not category or status',()=>{let r=selectedOccurrences(data,[b,a,b,'2026-02-31']);assert.deepEqual(r.map(x=>[x.id,x.occurrences.map(o=>o.day)]),[['first',[a,b]],['second',[a,b]],['note',[a]]]);});
test('removing selected recurring dates excludes those dates only and cleans statuses',()=>{let next=removeAnnualItems(data,[{id:'first',day:a},{id:'first',day:b}]);const item=next.items[0];assert.deepEqual(item.skippedDays,[a,b]);assert.equal(applies(item,a),false);assert.equal(applies(item,c),true);assert.equal(next.done['first@'+a],undefined);assert.equal(next.passes['first@'+b],undefined);assert.equal(next.done['first@'+c],true);assert.equal(next.board,data.board);assert.equal(data.items[0].skippedDays,undefined);});
test('one-offs validate the day and clean only their linked canvas references',()=>{assert.equal(removeAnnualItems(data,[{id:'note',day:b},{id:'archive',day:a}],{whole:true}),data);let next=removeAnnualItems(data,[{id:'note',day:a}],{whole:true});assert.equal(next.items.some(i=>i.id==='note'),false);assert.equal(next.board.nodes.some(n=>n.id==='n'),false);assert.equal(next.board.edges.length,2);});
test('whole mode only removes selected program and preserves archived programs',()=>{let next=removeAnnualItems(data,[{id:'first',day:b},{id:'archive',day:a}],{whole:true});assert.deepEqual(next.items.map(i=>i.id),['second','note','archive']);assert.deepEqual(next.done,{});assert.deepEqual(next.passes,{});assert.equal(next.board.edges.length,2);});
test('historical records remain selectable after a schedule changes but skipped dates cannot be selected',()=>{let changed={...data,items:[{...data.items[0],day:c,skippedDays:[a]}]};assert.deepEqual(selectedOccurrences(changed,[a,b]).map(x=>x.occurrences.map(o=>o.day)),[[b]]);});
 
test('single occurrence deletion preserves shared entity and removes only selected dates',()=>{
 const note={...data.items[2],scheduledDays:[a,b,c]};
 const base={...data,items:[note]};
 let next=removeAnnualItems(base,[{id:note.id,day:a},{id:note.id,day:c}]);
 assert.equal(next.items[0].day,b);assert.equal(applies(next.items[0],a),false);assert.equal(applies(next.items[0],b),true);assert.equal(applies(next.items[0],c),false);
 next=removeAnnualItems(next,[{id:note.id,day:b}]);assert.equal(next.items[0].id,note.id);assert.equal(applies(next.items[0],b),false);assert.equal(next.board,base.board);
});