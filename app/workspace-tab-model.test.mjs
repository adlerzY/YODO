import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeWorkspaceTabs,insertWorkspaceTab,previousWorkspaceTab} from './workspace-tab-model.mjs';
test('independent blank tabs survive hydration; creating one file replaces only its own slot',()=>{
 const a={kind:'new',id:'a',section:'bank',folder:null,vault:'default'},b={...a,id:'b'},c={...a,id:'c'},note={kind:'note',id:'note-1'};
 let list=[a,b,c];assert.deepEqual(normalizeWorkspaceTabs(list),list);
 list=insertWorkspaceTab(list,note,'b');assert.deepEqual(list,[a,note,c]);
 assert.deepEqual(insertWorkspaceTab(list,note,'a'),[note,c]);
 assert.deepEqual(insertWorkspaceTab(list,{kind:'board',id:'b1'}),[a,note,c,{kind:'board',id:'b1'}]);
});

test('closing a tab prefers the last visited visible file and leaves Home for an empty section',()=>{
 const a={kind:'note',id:'a'},b={kind:'board',id:'b'},c={kind:'new',id:'c'};
 assert.equal(previousWorkspaceTab([a,b,c],c,[c,a,b]),a);
 assert.equal(previousWorkspaceTab([a,b],a,[a,c]),b);
 assert.equal(previousWorkspaceTab([a],a,[a,b]),null);
});
