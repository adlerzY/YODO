'use client';
import {skipCloudRead} from './desk-sync-policy.mjs';
import {useCallback,useEffect,useRef,useState} from 'react';
import {cloudRequest,readCloudLink,snapshotHash,writeCloudLink} from './desk-cloud-client.mjs';

export default function useDeskCloud({data,onAdopt,ready=true}){
 const latest=useRef(data),adopt=useRef(onAdopt),busy=useRef(false),epoch=useRef(0),linkRef=useRef(null),lastContact=useRef(null);
 const [session,setSession]=useState(null),[linked,setLinked]=useState(false),[remote,setRemote]=useState(null);
 const [status,setStatus]=useState('idle'),[lastSync,setLastSync]=useState(null),[error,setError]=useState('');
 latest.current=data;adopt.current=onAdopt;
 const changeLink=useCallback(next=>{
  linkRef.current=next;
  if(!next)lastContact.current=null;
  writeCloudLink(next);
  setLinked(Boolean(next));
 },[]);
 const fail=useCallback(e=>{
  if(e?.status===401){setSession(s=>s?{...s,signedIn:false}:s);setStatus('expired');setError('session')}
  else if(e?.status===409){setStatus('conflict');setError('conflict')}
  else{setStatus('error');setError(e?.code||'offline')}
 },[]);
 const refreshSession=useCallback(async()=>{
  try{
   const next=await cloudRequest({mode:'session'});
   setSession(next);
   if(next.signedIn){
    const found=readCloudLink();
    if(found?.owner===next.owner)changeLink(found);
    else{linkRef.current=null;setLinked(false);setRemote(await cloudRequest());}
   }
   setStatus(next.signedIn?'ready':'idle');setError('');
  }catch(e){fail(e)}
 },[changeLink,fail]);
 useEffect(()=>{if(ready)refreshSession()},[ready,refreshSession]);
 const sync=useCallback(async({automatic=false,dirtyOnly=false}={})=>{
  const base=linkRef.current;
  if(!session?.signedIn||!base||busy.current||status==='conflict')return;
  busy.current=true;
  const generation=epoch.current,mine=latest.current;
  try{
   const hash=await snapshotHash(mine);
   if(epoch.current!==generation)return;
   if(skipCloudRead({sameHash:hash===base.hash,automatic,dirtyOnly,lastContact:lastContact.current}))return;
   setStatus('syncing');
   if(hash!==base.hash){
    const saved=await cloudRequest({method:'PUT',body:{revision:base.revision,snapshot:mine}});
    if(epoch.current!==generation)return;
    changeLink({owner:session.owner,revision:saved.revision,hash});
    setLastSync(saved.updatedAt);
   }else{
    const fetched=await cloudRequest({known:base.revision});
    if(epoch.current!==generation)return;
    if(fetched.revision===0)throw Object.assign(new Error('missing'),{status:409});
    if(!fetched.unchanged){
     if(mine!==latest.current){setStatus('pending');return;}
     const nextHash=await snapshotHash(fetched.snapshot);
     if(mine!==latest.current||epoch.current!==generation){setStatus('pending');return;}
     if(await adopt.current(fetched.snapshot)===false)throw Object.assign(new Error('local'),{code:'local'});
     if(epoch.current!==generation)return;
     latest.current=fetched.snapshot;
     changeLink({owner:session.owner,revision:fetched.revision,hash:nextHash});
    }
    setLastSync(fetched.updatedAt);
   }
   lastContact.current=Date.now();setError('');setStatus('synced');
  }catch(e){
   if(epoch.current===generation){
    fail(e);
    if(e.status===409)try{const fetched=await cloudRequest();if(epoch.current===generation)setRemote(fetched)}catch{}
   }
  }finally{busy.current=false}
 },[session,changeLink,fail,status==='conflict']);
 useEffect(()=>{
  if(!ready||!linked||!session?.signedIn)return;
  const timer=setTimeout(()=>sync({automatic:true,dirtyOnly:true}),900);
  return()=>clearTimeout(timer);
 },[data,ready,linked,session,sync]);
 useEffect(()=>{
  if(!ready||!linked||!session?.signedIn)return;
  const check=()=>sync({automatic:true}),reconnect=()=>sync();
  const timer=setInterval(()=>{if(document.visibilityState==='visible')reconnect()},45000);
  window.addEventListener('focus',check);window.addEventListener('online',reconnect);
  return()=>{clearInterval(timer);window.removeEventListener('focus',check);window.removeEventListener('online',reconnect)};
 },[ready,linked,session,sync]);
 const signIn=async(email,password)=>{
  if(busy.current)return;
  busy.current=true;setStatus('connecting');setError('');
  try{await cloudRequest({method:'POST',body:{action:'sign-in',email,password}});await refreshSession();}
  catch(e){setStatus('error');setError(e.code||'offline');}
  finally{busy.current=false;}
 };
 const signOut=async()=>{
  if(busy.current)return;
  busy.current=true;epoch.current++;
  try{await cloudRequest({method:'POST',body:{action:'sign-out'}});setSession(s=>({...s,signedIn:false}));setRemote(null);setStatus('idle');setError('');location.assign('/cloud-login');}
  catch(e){fail(e)}
  finally{busy.current=false}
 };
 const unlink=()=>{epoch.current++;changeLink(null);setRemote(null);setStatus('idle');setError('');};
 const reloadRemote=async()=>{try{setRemote(await cloudRequest());setError('');}catch(e){fail(e)}};
 const linkDevice=async direction=>{
  if(!session?.signedIn||!remote||busy.current)return;
  const generation=epoch.current,mine=latest.current;
  busy.current=true;setStatus('syncing');setError('');
  try{
   let saved,hash;
   if(direction==='cloud'){
    if(remote.revision===0||!remote.snapshot)return;
    hash=await snapshotHash(remote.snapshot);
    if(mine!==latest.current||generation!==epoch.current)throw Object.assign(new Error('pending'),{code:'pending'});
    if(await adopt.current(remote.snapshot)===false)throw Object.assign(new Error('local'),{code:'local'});
    latest.current=remote.snapshot;saved=remote;
   }else{
    hash=await snapshotHash(mine);
    if(generation!==epoch.current)return;
    saved=await cloudRequest({method:'PUT',body:{revision:remote.revision,snapshot:mine}});
   }
   if(generation!==epoch.current)return;
   changeLink({owner:session.owner,revision:saved.revision,hash});
   lastContact.current=Date.now();setLastSync(saved.updatedAt);setRemote(null);setStatus('synced');
  }catch(e){if(generation===epoch.current){fail(e);if(e.status===409)await reloadRemote();}}
  finally{busy.current=false;}
 };
 return {configured:session?.configured===true,signedIn:session?.signedIn===true,linked,remote,status,lastSync,error,
  signIn,signOut,unlink,reloadRemote,linkDevice,sync,refreshSession};
}
