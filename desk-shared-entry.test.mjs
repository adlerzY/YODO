import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addOrScheduleEntry} from './app/desk-shared-entry.mjs';
import {applies,explicitDays} from './app/dates.mjs';

test('new identical note expands original date references including overlaps, never copies content',()=>{
 const original={id:'one',day:'2026-01-03',name:'One note',body:'Shared',kind:'note',repeat:'none',links:['a']};
 const next={...original,id:'new',day:'2026-01-01',scheduledDays:['2026-01-01','2026-01-03','2026-01-05'],links:['b']};
 const result=addOrScheduleEntry([original],next);
 assert.equal(result.items.length,1);
 assert.equal(result.item.id,'one');
 assert.deepEqual(explicitDays(result.item),next.scheduledDays);
 assert.deepEqual(result.item.links,['a','b']);
 assert.equal(applies(result.item,'2026-01-05'),true);
 assert.equal(addOrScheduleEntry(result.items,{...next,body:'Different content'}).items.length,2);
});

test('identical notes in different folders or vaults retain independent IDs',()=>{
 const original={id:'a',kind:'note',name:'QA',day:'2026-01-03'};
 for(const patch of [{vaultId:'second'},{folderId:'folder'}]){
  const draft={...original,...patch,id:'b',day:'2026-01-04'};
  assert.deepEqual(addOrScheduleEntry([original],draft).items,[original,draft]);
 }
});
