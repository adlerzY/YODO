import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
const root=new URL('../out-showcase/',import.meta.url);
test('combined site has two actual Next routes, local flags and no server endpoints',async()=>{
 for(const mode of ['demo','playground']){
  const base=new URL(mode+'/',root),html=await readFile(new URL('index.html',base),'utf8');
  assert.match(html,new RegExp('/'+mode+'/_next/static/'));
  assert.ok(html.includes('/'+mode+'/flags/iran-lion-sun.svg'));
  for(const [,asset] of html.matchAll(/(?:src|href)="(\/(?:demo|playground)\/_next\/[^"]+)"/g))
   assert.ok((await stat(new URL(asset.slice(1),root))).isFile());
  const files=await readdir(base);
  for(const denied of ['api','cloud-login','desk-reminders-sw.js'])assert.ok(!files.includes(denied));
 }
 assert.ok((await readFile(new URL('index.html',root),'utf8')).includes('YODO'));
});