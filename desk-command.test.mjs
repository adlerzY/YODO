import test from 'node:test';
import assert from 'node:assert/strict';
import {commandMatches,normalizeCommand} from './app/desk-command.mjs';
const commands=[{id:'one',label:'بانک دانش',keywords:['knowledge']},{id:'two',label:'تمرکز',keywords:'zen mode'}];
const items=[{id:'i',kind:'note',name:'يادداشت كاری'},{id:'x',kind:'task',name:'کاری',archived:true}];
test('normalizes Arabic/Persian characters and searches English aliases',()=>{assert.equal(normalizeCommand('يادداشت كاری'),'یادداشت کاری');assert.equal(commandMatches({commands,query:'ZEN MODE'})[0].id,'two');});
test('returns active items without mixing commands and limits results',()=>{assert.deepEqual(commandMatches({commands,items,query:'یادداشت کاری'}).map(x=>x.key),['item:i']);assert.equal(commandMatches({commands,items,limit:1}).length,1);});
