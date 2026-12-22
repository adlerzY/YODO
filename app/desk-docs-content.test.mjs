import {test} from 'node:test';
import assert from 'node:assert/strict';
import {docsChapters} from './desk-docs-content.mjs';
test('each documentation chapter has complete matched Persian and English copy',()=>{
 const fa=docsChapters('fa'),en=docsChapters('en');
 assert.equal(new Set(fa.map(x=>x.id)).size,fa.length);
 assert.deepEqual(fa.map(x=>x.id),en.map(x=>x.id));
 assert.ok(fa.length>=17);
 for(let i=0;i<fa.length;i++){
  const a=fa[i],b=en[i];
  assert.equal(a.steps.length,b.steps.length);
  assert.equal(a.keys?.length,b.keys?.length);
  assert.equal(a.image,b.image);
  assert.equal(a.extra?.[0],b.extra?.[0]);
  assert.ok(a.steps.every(x=>/[\u0600-\u06ff]/u.test(x)));
  assert.doesNotMatch(JSON.stringify(b),/[\u0600-\u06ff]/u);
 }
});
