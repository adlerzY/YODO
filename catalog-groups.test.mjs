import test from 'node:test';
import assert from 'node:assert/strict';
import {groupCatalog} from './app/catalog-groups.mjs';

const p=(id,day,patch={})=>({id,item:{id,day,name:'پوست',kind:'task',cat:'learn',...patch},occurrences:[{key:id,day}]});
test('equivalent catalog entries share a display row that retains their independent records',()=>{
 const groups=groupCatalog([p('a','2026-12-22'),p('b','2026-12-29'),p('c','2027-01-05'),p('d','2026-12-23',{body:'معنای متفاوت'}),p('e','2026-12-22',{repeat:'weekly'})]);
 assert.equal(groups.length,3);
 assert.deepEqual(groups[0].occurrences.map(o=>o.key),['a','b','c']);
 assert.match(groups[0].summary,/سه‌شنبه‌ها/);
 assert.equal(groups[2].programs.length,1);
});
test('contiguous and irregular dates receive different summaries',()=>{
 const g=(a)=>groupCatalog(a.map((day,i)=>p(String(i),day)))[0].summary;
 assert.match(g(['2026-12-22','2026-12-23','2026-12-24']),/پشت‌سرهم/);
 assert.match(g(['2026-12-22','2026-12-24','2026-12-27','2026-12-28']),/روزهای متغیر/);
});
test('a shared note is one catalog program with its independent display dates',()=>{
 const first=p('a','2026-12-22',{kind:'note',scheduledDays:['2026-12-22','2026-12-23','2026-12-24']});
 const second=p('b','2026-12-22',{kind:'note',scheduledDays:['2026-12-22','2026-12-25']});
 const groups=groupCatalog([first,second],'en');
 assert.equal(groups.length,2);
 assert.equal(groups[0].programs.length,1);
 assert.equal(groups[0].dayCount,3);
 assert.deepEqual(groups[0].displayDates.map(({item,day})=>[item.id,day]),first.item.scheduledDays.map(day=>['a',day]));
 assert.match(groups[0].summary,/consecutive days/);
});

