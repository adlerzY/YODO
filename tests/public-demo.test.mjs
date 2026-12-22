import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {anchor,entries,boards,categories} from '../docs/demo/fixture.mjs';
test('fixture is localized, typed, dated, and all canvas links resolve',()=>{
 const ids=new Set(entries.map(e=>e.id));assert.equal(ids.size,entries.length);
 assert.ok(entries.some(e=>e.day===anchor));assert.ok(entries.some(e=>e.archive));
 for(const entry of entries){
  assert.match(entry.day,/^\d{4}-\d{2}-\d{2}$/);
  assert.ok(categories[entry.cat]);
  assert.ok(entry.title.en&&entry.title.fa&&entry.body.en&&entry.body.fa);
 }
 for(const board of boards){
  const nodes=new Set(board.nodes.map(n=>n.id));
  for(const id of nodes)assert.ok(ids.has(id));
  for(const edge of board.edges)assert.ok(edge.every(id=>nodes.has(id)));
 }
});
test('all demo page assets are relative, available locally, and the viewer cannot write',async()=>{
 const base=new URL('../docs/demo/',import.meta.url),html=await readFile(new URL('index.html',base),'utf8'),js=await readFile(new URL('demo.mjs',base),'utf8');
 for(const [,asset] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  assert.ok(!asset.startsWith('/')&&!asset.startsWith('http'));
  assert.ok((await readFile(new URL(asset.startsWith('?')?'index.html':asset.endsWith('/')?asset+'index.html':asset,base))).length);
 }
 assert.doesNotMatch(js,/\b(fetch|localStorage|sessionStorage|indexedDB|XMLHttpRequest|sendBeacon)\b|\/api\//);
 assert.match(js,/from '.\/fixture.mjs'/);
 assert.match(js,/showModal/);assert.match(js,/hashchange/);
});
test('Persian month/year boundaries and Saturday week use shared Gregorian date keys',async()=>{
 const {parts,startMonth,moveMonth,startYear,moveYear,weekOffset}=await import('../docs/demo/dates.mjs');
 assert.deepEqual(parts('2026-03-21',true),[1405,1,1]);
 assert.equal(startMonth('2026-04-15',true),'2026-03-21');
 assert.equal(moveMonth('2026-04-15',true,1),'2026-04-21');
 assert.equal(moveMonth('2026-04-21',true,-1),'2026-03-21');
 assert.equal(startYear('2026-08-15',true),'2026-03-21');
 assert.equal(moveYear('2026-08-15',true,1),'2027-03-21');
 assert.equal(startMonth('2026-04-15',false),'2026-04-01');
 assert.equal(weekOffset('2026-03-21',true),0);
 assert.equal(weekOffset('2026-03-22',false),0);
});

