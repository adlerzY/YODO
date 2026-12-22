import test from 'node:test';
import assert from 'node:assert/strict';
import {monthGrid,monthNext,parts,yearGrid,applies,marks} from './app/dates.mjs';
test('Jalali dates and six-row month',()=>{assert.equal(parts('2026-03-21').month,1);assert.equal(monthNext('2026-03-21',1),'2026-04-21');assert.equal(monthGrid('2026-12-22').length,42);});
test('Activity grids contain precisely 365 days',()=>{for(const k of ['2026-12-22','2026-12-19','2026-12-18','2024-02-29']){const g=yearGrid(k);assert.equal(g.length%7,0);assert.equal(g.filter(Boolean).length,365);assert.equal(g.filter(Boolean).at(-1),k)}});
test('Occurrence and completion stay separate',()=>{const a={id:'a',kind:'task',day:'2026-12-22',repeat:'weekly'};assert.equal(applies(a,'2026-12-29'),true);assert.equal(applies(a,'2026-12-28'),false);assert.equal(marks([a],{'a@2026-12-22':true},'2026-12-29').length,0)});
test('Persian month lengths clamp recurring date',()=>{const a={kind:'task',day:'2026-08-22',repeat:'monthly'};assert.equal(parts(a.day).day,31);assert.equal(applies(a,'2026-10-22'),true);assert.equal(applies(a,'2026-10-21'),false)});

test('weekly repeat accepts multiple Persian weekdays and stops at inclusive end',()=>{const a={kind:'task',day:'2026-12-19',repeat:'weekly',weekdays:[0,4],repeatUntil:'2026-12-26'};for(const k of ['2026-12-19','2026-12-23','2026-12-26'])assert.equal(applies(a,k),true,k);for(const k of ['2026-12-16','2026-12-24','2026-12-30'])assert.equal(applies(a,k),false,k);});
test('second and last Thursdays are calculated within a Persian month',()=>{const a={kind:'task',day:'2026-12-22',repeat:'monthly',monthMode:'nth',monthOrdinal:2,weekdays:[5]};assert.equal(applies(a,'2026-12-31'),true);assert.equal(applies(a,'2026-12-24'),false);assert.equal(applies({...a,monthOrdinal:-1},'2027-01-14'),true);assert.equal(applies({...a,monthOrdinal:-1},'2027-01-07'),false);});
test('bimonthly selected weekdays skip intermediate Persian months',()=>{const a={kind:'task',day:'2026-12-22',repeat:'bimonthly',monthMode:'all',weekdays:[5]};assert.equal(applies(a,'2026-12-24'),true);assert.equal(applies(a,'2027-01-28'),false);assert.equal(applies(a,'2027-02-25'),true);});


test('rolling annual overview covers three Persian months back and nine ahead, with week alignment',async()=>{
 const {annualOverview,monthOffset}=await import('./app/dates.mjs');
 for(const k of ['2026-12-22','2026-08-22','2024-02-29','2026-03-21']){
  const a=annualOverview(k), days=a.filter(Boolean);
  assert.equal(a.length%7,0);assert.equal(days[0],monthOffset(k,-3));
  assert.equal(days.at(-1),new Date(new Date(monthOffset(k,9)+'T12:00Z').getTime()-86400000).toISOString().slice(0,10));
  assert.ok(days.indexOf(k)>=87&&days.indexOf(k)<=96);
  assert.ok(days.length>=364&&days.length<=367);
 }
});

test('annual pages meet at exactly the next day, including leap-date anchors',async()=>{const {annualOverview,add}=await import('./app/dates.mjs');for(const day of ['2025-03-20','2026-03-20','2026-12-22','2026-09-22']){const a=annualOverview(day,0).filter(Boolean);const b=annualOverview(day,1).filter(Boolean);const p=annualOverview(day,-1).filter(Boolean);assert.equal(add(a.at(-1),1),b[0]);assert.equal(add(p.at(-1),1),a[0]);}});

import {annualBounds,fitAnnualMonths,annualOverview} from './app/dates.mjs';
test('annual width keeps full desktop range and shrinks predictably on narrow screens',()=>{
 const widths=[260,380,720,950,1250,1800],spans=widths.map(fitAnnualMonths);
 assert.equal(spans[0],1);assert.equal(spans[1],2);assert.equal(spans.at(-1),12);
 assert.deepEqual(spans,[...spans].sort((a,b)=>a-b));
 for(const [i,span] of spans.entries()){
  if(span>1)assert.ok(48+27*(Math.ceil((span*31+6)/7)+2)<=widths[i]);
 }
});
test('responsive annual pages preserve today and strictly adjacent date ranges',()=>{
 for(const day of ['2026-03-20','2026-12-22','2027-02-13'])for(let span=1;span<=12;span++){
  const center=annualBounds(day,0,span),prev=annualBounds(day,-1,span),next=annualBounds(day,1,span);
  assert.ok(center.start<=day&&day<center.end);
  assert.equal(prev.end,center.start);assert.equal(center.end,next.start);
  assert.ok(annualOverview(day,0,span).includes(day));
 }
});


