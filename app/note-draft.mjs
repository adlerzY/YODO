import {entryFolder,explorerVault,uniqueNoteName} from './desk-explorer.mjs';

// A newly opened note is only view state until it contains real content.
export function hasNoteContent(note){
 return typeof note?.name==='string'&&!!note.name.trim()||typeof note?.body==='string'&&!!note.body.trim();
}
export function materializeNoteDraft(data,note,baseName='Untitled'){
 if(!hasNoteContent(note))return null;
 const name=typeof note.name==='string'?note.name.trim():'';
 return {...note,name:name||uniqueNoteName(data,explorerVault(note),entryFolder(note),baseName)};
}
export function persistedWorkspaceTabs(tabs,drafts){
 return tabs.filter(ref=>ref.kind!=='note'||!drafts.has(ref.id)).slice(-40);
}
