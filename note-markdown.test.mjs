import test from 'node:test';
import assert from 'node:assert/strict';
import {applyNoteCommand,noteInline,parseNoteMarkdown,safeNoteUrl} from './app/note-markdown.mjs';
test('formatting wraps and unwraps selected words without changing neighboring text',()=>{
 const wrapped=applyNoteCommand('before hello after',7,12,'bold');
 assert.deepEqual(wrapped,{value:'before **hello** after',start:9,end:14});
 assert.deepEqual(applyNoteCommand(wrapped.value,wrapped.start,wrapped.end,'bold'),{value:'before hello after',start:7,end:12});
 const inserted=applyNoteCommand('',0,0,'italic','Text');
 assert.deepEqual(inserted,{value:'*Text*',start:1,end:5});
});
test('list actions cover entire selected lines, not the next unselected line',()=>{
 const list=applyNoteCommand('alpha\nbeta\ngamma',1,11,'ordered');
 assert.equal(list.value,'1. alpha\n2. beta\ngamma');
 assert.equal(applyNoteCommand('words',0,5,'task').value,'- [ ] words');
});
test('link insertion selects URL placeholder and keeps explicit safe protocols only',()=>{
 const link=applyNoteCommand('read',0,4,'link');
 assert.equal(link.value,'[read](https://)');
 assert.equal(link.value.slice(link.start,link.end),'https://');
 for(const url of ['javascript:alert(1)','data:text/html,test','//evil.test','https:\\evil.test','https://bad.test/\n'])assert.equal(safeNoteUrl(url.replace(/\\n$/,'\n')),url.endsWith('\n')?'https://bad.test/':null);
 assert.equal(safeNoteUrl('https://example.com/note'),'https://example.com/note');
 assert.equal(safeNoteUrl('mailto:test@example.com'),'mailto:test@example.com');
 assert.equal(noteInline('[x](javascript:alert)').some(t=>t.type==='link'),false);
});
test('headings, blockquotes, multiple list kinds, and fenced code are interpreted structurally',()=>{
 const fence=String.fromCharCode(96).repeat(3);
 const blocks=parseNoteMarkdown('# Heading\n\n> one\n> two\n\n3. keep start\n4. next\n\n- [x] Done\n- [ ] Pending\n\n'+fence+'js\n<em>raw code</em>\n'+fence);
 assert.deepEqual(blocks.map(b=>b.type),['heading','quote','list','list','code']);
 assert.equal(blocks[2].start,3);
 assert.deepEqual(blocks[3].items.map(i=>i.checked),[true,false]);
 assert.equal(blocks[4].text,'<em>raw code</em>');
 assert.deepEqual(noteInline('<img onerror=alert()>'),[{type:'text',text:'<img onerror=alert()>'}]);
});
