import {dispatchDeskReminders} from '../app/desk-push-dispatch.mjs';
import {pushConfig} from '../app/desk-push-config.mjs';
const env=process.env,dryRun=process.argv.includes('--dry-run');
const push=pushConfig(env),owner=env.DESK_CLOUD_OWNER_ID;
if(!push||!owner||!/^[a-f0-9-]{36}$/i.test(owner)||!env.DESK_SUPABASE_URL||!env.DESK_SUPABASE_SERVICE_ROLE_KEY){
 console.error('Desk push is off or missing scheduler configuration.');
 process.exit(1);
}
const serviceRole=env.DESK_SUPABASE_SERVICE_ROLE_KEY;
const base=new URL(env.DESK_SUPABASE_URL);
if(base.protocol!=='https:'||base.port||base.username||base.password||base.pathname!=='/'||
 !base.hostname.endsWith('.supabase.co')){
 console.error('Expected an HTTPS managed Supabase project origin.');
 process.exit(1);
}
async function rest(table,params,options={}){
 const {method='GET',body,prefer}=options;
 const res=await fetch(new URL('/rest/v1/'+table+'?'+new URLSearchParams(params),base),{
  method,signal:AbortSignal.timeout(7000),redirect:'error',
  headers:{apikey:serviceRole,Authorization:'Bearer '+serviceRole,'Content-Type':'application/json',...(prefer?{Prefer:prefer}:{})},
  ...(body?{body:JSON.stringify(body)}:{})
 });
 if(!res.ok)throw new Error('Database returned status '+res.status);
 if(res.status===204||method==='DELETE')return null;
 return res.json();
}
try{
 let webpush;
 if(!dryRun){
  if(!env.DESK_VAPID_SUBJECT||!env.DESK_VAPID_PRIVATE_KEY)throw new Error('VAPID private key or contact subject missing');
  // The scheduler alone installs the established web-push library. No app/runtime dependency.
  webpush=(await import('web-push')).default;
  webpush.setVapidDetails(env.DESK_VAPID_SUBJECT,push.publicKey,env.DESK_VAPID_PRIVATE_KEY);
 }
 const [rows,subscriptions]=await Promise.all([
  rest('desk_workspaces',{owner_id:'eq.'+owner,select:'snapshot',limit:'1'}),
  rest('desk_push_subscriptions',{owner_id:'eq.'+owner,select:'id,endpoint,p256dh,auth',order:'created_at.desc',limit:'30'})
 ]);
 const result=await dispatchDeskReminders({
  snapshot:rows[0]?.snapshot,subscriptions,dryRun,
  claim:async(subscription_id,occurrence_tag)=>{
   const rows=await rest('desk_push_receipts',{on_conflict:'subscription_id,occurrence_tag'},{
    method:'POST',prefer:'resolution=ignore-duplicates,return=representation',body:{subscription_id,occurrence_tag}
   });
   return Array.isArray(rows)&&rows.length===1;
  },
  remove:id=>rest('desk_push_subscriptions',{owner_id:'eq.'+owner,id:'eq.'+id},{method:'DELETE'}),
  send:(subscription,payload)=>webpush.sendNotification(subscription,JSON.stringify(payload),{TTL:180,timeout:6000,urgency:'normal'})
 });
 if(!dryRun&&new Date().getUTCMinutes()===0){
  await rest('desk_push_receipts',{claimed_at:'lt.'+new Date(Date.now()-48*3600*1000).toISOString()},{method:'DELETE'});
 }
 console.log(JSON.stringify({dryRun,...result}));
 if(result.failed)process.exitCode=2;
}catch(error){
 // Avoid accidental secrets in push/vendor exception bodies or headers.
 console.error('Desk notification dispatch failed. Check dependencies, database schema, and environment.');
 process.exitCode=1;
}
