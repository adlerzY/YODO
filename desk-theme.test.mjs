import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deskTheme,contrast} from './app/desk-theme.mjs';
test('standard and readable colors are unchanged, invalid input falls back',()=>{
 assert.equal(deskTheme().accent,'#00dc64');
 assert.equal(deskTheme('#419bff').accent,'#419bff');
 assert.equal(deskTheme('url(unsafe)').raw,'#00dc64');
});
test('all accent colors remain legible for control text and accents on dark panels',()=>{
 for(const value of ['#000000','#110022','#111111','#ff0000','#00ff00','#ffffff','#002244','#160b00']){
  const t=deskTheme(value);
  assert.ok(contrast(t.accent,'#242424')>=4.7,value);
  assert.ok(contrast(t.accent,t.ink)>=4.5,value);
 }
});
