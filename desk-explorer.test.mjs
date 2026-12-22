import test from 'node:test';
import assert from 'node:assert/strict';
import {
 boardFolder,canonicalExplorerLink,createFolder,deskFolders,entryFolder,explorerChildren,explorerLinked,
 folderTreeValid,isExplorerDirectLink,createVault,deskVaults,explorerVault,renameVault,removeVault,vaultData,explorerBookmarks,toggleBookmark,reconcileExplorerBookmarks,uniqueNoteName,moveExplorerItems,moveFolder,reconcileExplorerLinks,removeFolder,renameExplorerItem,renameFolder,toggleExplorerLink
} from './app/desk-explorer.mjs';
import {parseDeskBackup,serializeDeskBackup} from './app/desk-settings.mjs';
import {pureAddition,reverseUndo,undoPatch} from './app/desk-undo.mjs';

const day='2026-12-29';
const note=(id,patch={})=>({id,day,name:id,kind:'note',...patch});
const board=(id,patch={})=>({id,name:id,board:{nodes:[],edges:[]},...patch});
const n=id=>({kind:'note',id});
const b=id=>({kind:'board',id});
const categories=[['learn','Learning','#00dc64']];
const initial={
 items:[note('n-one',{cat:'learn',document:true,body:'Whole doc',links:['n-two']}),note('n-two',{cat:'learn',folderId:'f-one'}),
  note('uncategorized'),note('root-note',{cat:'learn',folderId:''}),note('on-archive',{cat:'learn',folderId:'f-one',archived:true}),
  note('task',{kind:'task',cat:'learn'})],
 done:{},passes:{},
 boards:[board('b-one',{folderId:'f-one',board:{nodes:[{id:'a',itemId:'n-one',x:0,y:0}],edges:[]}}),board('b-two')],
 folders:[{id:'f-one',name:'One',parentId:null},{id:'f-two',name:'Two',parentId:'f-one'},{id:'f-three',name:'Three',parentId:'f-two'}]
};
test('explorer includes virtual categories without duplicating root, archive, tasks, or real-folder entries',()=>{
 const top=explorerChildren(initial,categories);
 assert.deepEqual(top.folders.map(f=>f.id),['f-one','cat:learn']);
 assert.equal(top.folders[1].virtual,true);
 assert.equal(top.folders[1].name,'Learning');
 assert.deepEqual(top.notes.map(i=>i.id),['uncategorized','root-note']);
 assert.deepEqual(top.boards.map(i=>i.id),['b-two']);
 assert.deepEqual(explorerChildren(initial,categories,'cat:learn').notes.map(i=>i.id),['n-one']);
 assert.deepEqual(explorerChildren(initial,categories,'f-one').notes.map(i=>i.id),['n-two']);
 assert.equal(entryFolder(initial.items[3]),null);
 assert.equal(boardFolder(initial.boards[1]),null);
});
test('folder hierarchy rejects cycles, invalid IDs, unknown/virtual parents, and preserves siblings',()=>{
 assert.equal(createFolder(initial,{id:'cat:learn',name:'Forbidden'}),initial);
 assert.equal(createFolder(initial,{id:'f-four',name:'New',parentId:'cat:learn'}),initial);
 assert.equal(moveFolder(initial,'f-one','f-three'),initial);
 assert.equal(moveFolder(initial,'f-one','unknown'),initial);
 assert.equal(moveFolder(initial,'f-one','f-one'),initial);
 assert.equal(renameFolder(initial,'f-one','   '),initial);
 const added=createFolder(initial,{id:'f-four',name:'  Four ',parentId:'f-one'});
 assert.deepEqual(added.folders.at(-1),{id:'f-four',name:'Four',parentId:'f-one'});
 const next=moveFolder(renameFolder(added,'f-four','Renamed'),'f-four','f-three');
 assert.deepEqual(next.folders.at(-1),{id:'f-four',name:'Renamed',parentId:'f-three'});
 assert.equal(folderTreeValid(next.folders),true);
 assert.equal(pureAddition(initial,added,undoPatch(initial,added)),true);
 assert.deepEqual(reverseUndo(added,undoPatch(initial,added)),initial);
});
test('removing a folder safely moves archived and active notes, boards and child folders to the parent',()=>{
 const next=removeFolder(initial,'f-one');
 assert.deepEqual(next.folders,[{id:'f-two',name:'Two',parentId:null},{id:'f-three',name:'Three',parentId:'f-two'}]);
 assert.deepEqual(next.items[1],{...initial.items[1],folderId:''});
 assert.deepEqual(next.items[4],{...initial.items[4],folderId:''});
 assert.deepEqual(next.boards[0],{...initial.boards[0],folderId:''});
 assert.equal(next.items.length,initial.items.length);
 assert.equal(next.boards.length,initial.boards.length);
 assert.equal(next.items[0].cat,'learn');
 assert.equal(removeFolder(initial,'cat:learn'),initial);
});
test('multi-move is atomic, keeps categories for real/root locations, and only moves notes into virtual categories',()=>{
 const root=moveExplorerItems(initial,[n('n-one'),b('b-one')],null);
 assert.equal(root.items[0].folderId,'');
 assert.equal(root.items[0].cat,'learn');
 assert.equal(explorerChildren(root,categories).notes.some(i=>i.id==='n-one'),true);
 const folder=moveExplorerItems(root,[n('n-one'),b('b-one'),n('n-one')],'f-two');
 assert.deepEqual(explorerChildren(folder,categories,'f-two').notes.map(i=>i.id),['n-one']);
 assert.deepEqual(explorerChildren(folder,categories,'f-two').boards.map(i=>i.id),['b-one']);
 assert.equal(folder.items[0].body,'Whole doc');
 assert.equal(moveExplorerItems(folder,[n('n-one'),b('b-one')],'cat:new'),folder);
 assert.equal(moveExplorerItems(folder,[n('task'),n('n-one')],'f-two'),folder);
 const recat=moveExplorerItems(folder,[n('n-one')],'cat:new');
 assert.equal(recat.items[0].cat,'new');assert.equal(Object.hasOwn(recat.items[0],'folderId'),false);
});
test('legacy canvas moves and renames without losing nodes',()=>{
 const old={items:[],done:{},board:{nodes:[{id:'x',name:'Card',x:10,y:15}],edges:[]},folders:initial.folders};
 const moved=moveExplorerItems(old,[b('legacy-board')],'f-one');
 assert.equal(Object.hasOwn(moved,'board'),false);
 const renamed=renameExplorerItem(moved,b('legacy-board'),' New canvas ');
 assert.deepEqual(renamed.boards[0],{id:'legacy-board',name:'New canvas',folderId:'f-one',board:old.board});
});
test('broken local folder links never hide records, and backup rejects cyclic hierarchy',()=>{
 const bad={...initial,folders:[{id:'f-one',name:'One',parentId:'f-two'},{id:'f-two',name:'Two',parentId:'f-one'}]};
 assert.equal(folderTreeValid(bad.folders),false);
 assert.equal(folderTreeValid(deskFolders(bad)),true);
 const orphan={...initial,items:[note('lost',{folderId:'gone'})]};
 assert.deepEqual(explorerChildren(orphan,categories).notes.map(i=>i.id),['lost']);
 assert.throws(()=>parseDeskBackup(serializeDeskBackup(bad)),{code:'schema'});
});
test('explicit links are undirected, typed, unique and cleaned on deletion; existing note and canvas refs remain visible',()=>{
 const linked=toggleExplorerLink(initial,n('n-one'),b('b-two'));
 assert.deepEqual(linked.explorerLinks,[canonicalExplorerLink(b('b-two'),n('n-one'))]);
 assert.deepEqual(explorerLinked(linked,n('n-one')),[b('b-two'),n('n-two'),b('b-one')]);
 assert.deepEqual(explorerLinked(linked,b('b-one')),[n('n-one')]);
 assert.deepEqual(explorerLinked(linked,b('b-two')),[n('n-one')]);
 assert.deepEqual(toggleExplorerLink(linked,b('b-two'),n('n-one')).explorerLinks,[]);
 assert.equal(toggleExplorerLink(linked,b('b-one'),b('b-one')),linked);
 assert.equal(toggleExplorerLink(linked,b('missing'),b('b-one')),linked);

 const twice=toggleExplorerLink(linked,b('b-one'),b('b-two'));
 assert.deepEqual(explorerLinked(twice,b('b-two')),[n('n-one'),b('b-one')]);
 assert.equal(reconcileExplorerLinks(twice),twice);
 const removed=reconcileExplorerLinks({...twice,boards:twice.boards.filter(row=>row.id!=='b-two')});
 assert.deepEqual(removed.explorerLinks,[]);
});
test('backup round trips folders, file placement and links; rejects dangling links or invalid folder records',()=>{
 const linked=toggleExplorerLink(initial,n('n-one'),b('b-two'));
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(linked)).data,linked);
 const file=linked.explorerLinks[0];
 const reversed={a:file.b,b:file.a};
 assert.deepEqual(parseDeskBackup(serializeDeskBackup({...linked,explorerLinks:[reversed]})).data.explorerLinks,[file]);
 for(const malformed of [
  {...linked,folders:[{id:'cat:learn',name:'Bad',parentId:null}]},
  {...linked,folders:[{id:'id',name:'Bad',parentId:'missing'}]},
  {...linked,explorerLinks:[file,reversed]},
  {...linked,explorerLinks:[{a:b('missing'),b:n('n-one')}]},
  {...linked,items:[note('bad',{folderId:'cat:learn'})]}
 ])assert.throws(()=>parseDeskBackup(serializeDeskBackup(malformed)),{code:'schema'});
});

