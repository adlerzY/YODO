import {parseDeskBackup} from '../desk-settings.mjs';

export const CLOUD_MAX_BYTES=3*1024*1024;
const uuid=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i;
const jwt=/^[\w-]+\.[\w-]+\.[\w-]+$/;
const loopbacks=new Set(['localhost','127.0.0.1','[::1]']);

export function cloudConfig(env=process.env){
 if(env.DESK_CLOUD_ENABLED!=='true')return null;
 try{
  const supabase=new URL(env.DESK_SUPABASE_URL), origin=new URL(env.DESK_CLOUD_ORIGIN);
  const key=env.DESK_SUPABASE_PUBLISHABLE_KEY,ownerId=env.DESK_CLOUD_OWNER_ID;
  if(supabase.protocol!=='https:'||supabase.href!==supabase.origin+'/'||
     origin.href!==origin.origin+'/'||origin.username||origin.password||
     (origin.protocol!=='https:'&&!(origin.protocol==='http:'&&loopbacks.has(origin.hostname)))||
     !key?.startsWith('sb_publishable_')||!uuid.test(ownerId||''))return null;
  return {url:supabase.origin,key,ownerId:ownerId.toLowerCase(),origin:origin.origin,secure:origin.protocol==='https:'};
 }catch{return null}
}

export class CloudError extends Error{
 constructor(status,code){super(code);this.status=status;this.code=code}
}
export const cloudCookie=config=>config.secure?'__Host-desk-cloud':'desk-cloud-local';

