import test from 'node:test';
import assert from 'node:assert/strict';
import {rescheduleTasks,continueTasks} from './app/desk-reschedule.mjs';
import {applies} from './app/dates.mjs';
import {dueDeskReminders} from './app/desk-reminders.mjs';
import {taskProgress} from './app/activity-metrics.mjs';
import {undoPatch,reverseUndo} from './app/desk-undo.mjs';
const a='2026-12-25',b='2026-12-26',c='2026-12-27';
const data=items=>({items,done:{},passes:{}});
const task=(id,extra={})=>({id,kind:'task',day:a,name:id,time:'09:00',...extra});
test('move single task and retain identity, metadata, notes and undo',()=>{
 const original=data([task('x',{body:'work',links:['n'],cat:'work'}),{id:'n',kind:'note',day:a}]);
 const got=rescheduleTasks(original,['x@'+a],b);
 assert.equal(got.moved,1);assert.equal(got.error,null);assert.deepEqual(got.data.items,[{...original.items[0],day:b},original.items[1]]);
 assert.equal(taskProgress(got.data.items,{}, {},a).total,0);
 assert.equal(taskProgress(got.data.items,{}, {},b).pending,1);
 assert.deepEqual(reverseUndo(got.data,undoPatch(original,got.data)),original);
 assert.equal(dueDeskReminders(got.data,new Date(a+'T05:30:00Z')).length,0);
 assert.equal(dueDeskReminders(got.data,new Date(b+'T05:30:00Z')).length,1);
});
test('bulk move preserves unselected shared dates and occurrence history',()=>{
 const original=data([task('x',{scheduledDays:[a,b,c]}),task('y')]);
 original.done['x@'+c]=true;
 const got=rescheduleTasks(original,['x@'+a,'y@'+a],b);
 assert.equal(got.moved,2);assert.equal(got.merged,1);
 assert.deepEqual(got.data.items[0].scheduledDays,[b,c]);assert.equal(got.data.items[1].day,b);assert.equal(got.data.done,original.done);
});
test('daily series moves only the selected instance and combines existing destination',()=>{
 const original=data([task('x',{repeat:'daily',repeatUntil:c})]);
 const {data:next,merged}=rescheduleTasks(original,['x@'+a],b);
 assert.equal(merged,1);assert.equal(next.items[0].day,a);assert.equal(next.items[0].repeat,'daily');
 assert.equal(applies(next.items[0],a),false);assert.equal(applies(next.items[0],b),true);assert.equal(applies(next.items[0],c),true);
});
test('weekly exception moves without shifting anchor; a skipped destination is restored',()=>{
 const original=data([task('x',{repeat:'weekly',weekdays:[6],skippedDays:[b]})]);
 const {data:next}=rescheduleTasks(original,['x@'+a],b);
 assert.equal(next.items[0].day,a);assert.equal(applies(next.items[0],a),false);assert.equal(applies(next.items[0],b),true);assert.equal(applies(next.items[0],'2027-01-01'),true);
});
test('cannot move resolved, invalid, archived, or stale source or overwrite resolved destination',()=>{
 const original=data([task('x'),task('y',{archived:true})]); original.done['x@'+b]=true;
 for(const [keys,dest,error] of [[['x@'+a],b,'resolved'],[['x@'+a],a,'same'],[['x@'+a],'2026-02-31','date'],[['y@'+a],b,'changed'],[['x@'+c],b,'changed']]){
  const got=rescheduleTasks(original,keys,dest);assert.equal(got.error,error);assert.equal(got.data,original);
 }
 original.passes['x@'+a]={reason:'done'};assert.equal(rescheduleTasks(original,['x@'+a],c).error,'changed');
});
test('a bulk conflict is atomic and selecting different occurrences of same task does not duplicate it',()=>{
 const original=data([task('x',{scheduledDays:[a,b]}),task('y')]);
 original.passes['y@'+c]={reason:'past'};
 assert.equal(rescheduleTasks(original,['x@'+a,'y@'+a],c).data,original);
 const got=rescheduleTasks(original,['x@'+a,'x@'+b],c);
 assert.equal(got.merged,1);assert.equal(got.moved,2);assert.equal(got.data.items[0].day,c);assert.equal(got.data.items[0].scheduledDays,undefined);
});

test('continue a completed or excused task on a different day without altering source outcome or identity',()=>{
 const original=data([task('x',{body:'work',links:['n'],cat:'work'}),task('y')]);
 original.done['x@'+a]=true;original.passes['y@'+a]={reason:'excused'};
 const got=continueTasks(original,['x@'+a,'y@'+a],b);
 assert.equal(got.added,2);assert.equal(got.error,null);assert.equal(got.data.done,original.done);assert.equal(got.data.passes,original.passes);
 assert.deepEqual(got.data.items[0].scheduledDays,[a,b]);assert.equal(got.data.items[0].id,'x');assert.equal(got.data.items[0].body,'work');
 assert.equal(taskProgress(got.data.items,got.data.done,got.data.passes,a).completed,1);
 assert.equal(taskProgress(got.data.items,got.data.done,got.data.passes,a).passed,1);
 assert.equal(taskProgress(got.data.items,got.data.done,got.data.passes,b).pending,2);
 assert.deepEqual(reverseUndo(got.data,undoPatch(original,got.data)),original);
 assert.equal(dueDeskReminders(got.data,new Date(b+'T05:30:00Z')).length,2);
});
test('continue a daily task only if there is not already an occurrence, and respect completed destination',()=>{
 const original=data([task('x',{repeat:'daily',skippedDays:[b]})]);
 const added=continueTasks(original,['x@'+a],b);
 assert.equal(added.added,1);assert.equal(added.data.items[0].day,a);assert.equal(added.data.items[0].repeat,'daily');
 assert.equal(applies(added.data.items[0],a),true);assert.equal(applies(added.data.items[0],b),true);assert.equal(applies(added.data.items[0],c),true);
 assert.equal(continueTasks(added.data,['x@'+a],b).error,'exists');
 original.done['x@'+b]=true;
 assert.equal(continueTasks(original,['x@'+a],b).data,original);
});
test('group continuation deduplicates selected occurrences of the same task and preserves all previous dates',()=>{
 const original=data([task('x',{scheduledDays:[a,b]}),task('y',{scheduledDays:[a,c]})]);
 const got=continueTasks(original,['x@'+a,'x@'+b,'y@'+a],c);
 assert.equal(got.added,1);assert.equal(got.skipped,1);assert.deepEqual(got.data.items[0].scheduledDays,[a,b,c]);
 assert.equal(got.data.items[1],original.items[1]);
 assert.equal(continueTasks(original,['x@'+a,'unknown@'+a],c).error,'changed');
 assert.equal(continueTasks(original,['x@'+a],'2026-02-31').error,'date');
});
