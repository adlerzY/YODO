import test from 'node:test';
import assert from 'node:assert/strict';
import {skipCloudRead} from './app/cloud/desk-sync-policy.mjs';
import {entriesByDay} from './app/desk-calendar-index.mjs';
import {applies,add} from './app/dates.mjs';

test('only automatic unchanged requests can be skipped, never edits or manual sync',()=>{
 const base={sameHash:true,lastContact:1000,now:2000,automatic:true};
 assert.equal(skipCloudRead(base),true);
 assert.equal(skipCloudRead({...base,sameHash:false}),false);
 assert.equal(skipCloudRead({...base,automatic:false}),false);
 assert.equal(skipCloudRead({...base,lastContact:null,dirtyOnly:true}),false);
 assert.equal(skipCloudRead({...base,now:20000}),false);
 assert.equal(skipCloudRead({...base,now:20000,dirtyOnly:true}),true);
});
test('indexed month is exactly the original scan, including historical states, skipped dates, notes and order',()=>{
 const day='2026-12-25',dates=Array.from({length:42},(_,i)=>add(day,i-10));
 const items=[
  {id:'single',day,kind:'task'}, {id:'daily',day,kind:'task',repeat:'daily',skippedDays:[add(day,1)]},
  {id:'note',day,kind:'note',scheduledDays:[day,add(day,3)]}, {id:'weekly',day,kind:'task',repeat:'weekly'},
  {id:'hidden',day,kind:'task',archived:true}, {id:'monthly',day,kind:'task',repeat:'monthly'},
  ...Array.from({length:500},(_,i)=>({id:'i'+i,kind:'task',day:add(day,i%58-30),scheduledDays:i%7===0?[add(day,i%58-30),day]:undefined}))
 ];
 const completed={['single@'+add(day,4)]:true,['hidden@'+day]:true,['daily@'+add(day,1)]:true};
 const passes={['note@'+add(day,8)]:{reason:'historical'}};
 const original=Object.fromEntries(dates.map(k=>[k,items.filter(i=>!i.archived&&(completed[i.id+'@'+k]||passes[i.id+'@'+k]||applies(i,k)))]));
 assert.deepEqual(entriesByDay(items,completed,passes,dates),original);
});