import {annualWeekView,fitAnnualColumns} from './app/dates.mjs';
test('annual resize removes at most one date week for each lost column',()=>{
 for(const day of ['2026-03-20','2026-12-22','2027-02-13']){
  let prev=annualWeekView(day,0,56);
  for(let cols=55;cols>=3;cols--){
   const next=annualWeekView(day,0,cols);
   assert.ok(next.dates.includes(day));
   assert.ok(next.chart.length/7<=cols);
   assert.ok(prev.dates.length-next.dates.length<=7);
   assert.ok(next.dates.filter(Boolean).every(key=>prev.dates.includes(key)));
   prev=next;
  }
 }
 assert.equal(fitAnnualColumns(1000)-fitAnnualColumns(969),1);
});
test('compact annual arrows page all dates exactly once, including partial ends',()=>{
 for(const cols of [3,5,11,30,50]){
  const segments=[-2,-1,0,1,2].map(n=>annualWeekView('2026-12-22',n,cols));
  for(let i=0;i<segments.length;i++){
   const {dates,start,end}=segments[i], actual=dates.filter(Boolean);
   assert.equal(actual[0],start);
   assert.equal(new Date(Date.parse(actual.at(-1))+86400000).toISOString().slice(0,10),end);
   if(i>0)assert.equal(segments[i-1].end,start);
  }
 }
});


test('hidden annual chart and invalid width cannot produce an empty date range',()=>{
 for(const width of [NaN,Infinity,-Infinity,undefined,0,-10])assert.equal(fitAnnualColumns(width),56);
 for(const cols of [NaN,Infinity,-Infinity,0,-10,3.8,undefined])for(const page of [-1,0,1]){
  const view=annualWeekView('2026-12-22',page,cols);
  assert.ok(view.dates.some(Boolean));
  assert.ok(view.start<view.end);
  if(page===0)assert.ok(view.dates.includes('2026-12-22'));
 }
});
test('the desk rolls over at Tehran midnight regardless of host timezone',async()=>{
 const {today}=await import('./app/dates.mjs');
 assert.equal(today(new Date('2026-03-20T20:29:59Z')),'2026-03-20');
 assert.equal(today(new Date('2026-03-20T20:30:00Z')),'2026-03-21');
});

import {gregorianTitle,monthOffset,weekIndex,add} from './app/dates.mjs';
test('English dates use Gregorian boundaries and start on Sunday',()=>{
 const leap='2024-02-29';
 assert.equal(gregorianTitle(leap),'February 29, 2024');
 assert.deepEqual(parts(leap,'en'),{year:2024,month:2,day:29});
 assert.equal(monthGrid(leap,'en')[0],'2024-01-28');
 assert.equal(monthOffset('2024-01-31',1,'en'),leap);
 assert.equal(monthOffset(leap,12,'en'),'2025-02-28');
 assert.equal(monthNext('2024-01-22',-1,'en'),'2023-12-01');
 assert.equal(weekIndex('2024-03-03','en'),0);
 assert.equal(weekIndex('2024-03-03','fa'),1);
});
test('English annual pages remain contiguous through leap day and partial weeks',()=>{
 for(const columns of [3,9,24,56])for(const page of [-1,0,1]){
  const view=p=>annualWeekView('2024-02-29',p,columns,'en').dates.filter(Boolean);
  assert.equal(add(view(page).at(-1),1),view(page+1)[0]);
 }
});
test('Gregorian recurrence and existing Jalali schedules stay independent',()=>{
 const monthly={kind:'task',day:'2024-01-31',repeat:'monthly',repeatCalendar:'gregory'};
 assert.ok(applies(monthly,'2024-02-29'));
 assert.ok(!applies({...monthly,repeatCalendar:undefined},'2024-02-29'));
 assert.ok(applies({...monthly,repeat:'bimonthly'},'2024-03-31'));
 assert.ok(applies({...monthly,repeat:'yearly',day:'2024-02-29'},'2025-02-28'));
 assert.ok(applies({...monthly,monthMode:'nth',monthOrdinal:-1,weekdays:[1]},'2024-02-25'));
});
