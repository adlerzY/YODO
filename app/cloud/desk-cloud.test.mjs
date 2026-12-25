import assert from 'node:assert/strict';
import test from 'node:test';
import {cloudBackups,cloudBody,cloudConfig,cloudCookie,cloudSignIn,readCloudState,requireCloudOwner,revisionNumber,sameOrigin,saveCloudState,validateCloudSnapshot} from './desk-cloud-server.mjs';
import {cloudRequest,readCloudLink,snapshotHash,writeCloudLink} from './desk-cloud-client.mjs';

const id='7f09500d-6a54-48e2-abe1-e1ef23ce4839';
const env={DESK_CLOUD_ENABLED:'true',DESK_SUPABASE_URL:'https://test.supabase.co',
 DESK_SUPABASE_PUBLISHABLE_KEY:'sb_publishable_sample',DESK_CLOUD_OWNER_ID:id,DESK_CLOUD_ORIGIN:'https://desk.example.com'};
const config=cloudConfig(env), token='aaa.bbb.ccc',auth={config,token,userId:id};
const snap={items:[],done:{},passes:{},boards:[]};
const req=extra=>new Request('https://desk.example.com/api/desk-cloud',{headers:{cookie:`${cloudCookie(config)}=${token}`,...extra}});
test('opt-in config requires secure project URL, owner, exact origin, and publishable key',()=>{
 assert.equal(cloudConfig({...env,DESK_CLOUD_ENABLED:'false'}),null);
 assert.equal(cloudConfig({...env,DESK_CLOUD_ORIGIN:'http://desk.example.com'}),null);
 assert.equal(cloudConfig({...env,DESK_CLOUD_ORIGIN:'https://desk.example.com/bad'}),null);
 assert.equal(cloudConfig({...env,DESK_SUPABASE_PUBLISHABLE_KEY:'sb_secret_sample'}),null);
 assert.equal(cloudConfig({...env,DESK_CLOUD_OWNER_ID:'me'}),null);
 assert.equal(config.secure,true);
});
test('mutations reject missing and cross-origin Origin',()=>{
 assert.equal(sameOrigin(req(),config),false);
 assert.equal(sameOrigin(req({origin:'https://evil.example.com'}),config),false);
 assert.equal(sameOrigin(req({origin:config.origin}),config),true);
});
test('auth checks provider-verified UUID and never accepts cookie alone',async()=>{
 const fetcher=async(url,opt)=>{
  assert.equal(url,config.url+'/auth/v1/user');assert.equal(opt.headers.Authorization,'Bearer '+token);
  return Response.json({id});
 };
 assert.deepEqual(await requireCloudOwner(req(),config,fetcher),auth);
 assert.equal(await requireCloudOwner(req(),config,async()=>Response.json({id:'another-user'})),null);
 assert.equal(await requireCloudOwner(req(),config,async()=>Response.json({id,is_anonymous:true})),null);
 assert.equal(await requireCloudOwner(req(),config,async()=>Response.json({}, {status:401})),null);
 assert.equal(await requireCloudOwner(new Request(config.origin),config,()=>{throw new Error('not called')}),null);
});
test('owner sign-in uses a secure, HttpOnly cookie rather than sending credentials to client',async()=>{
 const result=await cloudSignIn(config,{email:'owner@example.com',password:'fake-password'},async(url,opt)=>{
  assert.match(url,/\/auth\/v1\/token\?grant_type=password$/);
  assert.equal(JSON.parse(opt.body).email,'owner@example.com');
  return Response.json({user:{id},access_token:token,expires_in:7200});
 });
 assert.equal(result,'__Host-desk-cloud=aaa.bbb.ccc; Path=/; Max-Age=3600; HttpOnly; SameSite=Strict; Secure');
 await assert.rejects(cloudSignIn(config,{email:'owner@example.com',password:'fake-password'},async()=>Response.json({user:{id:'other'},access_token:token})),{status:401});
});
test('request body caps bytes even for streaming request without Content-Length',async()=>{
 const request=new Request(config.origin,{method:'PUT',body:'{"large":"💥💥💥"}',headers:{'Content-Type':'application/json'}});
 await assert.rejects(cloudBody(request,14),{status:413});
});
test('workspace payload validates existing desk schema and rejects unsafe keys',()=>{
 assert.deepEqual(validateCloudSnapshot(snap),snap);
 assert.throws(()=>validateCloudSnapshot({items:[{}],done:{}}),{status:422});
 assert.throws(()=>validateCloudSnapshot(JSON.parse('{"items":[],"done":{"__proto__":{}}}')),{status:422});
 assert.equal(revisionNumber('1'),false);
});
test('atomic save passes exact expected revision and never retries a conflict',async()=>{
 let calls=0;
 const result=await saveCloudState(auth,{revision:2,snapshot:snap},async(url,opt)=>{
  calls++;assert.match(url,/\/rest\/v1\/rpc\/desk_save_workspace$/);
  assert.deepEqual(JSON.parse(opt.body),{expected_revision:2,new_snapshot:snap});
  return Response.json({conflict:true,revision:3});
 });
 assert.equal(calls,1);assert.deepEqual(result,{conflict:true,revision:3});
});
test('reading same revision omits snapshot; previous backups have separate owner-scoped metadata',async()=>{
 const row={revision:2,updated_at:'2026-12-22T00:00:00Z',snapshot:snap};
 assert.deepEqual(await readCloudState(auth,2,async()=>Response.json([row])),{revision:2,updatedAt:row.updated_at,unchanged:true});
 assert.deepEqual(await cloudBackups(auth,null,async(url)=>{assert.match(url,new RegExp(id));return Response.json([row])}),{backups:[{revision:2,updatedAt:row.updated_at}]});
});
test('hash is canonical across cloud JSON object key order; local link metadata contains no record data or token',async()=>{
 const a=await snapshotHash(snap),b=await snapshotHash({boards:[],passes:{},done:{},items:[]});
 assert.equal(a,b);
 let raw;
 const storage={getItem:()=>raw,setItem:(_,v)=>raw=v,removeItem:()=>{raw=null}};
 assert.equal(writeCloudLink({owner:id,revision:2,hash:a},storage),true);
 assert.deepEqual(readCloudLink(storage),{owner:id,revision:2,hash:a});
});
test('client uses only same-origin URL and surfaces conflict without retrying',async()=>{
 let calls=0;
 await assert.rejects(cloudRequest({method:'PUT',body:{revision:2,snapshot:snap}},async(url,opt)=>{
  calls++;assert.equal(url,'/api/desk-cloud');assert.equal(opt.credentials,'same-origin');
  return Response.json({conflict:true,revision:3},{status:409});
 }),{status:409,revision:3});
 assert.equal(calls,1);
});