test('note links use the regular notes relationship, unlink both directions, and never unlink derived board cards',()=>{
 const shape={...initial,items:initial.items.map(item=>item.id==='n-two'?{...item,links:['n-one','root-note']}:item)};
 assert.equal(isExplorerDirectLink(shape,n('n-two'),n('n-one')),true);
 const unlinked=toggleExplorerLink(shape,n('n-two'),n('n-one'));
 assert.deepEqual(unlinked.items[0].links,[]);
 assert.deepEqual(unlinked.items[1].links,['root-note']);
 const relinked=toggleExplorerLink(unlinked,n('n-two'),n('n-one'));
 assert.deepEqual(relinked.items[1].links,['root-note','n-one']);
 assert.equal(isExplorerDirectLink(relinked,n('n-one'),b('b-one')),false);
 assert.deepEqual(explorerLinked(relinked,b('b-one')),[n('n-one')]);
 const explicit=toggleExplorerLink(relinked,n('n-one'),b('b-one'));
 assert.equal(isExplorerDirectLink(explicit,b('b-one'),n('n-one')),true);
 assert.deepEqual(explorerLinked(explicit,b('b-one')),[n('n-one')]);
 assert.deepEqual(toggleExplorerLink(explicit,b('b-one'),n('n-one')).boards,shape.boards);
});


