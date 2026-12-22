import test from 'node:test';
import assert from 'node:assert/strict';
import {removeAnnualPrograms} from './app/annual-management.mjs';

test('catalog can remove an active program with a skipped start, but never an archived program',()=>{
 const day='2026-12-22';
 const data={items:[{id:'a',kind:'task',day,repeat:'weekly',skippedDays:[day]},{id:'b',kind:'task',day,archived:true}],done:{}};
 assert.deepEqual(removeAnnualPrograms(data,['a','b']).items.map(i=>i.id),['b']);
});