export function requestToken(request,config){
 const name=cloudCookie(config)+'=';
 const value=(request.headers.get('cookie')||'').split(';').map(s=>s.trim()).find(s=>s.startsWith(name))?.slice(name.length);
 return value&&value.length<=3800&&jwt.test(value)?value:null;
}
export function cookieHeader(config,token,maxAge){
 return `${cloudCookie(config)}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Strict${config.secure?'; Secure':''}`;
}
export function sameOrigin(request,config){return request.headers.get('origin')===config.origin}
export function cloudJson(body,status=200,headers={}){
 return Response.json(body,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff',...headers}});
}
export async function cloudBody(request,limit=CLOUD_MAX_BYTES){
 if(!request.headers.get('content-type')?.toLowerCase().startsWith('application/json'))throw new CloudError(415,'json');
 if(Number(request.headers.get('content-length'))>limit)throw new CloudError(413,'limit');
 if(!request.body)throw new CloudError(400,'json');
 const reader=request.body.getReader(), chunks=[];
 let size=0;
 try{
  while(true){
   const {done,value}=await reader.read();
   if(done)break;
   size+=value.byteLength;
   if(size>limit){await reader.cancel();throw new CloudError(413,'limit')}
   chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks,size).toString('utf8'));
 }catch(e){if(e instanceof CloudError)throw e;throw new CloudError(400,'json')}
 finally{reader.releaseLock()}
}
export async function cloudFetch(config,path,{token,body,method=body===undefined?'GET':'POST'}={},fetcher=fetch){
 const res=await fetcher(config.url+path,{method,headers:{apikey:config.key,
  ...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},
  ...(body===undefined?{}:{body:JSON.stringify(body)}),cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
 return res;
}
export async function requireCloudOwner(request,config=cloudConfig(),fetcher=fetch){
 if(!config)return null;
 const token=requestToken(request,config);
 if(!token)return null;
 const res=await cloudFetch(config,'/auth/v1/user',{token},fetcher);
 if([400,401,403,404].includes(res.status))return null;
 if(!res.ok)throw new CloudError(503,'upstream');
 const user=await res.json();
 return user?.id===config.ownerId&&!user.is_anonymous?{config,token,userId:user.id}:null;
}
export async function cloudSignIn(config,body,fetcher=fetch){
 const {email,password}=body||{};
 if(typeof email!=='string'||email.length>254||!email.trim().includes('@')||
    typeof password!=='string'||!password||password.length>1024)throw new CloudError(400,'credentials');
 const res=await cloudFetch(config,'/auth/v1/token?grant_type=password',{body:{email:email.trim(),password}},fetcher);
 if(res.status===429)throw new CloudError(429,'rateLimit');
 if([400,401,403,422].includes(res.status))throw new CloudError(401,'credentials');
 if(!res.ok)throw new CloudError(503,'upstream');
 const result=await res.json(),token=result.access_token;
 if(result.user?.id!==config.ownerId||result.user?.is_anonymous||
    typeof token!=='string'||token.length>3800||!jwt.test(token))throw new CloudError(401,'credentials');
 const maxAge=Math.max(1,Math.min(3600,Math.floor(Number(result.expires_in))||300));
 return cookieHeader(config,token,maxAge);
}
export function revisionNumber(v){return Number.isSafeInteger(v)&&v>=0&&v<=2147483646}
export function validateCloudSnapshot(snapshot){
 try{return parseDeskBackup(JSON.stringify({version:1,exportedAt:new Date().toISOString(),data:snapshot})).data}
 catch{throw new CloudError(422,'schema')}
}
export async function readCloudState(auth,version,fetcher=fetch){
 const query=async fields=>{
  const res=await cloudFetch(auth.config,`/rest/v1/desk_workspaces?owner_id=eq.${auth.userId}&select=${fields}&limit=1`,{token:auth.token},fetcher);
  if(!res.ok)throw new CloudError(res.status===401?401:503,'upstream');
  const [row]=await res.json();
  if(row&&!revisionNumber(row.revision))throw new CloudError(503,'upstream');
  return row;
 };
 const empty={revision:0,updatedAt:null,snapshot:null};
 // An unchanged poll needs only revision metadata. A changed poll then reads
 // the snapshot and its actual revision together, even across a concurrent write.
 if(version!==null&&version!==undefined){
  const metadata=await query('revision,updated_at');
  if(!metadata)return empty;
  if(metadata.revision===version)return {revision:metadata.revision,updatedAt:metadata.updated_at,unchanged:true};
 }
 const row=await query('revision,updated_at,snapshot');
 if(!row)return empty;
 return row.revision===version?
  {revision:row.revision,updatedAt:row.updated_at,unchanged:true}:
  {revision:row.revision,updatedAt:row.updated_at,snapshot:validateCloudSnapshot(row.snapshot)};
}
export async function saveCloudState(auth,body,fetcher=fetch){
 if(!revisionNumber(body?.revision))throw new CloudError(422,'revision');
 const snapshot=validateCloudSnapshot(body.snapshot);
 const res=await cloudFetch(auth.config,'/rest/v1/rpc/desk_save_workspace',{token:auth.token,
   body:{expected_revision:body.revision,new_snapshot:snapshot}},fetcher);
 if(!res.ok)throw new CloudError(res.status===401?401:503,'upstream');
 const saved=await res.json();
 if(!revisionNumber(saved?.revision))throw new CloudError(503,'upstream');
 if(saved.conflict===true)return {conflict:true,revision:saved.revision};
 return {revision:saved.revision,updatedAt:saved.updatedAt};
}
export async function cloudBackups(auth,rev,fetcher=fetch){
 const suffix=rev===null?'&select=revision,updated_at&order=revision.desc&limit=20':
  `&revision=eq.${rev}&select=revision,updated_at,snapshot&limit=1`;
 const res=await cloudFetch(auth.config,`/rest/v1/desk_cloud_backups?owner_id=eq.${auth.userId}${suffix}`,{token:auth.token},fetcher);
 if(!res.ok)throw new CloudError(res.status===401?401:503,'upstream');
 const rows=await res.json();
 if(rev===null)return {backups:rows.map(r=>({revision:r.revision,updatedAt:r.updated_at}))};
 if(!rows[0])throw new CloudError(404,'missing');
 return {revision:rows[0].revision,updatedAt:rows[0].updated_at,snapshot:validateCloudSnapshot(rows[0].snapshot)};
}