test('empty configured categories and populated legacy categories remain navigable',()=>{
 const state={...initial,items:[note('legacy',{cat:'custom-old'})]};
 const list=explorerChildren(state,categories).folders;
 assert.deepEqual(list.map(row=>row.id),['f-one','cat:learn','cat:custom-old']);
 assert.equal(explorerChildren(state,categories,'cat:learn').notes.length,0);
 assert.equal(explorerChildren(state,categories,'cat:custom-old').notes[0].id,'legacy');
});


test('vault projection keeps separate notes, boards and folders while retaining global task states',()=>{
 const base=createVault(initial,'course',' Courses ');
 const scoped={...base,items:[...base.items,note('vault-note',{vaultId:'course',cat:'learn'})],boards:[...base.boards,board('vault-board',{vaultId:'course'})]};
 const state=createFolder(scoped,{id:'vault-folder',name:'Course folder',vaultId:'course'});
 assert.deepEqual(deskVaults(state).map(v=>v.id),['default','course']);
 assert.equal(deskVaults(state)[1].name,'Courses');
 assert.equal(explorerVault(initial.items[0]),'default');
 assert.equal(explorerVault(state.items.at(-1)),'course');
 assert.deepEqual(vaultData(state,'course').items.map(i=>i.id),['task','vault-note']);
 assert.deepEqual(vaultData(state,'course').boards.map(i=>i.id),['vault-board']);
 assert.deepEqual(vaultData(state,'course').folders.map(i=>i.id),['vault-folder']);
 assert.equal(vaultData(state,'default').items.some(i=>i.id==='vault-note'),false);
 assert.equal(vaultData(state,'missing').items.some(i=>i.id==='n-one'),true);
 assert.equal(vaultData(state,'course').done,state.done);
 assert.equal(createVault(state,'default','Reserved'),state);
 assert.equal(renameVault(state,'default','Reserved'),state);
 assert.equal(removeVault(state,'default'),state);
});
test('vault folder and link constraints prevent cross-vault moves without deleting existing relationships',()=>{
 const base=createVault(initial,'course','Courses');
 const custom={...base,items:[...base.items,note('vault-note',{vaultId:'course',links:['n-one']})],boards:[...base.boards,board('vault-board',{vaultId:'course'})]};
 const state=createFolder(custom,{id:'vault-folder',name:'Root',vaultId:'course'});
 const nested=createFolder(state,{id:'vault-sub',name:'Nested',parentId:'vault-folder'});
 assert.equal(nested.folders.at(-1).vaultId,'course');
 assert.equal(createFolder(nested,{id:'cross',name:'Bad',parentId:'vault-folder',vaultId:'default'}),nested);
 assert.equal(moveFolder(nested,'f-one','vault-folder'),nested);
 assert.equal(moveFolder(nested,'vault-folder','f-one'),nested);
 assert.equal(moveExplorerItems(nested,[n('n-one')],'vault-folder'),nested);
 assert.equal(moveExplorerItems(nested,[b('vault-board'),b('b-one')],null),nested);
 assert.equal(toggleExplorerLink(nested,b('vault-board'),b('b-one')),nested);
 assert.equal(toggleExplorerLink(nested,n('vault-note'),b('b-one')),nested);
 assert.equal(isExplorerDirectLink(nested,n('vault-note'),n('n-one')),true);
 assert.equal(isExplorerDirectLink(toggleExplorerLink(nested,n('vault-note'),n('n-one')),n('vault-note'),n('n-one')),false);
 const sameVault=toggleExplorerLink(nested,n('vault-note'),b('vault-board'));
 assert.deepEqual(vaultData(sameVault,'course').explorerLinks,sameVault.explorerLinks);
 assert.deepEqual(vaultData(sameVault,'default').explorerLinks,[]);
});
test('vault backup and removal preserve records and reject an unknown explicit membership',()=>{
 const base=createVault(initial,'course','Courses');
 const custom={...base,items:[...base.items,note('custom',{vaultId:'course',folderId:'course-folder'})],boards:[...base.boards,board('canvas',{vaultId:'course'})]};
 const state=createFolder(custom,{id:'course-folder',name:'Folder',vaultId:'course'});
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(state)).data,state);
 const rehomed=removeVault(renameVault(state,'course','New title'),'course');
 assert.deepEqual(rehomed.vaults,[]);
 assert.equal(explorerVault(rehomed.items.at(-1)),'default');
 assert.equal(rehomed.items.at(-1).folderId,'course-folder');
 assert.equal(explorerVault(rehomed.boards.at(-1)),'default');
 assert.equal(explorerVault(rehomed.folders.at(-1)),'default');
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(rehomed)).data,rehomed);
 for(const malformed of [{...state,vaults:[]},{...state,vaults:[{id:'default',name:'Duplicate'}]}, {...state,folders:[...initial.folders,{id:'course-folder',name:'Folder',vaultId:'course',parentId:'f-one'}]}]){
  assert.throws(()=>parseDeskBackup(serializeDeskBackup(malformed)),{code:'schema'});
 }
});


