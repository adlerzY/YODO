import test from 'node:test';
import assert from 'node:assert/strict';
import {projectCarryItems,carryDate,canEnableCarry,setTaskCompletion,canCheckTask} from './app/carry-forward.mjs';
import {taskProgress,progressByDay} from './app/activity-metrics.mjs';
import {entriesByDay} from './app/desk-calendar-index.mjs';
import {selectedOccurrences} from './app/annual-management.mjs';
import {completeSelected} from './app/desk-selection.mjs';
import {buildAnnualReport,buildPerformanceReport} from './app/annual-report.mjs';
import {isBackupData} from './app/desk-settings.mjs';
import {normalizeDeskEntries} from './app/desk-normalize-entries.mjs';
import {addOrScheduleEntry} from './app/desk-shared-entry.mjs';
import {continueTasks,rescheduleTasks} from './app/desk-reschedule.mjs';
import {scheduleItemOnDays,today} from './app/dates.mjs';
import {readDesk,writeDesk} from './app/desk-storage.mjs';
import {undoPatch,reverseUndo} from './app/desk-undo.mjs';

const start='2026-12-26',next='2026-12-27',last='2026-12-28',future='2026-12-29';
const item={id:'persistent',kind:'task',name:'Synthetic carry',body:'',cat:'',time:'',day:start,repeat:'none',carryForward:true};
const state=()=>({items:[{...item}],done:{},passes:{}});
test('one live item carries across several days without writes or copies',()=>{
 const d=state(),before=JSON.stringify(d);
 for(const now of [start,next,last]){
  const projection=projectCarryItems(d.items,d.done,now);
  assert.equal(projection.length,1);assert.equal(projection[0].id,item.id);assert.equal(projection[0].day,now);
  assert.equal(JSON.stringify(d),before);
  const x=progressByDay(d.items,d.done,d.passes,[start,next,last,future],now);
  for(const date of [start,next,last,future])assert.equal(x[date].total,date===now?1:0);
 }
});
test('completion records only the actual day; no false missed history',()=>{
 const d=state(),done=setTaskCompletion(d,item.id,last,true,last);
 assert.equal(done.items.length,1);assert.equal(done.items[0].day,last);assert.deepEqual(done.done,{[item.id+'@'+last]:true});
 assert.equal(taskProgress(done.items,done.done,done.passes,future,future).total,0);
 assert.equal(taskProgress(done.items,done.done,done.passes,last,future).completed,1);
 assert.equal(buildAnnualReport({dates:[start,next,last],now:future,...done}).length,0);
 const perf=buildPerformanceReport({now:future,...done,days:4,lang:'en'});
 assert.equal(perf.week.reduce((n,x)=>n+x.done,0),1);
 assert.equal(perf.week.reduce((n,x)=>n+x.missed,0),0);
});
test('reopen and undo are never a second item',()=>{
 const d=state(),done=setTaskCompletion(d,item.id,next,true,next),reopened=setTaskCompletion(done,item.id,next,false,last);
 assert.equal(reopened.items.length,1);assert.deepEqual(reopened.done,{});
 assert.equal(carryDate(reopened.items[0],reopened.done,last),last);
 assert.deepEqual(reverseUndo(done,undoPatch(d,done)),d);
});
test('future and historical uncompleted occurrences cannot be checked',()=>{
 const d=state();
 assert.equal(setTaskCompletion(d,item.id,start,true,last),d);
 const f={...d,items:[{...item,day:future}]};
 assert.equal(canCheckTask(f.items[0],future,{},last),false);
 assert.equal(setTaskCompletion(f,item.id,future,true,last),f);
});
test('day list, calendar, annual manager and batch check agree',()=>{
 const d=state();
 assert.deepEqual(entriesByDay(d.items,d.done,d.passes,[start,last],last)[start],[]);
 assert.equal(entriesByDay(d.items,d.done,d.passes,[start,last],last)[last][0].id,item.id);
 assert.deepEqual(selectedOccurrences(d,[start,last],last)[0].occurrences,[{day:last,key:item.id+'@'+last}]);
 const done=completeSelected(d,[item.id+'@'+last],last);
 assert.equal(done.items[0].day,last);assert.deepEqual(done.done,{[item.id+'@'+last]:true});
});
test('single-mode storage preserves old data and prevents repeat or multiple days',()=>{
 const d=state();assert.equal(isBackupData(d),true);
 assert.equal(isBackupData({...d,items:[{...item,repeat:'daily'}]}),false);
 assert.equal(isBackupData({...d,items:[{...item,scheduledDays:[start,next]}]}),false);
 const strings=new Map([['existing',JSON.stringify({items:[{...item,carryForward:undefined}],done:{}})]]);
 const storage={getItem:k=>strings.get(k)??null,setItem:(k,v)=>strings.set(k,v)};
 const old=readDesk(storage,'existing',()=>({items:[],done:{}}));
 assert.equal(old.invalid,false);assert.equal(writeDesk(storage,'existing',old,d),null);
 assert.deepEqual(readDesk(storage,'existing',()=>null).data,d);
});
test('explicitly distinct carry tasks never merge or get extra dates',()=>{
 const d=state(),other={...item,id:'another',day:next},regular={...item,id:'ordinary',carryForward:undefined};
 assert.equal(normalizeDeskEntries({...d,items:[item,other]}).items.length,2);
 assert.equal(addOrScheduleEntry([item],other).items.length,2);
 assert.equal(addOrScheduleEntry([item],regular).items.length,2);
 assert.equal(scheduleItemOnDays(item,[last]),item);
 assert.equal(continueTasks(d,[item.id+'@'+today()],future).data,d);
 assert.equal(rescheduleTasks(d,[item.id+'@'+today()],future).data,d);
 assert.equal(canEnableCarry({...regular,repeat:'daily'},d),false);
 assert.equal(canEnableCarry(regular,{done:{[regular.id+'@'+start]:true}}),false);
});
test('normal task remains on its original day and group completion still works',()=>{
 const ordinary={...item,id:'ordinary',carryForward:undefined,repeat:'none'},d={items:[ordinary,item],done:{},passes:{}};
 assert.equal(taskProgress(d.items,d.done,d.passes,start,last).total,1);
 assert.equal(taskProgress(d.items,d.done,d.passes,last,last).total,1);
 const result=completeSelected(d,[ordinary.id+'@'+start,item.id+'@'+last],last);
 assert.deepEqual(result.done,{[ordinary.id+'@'+start]:true,[item.id+'@'+last]:true});
 assert.equal(result.items.find(i=>i.id===ordinary.id).day,start);
});
