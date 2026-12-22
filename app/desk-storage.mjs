import {isBackupData} from './desk-settings.mjs';

// A read failure must never become permission to replace a workspace with a seed.
export function readDesk(storage,key,seed){
 const raw=storage.getItem(key);
 if(raw===null)return {raw,data:seed(),invalid:false};
 try{
  const data=JSON.parse(raw);
  if(isBackupData(data))return {raw,data,invalid:false};
 }catch{}
 return {raw,invalid:true};
}

export function writeDesk(storage,key,snapshot,data,replace=false){
 if(!snapshot)return 'unavailable';
 if(snapshot.invalid&&!replace)return 'invalid';
 // Detect another window's completed write before committing this one.
 if(storage.getItem(key)!==snapshot.raw)return 'stale';
 // Guard against creating a snapshot that the next launch cannot read.
 if(!isBackupData(data))return 'schema';
 const raw=JSON.stringify(data);
 storage.setItem(key,raw);
 snapshot.raw=raw;
 snapshot.invalid=false;
 return null;
}
