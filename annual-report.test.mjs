import assert from 'node:assert/strict';
import test from 'node:test';
import {annualReportCsv,buildAnnualReport,buildPerformanceReport,filterAnnualReport} from './app/annual-report.mjs';

const days=['2026-12-19','2026-12-20','2026-12-21','2026-12-22','2026-12-23'];
const base={dates:days,now:'2026-12-22',items:[{id:'a',kind:'task',name:'کار اصلی',day:days[0],repeat:'daily'},{id:'b',kind:'task',name:'کار دوم',day:days[1],repeat:'none'},{id:'archive',kind:'task',name:'کار قدیمی',day:days[0],repeat:'daily',archived:true},{id:'note',kind:'note',name:'یادداشت',day:days[0],repeat:'none'}],done:{['a@'+days[0]]:true},passes:{['a@'+days[0]]:{reason:'نباید با انجام‌شده تداخل کند'},['a@'+days[2]]:{reason:'مرخصی'},['a@'+days[3]]:{reason:'بیماری'},['a@'+days[4]]:{reason:'آینده'},['archive@'+days[2]]:{reason:'کار آرشیوشده'},['note@'+days[0]]:{reason:'یادداشت نباید وارد شود'}}};
test('annual report only lists unfinished past tasks and pass records through today',()=>{
  const report=buildAnnualReport(base);
  assert.deepEqual(report.map(d=>[d.day,d.pass,d.unfinished]),[[days[3],1,0],[days[2],2,0],[days[1],0,2]]);
  assert.ok(report[1].entries.some(e=>e.reason==='کار آرشیوشده'));
  assert.ok(!report.some(d=>d.entries.some(e=>e.id==='note')));
});
test('filters restrict rows without changing daily totals',()=>{
  const report=buildAnnualReport({...base,done:{},passes:{['a@'+days[1]]:{reason:'تست'}}});
  const filtered=filterAnnualReport(report,'pass');
  assert.equal(filtered.length,1);assert.equal(filtered[0].pass,1);assert.equal(filtered[0].unfinished,1);assert.equal(filtered[0].entries[0].reason,'تست');
  assert.ok(filterAnnualReport(report,'unfinished').every(d=>d.entries.every(e=>e.status==='unfinished')));
  assert.equal(filterAnnualReport(report,'all'),report);
});
test('CSV has BOM, Persian labels, escaped quotes, and formula neutralization',()=>{
  const csv=annualReportCsv([{day:days[2],entries:[{name:' =1+1',reason:'a "q", x\n2',status:'pass'},{name:'\tcmd',reason:'＠something',status:'unfinished'}]}]);
  assert.equal(csv.charCodeAt(0),0xFEFF);
  assert.match(csv,/تاریخ شمسی/);assert.match(csv,/"' =1\+1"/);assert.match(csv,/"a ""q"", x\n2"/);assert.match(csv,/"'\tcmd"/);assert.match(csv,/"'＠something"/);assert.match(csv,/\r\n$/);
});

test('performance counts actual outcomes by occurrence and excludes notes, future, skipped and open today',()=>{
 const report=buildPerformanceReport({...base,days:10,items:base.items.map(item=>({...item,cat:item.id==='a'?'work':''})).concat({id:'c',kind:'task',day:days[0],repeat:'daily',repeatUntil:days[2],skippedDays:[days[1]]})});
 const week=report.week[0];
 assert.deepEqual([week.start,week.end,week.done,week.missed,week.excused,week.total],[days[0],days[3],1,4,3,8]);
 assert.deepEqual(week.categories.find(c=>c.id==='work'),{id:'work',done:1,missed:1,excused:2,total:4});
 assert.equal(report.month.reduce((n,period)=>n+period.total,0),week.total);
});
test('performance uses Saturday weeks and Persian months, with partial current periods',()=>{
 const report=buildPerformanceReport({now:'2026-03-22',days:4,items:[{id:'a',kind:'task',day:'2026-03-19',repeat:'daily'}]});
 assert.deepEqual(report.week.map(({key,start,end,missed})=>[key,start,end,missed]),[['2026-03-21','2026-03-21','2026-03-22',1],['2026-03-14','2026-03-19','2026-03-20',2]]);
 assert.deepEqual(report.month.map(({key,missed})=>[key,missed]),[['2026-03-21',1],['2026-02-20',2]]);
 assert.deepEqual(buildPerformanceReport({}),{week:[],month:[]});
});

test('English reports use Gregorian periods, Sunday weeks and readable CSV dates',()=>{
 const report=buildPerformanceReport({now:'2024-03-03',days:4,lang:'en'});
 assert.deepEqual(report.month.map(b=>b.key),['2024-03-01','2024-02-01']);
 assert.deepEqual(report.week.map(b=>b.key),['2024-03-03','2024-02-25']);
 const text=annualReportCsv([{day:'2024-02-29',entries:[{name:'Review',status:'unfinished',reason:''}]}],'en');
 assert.match(text,/February 29, 2024/);
 assert.match(text,/2024-02-29/);
});
