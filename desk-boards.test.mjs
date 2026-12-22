import test from 'node:test';
import assert from 'node:assert/strict';
import {deskBoards,createDeskBoard,updateDeskBoard,reconcileDeskBoards} from './app/desk-boards.mjs';
test('legacy canvas is retained when a new independent canvas is created',()=>{
 const old={items:[],board:{nodes:[{id:'one'}],edges:[]}};
 const next=createDeskBoard(old,'دوم','two');
 assert.deepEqual(deskBoards(next).map(b=>b.id),['legacy-board','two']);
 assert.equal(deskBoards(next)[0].board.nodes[0].id,'one');
 assert.equal(deskBoards(next)[1].board.nodes.length,0);
 assert.equal(old.board.nodes.length,1);
});
test('updating one canvas does not modify another and removes orphan source nodes',()=>{
 const base={items:[{id:'linked'}],boards:[{id:'b1',board:{nodes:[{id:'a',itemId:'linked'}],edges:[]}},{id:'b2',board:{nodes:[],edges:[]}}]};
 const next=updateDeskBoard(base,'b2',{name:'changed'});
 assert.equal(next.boards[0],base.boards[0]);
 assert.equal(reconcileDeskBoards({...next,items:[]}).boards[0].board.nodes.length,0);
});
