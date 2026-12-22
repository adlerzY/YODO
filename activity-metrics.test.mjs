import test from 'node:test';
import assert from 'node:assert/strict';
import {taskProgress,applyPasses} from './app/activity-metrics.mjs';
const date='2026-12-22', x=id=>({id,day:date,kind:'task',repeat:'none',time:''});
test('partial days do not show check; justified passes are not completed work',()=>{let p=taskProgress([x('a'),x('b'),x('c')],{'a@2026-12-22':true},{'b@2026-12-22':{reason:'away'}},date);assert.deepEqual([p.completed,p.passed,p.pending,p.badge],[1,1,1,null]);p=taskProgress([x('a'),x('b')],{'a@2026-12-22':true},{'b@2026-12-22':{reason:'away'}},date);assert.equal(p.badge,'pass');assert.equal(p.ratio,'۱/۲');assert.equal(taskProgress([x('a')],{'a@2026-12-22':true},{},date).badge,'done');});
test('each activity has a stroke even when colors match; notes are not tasks',()=>{const p=taskProgress([ {...x('a'),cat:'arena'},{...x('b'),cat:'arena'},{...x('note'),kind:'note'}],{},{},date);assert.equal(p.rows.length,2);});
test('cannot pass completed tasks or submit a blank reason',()=>{assert.deepEqual(applyPasses({}, {},['a'],'   ','x'),{});assert.deepEqual(applyPasses({a:true},{},['a','b'],' away ','x'),{b:{reason:'away',at:'x'}});});

import {annualChecklistStatus} from './app/activity-metrics.mjs';
test('annual checklist only marks past days with tasks; pending outranks passes',()=>{
 const day='2026-12-20',today='2026-12-22',a={id:'a',kind:'task',day},b={id:'b',kind:'task',day},pass={'b@2026-12-20':{reason:'جابه‌جایی'}};
 assert.equal(annualChecklistStatus(day,today,taskProgress([a,b],{},pass,day)),'missed');
 assert.equal(annualChecklistStatus(day,today,taskProgress([a,b],{'a@2026-12-20':true},pass,day)),'pass');
 assert.equal(annualChecklistStatus(day,today,taskProgress([a,b],{'a@2026-12-20':true,'b@2026-12-20':true},pass,day)),'done');
 assert.equal(annualChecklistStatus(day,today,taskProgress([{...a,kind:'note'}],{}, {},day)),null);
 assert.equal(annualChecklistStatus(today,today,{total:1,pending:0,passed:0}),null);
 assert.equal(annualChecklistStatus('2026-12-23',today,{total:1,pending:1,passed:0}),null);
});


import {progressByDay} from './app/activity-metrics.mjs';
test('annual index matches per-day results for exceptions, historical statuses and ties',()=>{
 const day='2026-03-20',extra='2026-03-21',last='2026-03-22';
 const items=['none','daily','monthly','yearly','weekly','bimonthly'].map((repeat,i)=>({id:String(i),day,kind:'task',repeat,skippedDays:[extra],scheduledDays:[last]}));
 items.push({id:'archived',day,kind:'task',archived:true},{id:'note',day,kind:'note'});
 const done={['archived@'+extra]:true,['1@'+extra]:true};
 const passes={['0@'+extra]:{reason:'QA'}};
 const dates=[null,day,extra,last,'2026-04-20'];
 assert.deepEqual(progressByDay(items,done,passes,dates),Object.fromEntries(dates.filter(Boolean).map(k=>[k,taskProgress(items,done,passes,k)])));
});