test('typed bookmarks survive restore, differ by same IDs, and filter by vault',()=>{
 const base=createVault(initial,'course','Course');
 const state={...base,items:[...base.items,note('vault-note',{vaultId:'course'}),note('b-one')],boards:[...base.boards,board('vault-board',{vaultId:'course'})]};
 const marked=[n('vault-note'),b('vault-board'),n('b-one'),b('b-one')].reduce((d,ref)=>toggleBookmark(d,ref),state);
 assert.deepEqual(explorerBookmarks(marked,'course'),[n('vault-note'),b('vault-board')]);
 assert.deepEqual(explorerBookmarks(marked,'default'),[n('b-one'),b('b-one')]);
 assert.deepEqual(vaultData(marked,'course').bookmarks,[n('vault-note'),b('vault-board')]);
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(marked)).data,marked);
 assert.deepEqual(explorerBookmarks(toggleBookmark(marked,b('b-one')),'default'),[n('b-one')]);
 assert.equal(toggleBookmark(marked,n('task')),marked);
 assert.equal(toggleBookmark(marked,n('on-archive')),marked);
});
test('bookmark reconciliation drops deleted, archived, invalid refs and duplicates without touching valid marks',()=>{
 const marked={...initial,bookmarks:[n('n-one'),n('on-archive'),b('removed'),n('n-one'),b('b-two')]};
 assert.deepEqual(reconcileExplorerBookmarks(marked).bookmarks,[n('n-one'),b('b-two')]);
 assert.deepEqual(reconcileExplorerLinks(marked).bookmarks,[n('n-one'),b('b-two')]);
 assert.equal(reconcileExplorerBookmarks(initial),initial);
 for(const bookmarks of [[n('on-archive')],[n('task')],[b('missing')],[b('b-one'),b('b-one')],null,[{kind:'note',id:'n-one',extra:true}]]){
  assert.throws(()=>parseDeskBackup(serializeDeskBackup({...initial,bookmarks})),{code:'schema'});
 }
});
test('draft titles choose the first free suffix only in the same folder and vault',()=>{
 const base=createVault(initial,'course','Course');
 const state={...base,items:[note('n-one',{name:'Untitled'}),note('n-two',{name:'untitled 2',archived:true}),
  note('other',{name:'Untitled',folderId:'f-one'}),note('virtual',{name:'Untitled',cat:'learn'}),
  note('other-vault',{name:'Untitled',vaultId:'course'}),note('far',{name:'Untitled 4'})]};
 assert.equal(uniqueNoteName(state,'default',null,'Untitled'),'Untitled 3');
 assert.equal(uniqueNoteName(state,'default','','Untitled'),'Untitled 3');
 assert.equal(uniqueNoteName(state,'default','f-one','Untitled'),'Untitled 2');
 assert.equal(uniqueNoteName(state,'default','cat:learn','Untitled'),'Untitled 2');
 assert.equal(uniqueNoteName(state,'course',null,'Untitled'),'Untitled 2');
 assert.equal(uniqueNoteName(state,'default','f-two','Untitled'),'Untitled');
 assert.equal(uniqueNoteName({items:[note('long',{name:'a'.repeat(120)})]},'default',null,'a'.repeat(120)).length,120);
});

