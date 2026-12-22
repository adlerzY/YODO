import test from 'node:test';
import assert from 'node:assert/strict';
import {editAnnualPrograms} from './app/annual-edit.mjs';

const day='2026-12-22',categories=[['english'],['arena']];
const data={items:[{id:'a',kind:'task',name:'A',day,repeat:'weekly',repeatUntil:'2026-12-25',cat:'arena',skippedDays:['2026-12-23']},{id:'b',kind:'task',name:'B',day,repeat:'none',cat:'arena'},{id:'c',kind:'task',name:'C',day,repeat:'daily',cat:'arena'}],done:{['a@'+day]:true}};
test('bulk edit unifies requested fields across program IDs without merging or changing others',()=>{
 const next=editAnnualPrograms(data,[{id:'a',patch:{cat:'english',time:'13:00'}},{id:'b',patch:{cat:'english',time:'13:00'}}],categories).data;
 assert.deepEqual(next.items.map(i=>[i.id,i.cat,i.repeat]),[['a','english','weekly'],['b','english','none'],['c','arena','daily']]);
 assert.equal(next.items[0].skippedDays[0],'2026-12-23');
 assert.equal(next.done,data.done);
});
test('bulk schedule changes are atomic if any program has an invalid end',()=>{
 const result=editAnnualPrograms(data,[{id:'b',patch:{day:'2026-12-27'}},{id:'a',patch:{day:'2026-12-27'}}],categories);
 assert.equal(result.data,data);assert.ok(result.error);
}); 
test('shared title and schedule update without discarding identity or completion status',()=>{
 const current={...data.items[1],scheduledDays:[day,'2026-12-25']};
 const base={...data,items:[current]};
 const next=editAnnualPrograms(base,[{id:'b',patch:{name:'Shared',day:'2026-12-23',scheduledDays:['2026-12-24','2026-12-23']}}],categories).data;
 assert.equal(next.items[0].id,'b');assert.equal(next.items[0].name,'Shared');assert.deepEqual(next.items[0].scheduledDays,['2026-12-23','2026-12-24']);assert.equal(next.done,data.done);
});