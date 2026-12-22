import test from 'node:test';
import assert from 'node:assert/strict';
import {dateSummary,searchGroups,unifiedSearchGroups} from './app/search-groups.mjs';
const a=(id,day,body='',rest={})=>({id,day,body,name:'روز طلایی',kind:'task',cat:'personal',...rest});
test('groups identical entries but not unrelated content, kinds or archive state',()=>{const r=searchGroups([a('a','2026-12-19'),a('b','2026-12-20'),a('c','2026-12-21','different'),a('d','2026-12-21','',{archived:true})],'روز');assert.equal(r.length,3);assert.equal(r.find(g=>g.list.length===2).list[0].id,'a');});
test('distinguishes consecutive, weekly, scattered and actual recurrence',()=>{assert.match(dateSummary([a('a','2026-12-19'),a('b','2026-12-20')]),/پشت‌سرهم/);assert.match(dateSummary([a('a','2026-12-19'),a('b','2026-12-26'),a('c','2027-01-02')]),/شنبه‌ها/);assert.match(dateSummary([a('a','2026-12-19'),a('b','2026-12-21'),a('c','2026-12-26'),a('d','2027-01-02')]),/تاریخ‌های پراکنده/);assert.match(dateSummary([a('a','2026-12-19','',{repeat:'weekly',weekdays:[0,4]})]),/شنبه و چهارشنبه/);});

test('unified results show one title across kinds and archives, preferring the current scope for equal matches',()=>{
 const items=[a('task','2026-12-19','',{name:'Weekly plan'}),a('note','2026-12-18','Reference',{name:'weekly plan',kind:'note'}),a('archive','2026-12-17','',{name:'Weekly Plan',archived:true})];
 const boards=[{id:'board',name:'Weekly Plan'}];
 for(const [scope,id] of [['desk','task'],['bank','note'],['archive','archive'],['board','board']]){
  const groups=unifiedSearchGroups({items,boards,scope,query:'Weekly Plan'});
  assert.equal(groups.length,1);assert.equal(groups[0].rows.length,4);assert.equal(groups[0].rows[0].item.id,id);
 }
});
test('unified results rank exact titles above body hits and support a specific recurring occurrence',()=>{
 const items=[a('body','2026-12-19','Training plan',{name:'Exercise'}),a('trend','2026-12-19','',{name:'Training plan',repeat:'weekly',repeatUntil:'2026-12-28',skippedDays:['2026-12-26']})];
 assert.deepEqual(unifiedSearchGroups({items,query:'Training plan'}).map(g=>g.rows[0].item.id),['trend','body']);
 assert.equal(unifiedSearchGroups({items,query:'Training 2026-12-26'}).length,0);
 assert.equal(unifiedSearchGroups({items,query:'Training 2026-12-19'})[0].rows[0].day,'2026-12-19');
 assert.equal(unifiedSearchGroups({items:[{...items[1],skippedDays:[]}],query:'Training 2026-12-26'})[0].rows[0].day,'2026-12-26');
 assert.equal(unifiedSearchGroups({items,query:'Training unknown'}).length,0);
});

test('shared title and body search returns one entity and explicit dates match secondary placements',()=>{
 const days=['2026-12-22','2026-12-23','2026-12-24'];
 const note=a('shared',days[0],'Shared reference',{kind:'note',scheduledDays:days});
 const groups=unifiedSearchGroups({items:[note],query:'shared reference',scope:'bank'});
 assert.equal(groups.length,1);
 assert.equal(groups[0].rows.length,1);
 assert.deepEqual(groups[0].rows[0].days,days);
 const matched=unifiedSearchGroups({items:[note],query:'reference 2026-12-24'})[0].rows[0];
 assert.equal(matched.item,note);
 assert.equal(matched.day,days[2]);
 assert.deepEqual(matched.days,[days[2]]);
 assert.equal(unifiedSearchGroups({items:[note],query:'reference 2026-12-25'}).length,0);
 assert.match(dateSummary([note],'en'),/3 consecutive days/);
});

