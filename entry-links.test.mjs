import test from 'node:test';
import assert from 'node:assert/strict';
import {entryKind,linkedEntries,normalizeEntryLinks} from './app/entry-links.mjs';
test('entry links work in both directions and ignore deleted, archived, and self targets',()=>{
 const task={id:'a',kind:'task',links:['a','b','missing','c']},note={id:'b',kind:'note',document:true},archived={id:'c',kind:'note',archived:true},items=[task,note,archived];
 assert.deepEqual(normalizeEntryLinks(task.links,items,'a'),['b']);
 assert.deepEqual(linkedEntries(task,items),[note]);
 assert.deepEqual(linkedEntries(note,items),[task]);
 assert.equal(entryKind(note),'سند جامع');
});
