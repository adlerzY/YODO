import test from 'node:test';
import assert from 'node:assert/strict';
import {dayBandOutline} from './app/day-band-outline.mjs';
test('outline is one closed path with four slope transitions and two rounded end caps',()=>{
 const path=dayBandOutline(180,72);
 assert.equal((path.match(/\bM\b/g)||[]).length,1);assert.equal((path.match(/\bC\b/g)||[]).length,4);assert.equal((path.match(/\bA\b/g)||[]).length,2);assert.match(path,/ Z$/);
 assert.match(path,/54 \.5 H 126/);
});
test('outline remains bounded with a wider title than its band',()=>{
 for(const w of [4,8,19.5,50,180]){
  const d=dayBandOutline(w,300);
  assert.ok(d&&!d.includes('NaN'));assert.match(d,/ Z$/);
  for(const entry of d.matchAll(/(-?\d+(?:\.\d+)?) (?:\.5|6\.35|9\.65|15\.5)(?= |$)/g))assert.ok(Number(entry[1])>=0&&Number(entry[1])<=w);
 }
 assert.equal(dayBandOutline(0,200),'');
});
