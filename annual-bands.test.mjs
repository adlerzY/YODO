import test from 'node:test';
import assert from 'node:assert/strict';
import {monthGrid} from './app/dates.mjs';
import {annualBands} from './app/annual-bands.mjs';

const days=monthGrid('2026-12-22'),mark={label:'روز طلایی',color:'gold',mode:'fill'};
test('one title spans only matching adjacent cells in the same weekday row',()=>{
 const looks={[days[1]]:mark,[days[8]]:mark,[days[22]]:mark,[days[2]]:mark,[days[9]]:{...mark,color:'green'}};
 const {bands,covered}=annualBands(days,looks,days[0]);
 assert.deepEqual(bands.map(({start,span,row,label})=>({start,span,row,label})),[{start:1,span:2,row:2,label:'روز طلایی'}]);
 assert.deepEqual([...covered],[days[1],days[8]]);
});
test('past bands stay neutral and separated from future',()=>{
 const looks=Object.fromEntries([1,8,15,22].map(i=>[days[i],mark]));
 const {bands}=annualBands(days,looks,days[15]);
 assert.deepEqual(bands.map(x=>[x.past,x.start,x.span]),[[true,1,2],[false,3,2]]);
});
import {calendarBands} from './app/annual-bands.mjs';
test('the monthly overlay links adjacent days but never crosses onto the next week',()=>{
 const g=monthGrid('2026-12-22'),p={color:'purple',mode:'border',label:'تمرکز خلاق'};
 const looks=Object.fromEntries([5,6,7,9,10].map(i=>[g[i],p]));
 const {bands,covered}=calendarBands(g,looks,g[0]);
 assert.deepEqual(bands.map(x=>[x.row,x.start,x.span,x.label]),[[1,6,2,p.label],[2,3,2,p.label]]);
 assert.equal(covered.has(g[7]),false);
});
test('default color titles receive the same treatment without hardcoded gold',()=>{
 const g=monthGrid('2026-12-22'),p={color:'green',mode:'fill'};
 assert.equal(annualBands(g,{[g[0]]:p,[g[7]]:p},g[0]).bands[0].label,'روز سبز');
});