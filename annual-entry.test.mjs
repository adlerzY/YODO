import test from 'node:test';
import assert from 'node:assert/strict';
import {addAnnualEntry,validQuickEnd} from './app/annual-entry.mjs';
import {applies} from './app/dates.mjs';

const options={newId:()=>1,categories:[['english']]};
const state={items:[],done:{}};
test('annual quick add defaults to one date',()=>{
 const next=addAnnualEntry(state,{day:'2026-12-22',name:'test',cat:'english'},options);
 assert.equal(state.items.length,0); assert.equal(next.items.length,1); assert.equal(next.items[0].cat,'english');
 assert.equal(applies(next.items[0],'2026-12-29'),false);
});
test('weekly quick add stores a single record and uses an inclusive end date',()=>{
 const next=addAnnualEntry(state,{day:'2026-12-22',name:'test',repeat:true,until:'2027-01-05',color:'gold'},options),i=next.items[0];
 assert.equal(next.items.length,1); assert.equal(applies(i,'2026-12-23'),false);
 assert.equal(applies(i,'2026-12-29'),true); assert.equal(applies(i,'2027-01-05'),true);
 assert.equal(applies(i,'2027-01-12'),false);
 assert.deepEqual(Object.keys(next.dayLooks),['2026-12-22']);
 assert.equal(validQuickEnd('2026-12-22','2026-02-31'),false);
 assert.equal(addAnnualEntry(state,{day:'2026-12-22',name:'test',repeat:true},options),state);
});test('quick entries do not invent a category when none is selected',()=>{
 const next=addAnnualEntry(state,{day:'2026-12-22',name:'test'},options);
 assert.equal(next.items[0].cat,'');
});
