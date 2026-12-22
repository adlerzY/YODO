import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {taskProgress,progressByDay} from '../app/activity-metrics.mjs';
import {add} from '../app/dates.mjs';

const days=Array.from({length:365},(_,i)=>add('2026-01-01',i));
const items=Array.from({length:500},(_,i)=>({id:String(i),day:days[i%365],kind:'task',repeat:i%20?'none':'weekly'}));
const scan=()=>Object.fromEntries(days.map(day=>[day,taskProgress(items,{},{},day)]));
const index=()=>progressByDay(items,{},{},days);
assert.deepEqual(index(),scan());
function median(fn){
 const runs=Array.from({length:7},()=>{const start=performance.now();fn();return performance.now()-start});
 return runs.sort((a,b)=>a-b)[3].toFixed(1);
}
console.log('500 tasks, 365 days, median of 7 runs (ms)',{scan:median(scan),index:median(index)});
