import {cloudConfig,requireCloudOwner} from '../../cloud/desk-cloud-server.mjs';
import {pushConfig,readPushSubscription,safePushEndpoint} from '../../desk-push-config.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store'}});
async function owner(req,cloud){
 try{return await requireCloudOwner(req,cloud)}catch{return null}
}
function rest(auth,method,query,body){
 return fetch(auth.config.url+'/rest/v1/desk_push_subscriptions?'+query,{
  method,cache:'no-store',signal:AbortSignal.timeout(6000),
  headers:{apikey:auth.config.key,Authorization:'Bearer '+auth.token,'Content-Type':'application/json',
   Prefer:method==='POST'?'resolution=merge-duplicates,return=minimal':'return=minimal'},
  ...(body?{body:JSON.stringify(body)}:{})
 });
}
async function smallBody(req){
 if(!req.headers.get('Content-Type')?.toLowerCase().startsWith('application/json'))return null;
 const n=Number(req.headers.get('Content-Length')||0);
 if(n>4096||!req.body)return null;
 const r=req.body.getReader(),d=new TextDecoder('utf-8',{fatal:true});
 let total=0,text='';
 try{
  for(;;){
   const {done,value}=await r.read();if(done)break;
   total+=value.byteLength;
   if(total>4096){await r.cancel();return null}
   text+=d.decode(value,{stream:true});
  }
  return JSON.parse(text+d.decode());
 }catch{return null}
}
export async function GET(req){
 const cloud=cloudConfig(),push=pushConfig();
 if(!cloud||!push||!await owner(req,cloud))return json({enabled:false});
 return json({enabled:true,publicKey:push.publicKey.replace(/=+$/,'')});
}
async function change(req,method){
 const cloud=cloudConfig();
 if(!cloud||(method==='POST'&&!pushConfig()))return json({ok:false},503);
 if(req.headers.get('Origin')!==cloud.origin)return json({ok:false},403);
 const auth=await owner(req,cloud);
 if(!auth)return json({ok:false},401);
 const body=await smallBody(req),endpoint=safePushEndpoint(body?.endpoint),subscription=readPushSubscription(body);
 if(!endpoint||(method==='POST'&&!subscription))return json({ok:false},400);
 try{
  const query=method==='POST'?new URLSearchParams({on_conflict:'owner_id,endpoint'}):new URLSearchParams({owner_id:'eq.'+auth.userId,endpoint:'eq.'+endpoint});
  const response=await rest(auth,method,query,subscription&&method==='POST'?{owner_id:auth.userId,endpoint,p256dh:subscription.keys.p256dh,auth:subscription.keys.auth}:null);
  return json({ok:response.ok},response.ok?200:502);
 }catch{return json({ok:false},502)}
}
export function POST(req){return change(req,'POST')}
export function DELETE(req){return change(req,'DELETE')}