test('cloud retains a multiday task, its links and per-date completion across snapshot validation',()=>{
 const task={id:'shared-1',day:'2026-12-22',name:'Shared work',kind:'task',repeat:'none',scheduledDays:['2026-12-24','2026-12-22'],links:['memo']};
 const memo={id:'memo',day:'2026-12-22',name:'Plan',kind:'note',document:true,body:'Plan text'};
 const state={...snap,items:[task,memo],done:{'shared-1@2026-12-24':true}};
 const normalized=validateCloudSnapshot(state);
 assert.deepEqual(normalized,{...state,items:[{...task,scheduledDays:['2026-12-22','2026-12-24']},memo]});
 assert.throws(()=>validateCloudSnapshot({...state,items:[{...task,scheduledDays:['2026-12-24']},memo]}),{status:422});
});


test('unchanged cloud polls request metadata only and changed polls return the exact newer snapshot',async()=>{
 const row={revision:2,updated_at:'2026-12-22T00:00:00Z',snapshot:snap};
 let selects=[];
 const mock=async(url)=>{const u=new URL(url);assert.equal(u.searchParams.get('owner_id'),'eq.'+id);const field=u.searchParams.get('select');selects.push(field);return Response.json(field==='revision,updated_at'?[{revision:2,updated_at:row.updated_at}]:[{...row,revision:3}]);};
 assert.deepEqual(await readCloudState(auth,2,mock),{revision:2,updatedAt:row.updated_at,unchanged:true});
 assert.deepEqual(selects,['revision,updated_at']);selects=[];
 assert.deepEqual(await readCloudState(auth,1,mock),{revision:3,updatedAt:row.updated_at,snapshot:snap});
 assert.deepEqual(selects,['revision,updated_at','revision,updated_at,snapshot']);
 selects=[];assert.equal((await readCloudState(auth,null,mock)).revision,3);assert.deepEqual(selects,['revision,updated_at,snapshot']);
 assert.deepEqual(await readCloudState(auth,0,async()=>Response.json([])),{revision:0,updatedAt:null,snapshot:null});
});
