import test from 'node:test';
import assert from 'node:assert/strict';
import {hasNoteContent,materializeNoteDraft,persistedWorkspaceTabs} from './app/note-draft.mjs';
const note={id:'draft',kind:'note',name:'',body:'',day:'2026-12-29',cat:'',time:'',repeat:'none'};
const base={items:[{...note,id:'existing',name:'Untitled',body:'Old content'}],folders:[],vaults:[]};
test('blank notes/documents and whitespace do not materialize or change workspace',()=>{
 for(const draft of [note,{...note,document:true},{...note,name:'   ',body:'\n\t '}]) {
  assert.equal(hasNoteContent(draft),false);
  assert.equal(materializeNoteDraft(base,draft),null);
 }
 assert.equal(base.items.length,1);
});
test('title-only and body-only drafts persist under the original ID, unique fallback only for content',()=>{
 assert.deepEqual(materializeNoteDraft(base,{...note,name:'  New note  '}),{...note,name:'New note'});
 assert.deepEqual(materializeNoteDraft(base,{...note,document:true,body:'My body'}),{...note,document:true,body:'My body',name:'Untitled 2'});
 assert.equal(materializeNoteDraft(base,{...note,body:'متن'},'بدون عنوان').name,'بدون عنوان');
});
test('temporary draft tabs do not enter persisted view state; existing note and canvas stay',()=>{
 const tabs=[{kind:'note',id:'existing'},{kind:'note',id:'draft'},{kind:'board',id:'board'},{kind:'new',id:'launcher'}];
 const drafts=new Map([['draft',{item:note}]]);
 assert.deepEqual(persistedWorkspaceTabs(tabs,drafts),[tabs[0],tabs[2],tabs[3]]);
 drafts.delete('draft');assert.deepEqual(persistedWorkspaceTabs(tabs,drafts),tabs);
});
