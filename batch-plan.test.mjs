import test from 'node:test';
import assert from 'node:assert/strict';
import {applyBatchPlan,batchTime} from './app/batch-plan.mjs';
import {applies,explicitDays} from './app/dates.mjs';
import {taskProgress} from './app/activity-metrics.mjs';
import {dayStyle,dayCaption,normalizeSwatch} from './app/day-look.mjs';

test('batch freezes exact selected dates with an automatic end date and no implicit recurrence',()=>{
 const days=['2026-12-29','2026-12-22','2026-12-22'];
 assert.deepEqual(batchTime(days),{start:'2026-12-22',end:'2026-12-29',count:2});
 const data={items:[],done:{},dayLooks:{'2026-12-23':{color:'gold',mode:'border'}}};
 let i=0;
 const plan={color:{id:'custom',mode:'fill',label:'تمرکز',swatch:{name:'شاه‌توتی',hex:'#6550A5'}},task:{kind:'task',name:'تمرین'},category:{id:'english'}};
 const result=applyBatchPlan(data,days,plan,{newId:()=>++i});
 assert.equal(data.items.length,0);
 assert.deepEqual(result.items.map(x=>[x.day,x.cat,x.repeat,x.scheduledDays]),[['2026-12-22','english','none',['2026-12-22','2026-12-29']]]);
 assert.equal(applies(result.items[0],'2026-12-29'),true);
 assert.equal(applies(result.items[0],'2026-12-23'),false);
 assert.equal(result.dayLooks['2026-12-23'].color,'gold');
 assert.equal(result.dayLooks['2026-12-29'].label,'تمرکز');
 assert.equal(result.dayPalette.custom.hex,'#6550a5');
 assert.equal(result.dayCategories['2026-12-22'],'english');
 assert.deepEqual(dayStyle(result.dayLooks['2026-12-29']),{'--day-mark':'#6550a5'});
 assert.equal(dayCaption({...result.dayLooks['2026-12-29'],label:''}),'روز شاه‌توتی');
});
test('invalid custom CSS cannot become a day color; no stages means no writes',()=>{
 assert.equal(normalizeSwatch({name:'invalid',hex:'red;display:none'}),null);
 assert.equal(dayStyle({color:'unknown',mode:'fill',swatch:{name:'invalid',hex:'nope'}}),undefined);
 const data={items:[],done:{}}; assert.equal(applyBatchPlan(data,['2026-12-22'],{},{}),data);
});
test('a staged pass is rechecked against the final selected days',()=>{
 const data={items:[{id:'a',kind:'task',day:'2026-12-22',repeat:'daily'}],done:{'a@2026-12-23':true}};
 const next=applyBatchPlan(data,['2026-12-22','2026-12-23'],{task:{kind:'pass',reason:'لغو شد',keys:['a@2026-12-22','a@2026-12-23','a@2026-12-24']}},{now:'2026-12-26',at:'test'});
 assert.deepEqual(Object.keys(next.passes),['a@2026-12-22']);
});
import {annualBands} from './app/annual-bands.mjs';
test('explicit group icon persists on each date and on the joined annual label',()=>{
 const first='2026-12-22',second='2026-12-29',chart=Array(14).fill(null);
 chart[1]=first;chart[8]=second;
 const data={dayLooks:{[first]:{color:'red',mode:'border',icon:'gift'}}};
 const result=applyBatchPlan(data,[second,first],{color:{id:'gold',mode:'fill',label:'گروه',icon:'mark-v1'}},{newId:()=> 'batch-topic'});
 const restored=JSON.parse(JSON.stringify(result));
 assert.equal(restored.dayLooks[first].icon,'mark-v1');
 assert.equal(restored.dayLooks[second].icon,'mark-v1');
 const joined=annualBands(chart,restored.dayLooks,'2026-12-21');
 assert.equal(joined.bands.length,1);assert.equal(joined.bands[0].icon,'mark-v1');
});

test('reference an existing note from many dates without cloning or modifying its content',()=>{
 const item={id:'note-1',kind:'note',document:true,links:['other'],body:'shared',day:'2026-12-29',repeat:'none',skippedDays:['2026-12-22','2026-12-26']};
 const data={items:[item],done:{}};
 const plan={task:{kind:'existing',sourceId:'note-1'}};
 const next=applyBatchPlan(data,['2026-12-22','2027-01-03','bad date'],plan,{newId:()=>assert.fail('reusing must not create an ID')});
 assert.equal(next.items.length,1);
 assert.deepEqual(next.items[0],{...item,day:'2026-12-22',scheduledDays:['2026-12-22','2026-12-29','2027-01-03'],skippedDays:['2026-12-26']});
 assert.equal(applies(next.items[0],'2026-12-22'),true);
 assert.equal(applyBatchPlan(next,['2026-12-22'],plan,{}),next);
 assert.equal(applyBatchPlan(next,['2026-12-22'],{task:{kind:'existing',sourceId:'missing'}},{}),next);
});
test('reusing a recurring task keeps its schedule plus the explicit dates and isolated occurrence status',()=>{
 const item={id:'task-1',name:'Repeat',kind:'task',day:'2026-12-22',repeat:'weekly',repeatUntil:'2026-12-29'};
 const data={items:[item],done:{'task-1@2026-12-22':true},passes:{}};
 const next=applyBatchPlan(data,['2026-12-21','2027-01-06'],{task:{kind:'existing',sourceId:item.id}},{});
 const same=next.items[0];
 assert.equal(same.day,item.day);
 assert.equal(same.repeatUntil,item.repeatUntil);
 assert.deepEqual(explicitDays(same),['2026-12-21','2027-01-06']);
 assert.equal(applies(same,'2026-12-29'),true);
 assert.equal(applies(same,'2027-01-06'),true);
 assert.equal(applies(same,'2027-01-05'),false);
 assert.equal(applies({...same,skippedDays:['2027-01-06']},'2027-01-06'),false);
 assert.equal(taskProgress(next.items,next.done,next.passes,'2026-12-22').rows[0].status,'done');
 assert.equal(taskProgress(next.items,next.done,next.passes,'2027-01-06').rows[0].status,'pending');
});
