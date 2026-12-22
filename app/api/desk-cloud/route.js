import {cloudBody,cloudConfig,cloudJson,cloudSignIn,CloudError,cloudBackups,cloudFetch,cookieHeader,readCloudState,requireCloudOwner,revisionNumber,sameOrigin,saveCloudState} from '../../cloud/desk-cloud-server.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';

const handle=fn=>async req=>{
 const config=cloudConfig();
 if(!config)return cloudJson({configured:false},req.method==='GET'?200:503);
 try{
  if(req.method!=='GET'&&!sameOrigin(req,config))throw new CloudError(403,'origin');
  return await fn(req,config);
 }catch(e){return cloudJson({code:e instanceof CloudError?e.code:'upstream'},e instanceof CloudError?e.status:503);}
};
const owner=async(req,config)=>{
 const auth=await requireCloudOwner(req,config);
 if(!auth)throw new CloudError(401,'session');
 return auth;
};
export const GET=handle(async(req,config)=>{
 const url=new URL(req.url),mode=url.searchParams.get('mode');
 if(mode==='session'){const auth=await requireCloudOwner(req,config);return cloudJson({configured:true,signedIn:Boolean(auth),...(auth?{owner:auth.userId}:{})});}
 const auth=await owner(req,config);
 if(mode==='backups'){
  const param=url.searchParams.get('revision'),rev=param===null?null:Number(param);
  if(rev!==null&&(!revisionNumber(rev)||!rev))throw new CloudError(400,'revision');
  return cloudJson(await cloudBackups(auth,rev));
 }
 const param=url.searchParams.get('known'),version=param===null?null:Number(param);
 if(version!==null&&!revisionNumber(version))throw new CloudError(400,'revision');
 return cloudJson(await readCloudState(auth,version));
});
export const POST=handle(async(req,config)=>{
 const body=await cloudBody(req,8192);
 if(body?.action==='sign-in')return cloudJson({signedIn:true},200,{'Set-Cookie':await cloudSignIn(config,body)});
 if(body?.action==='sign-out'){
  const auth=await requireCloudOwner(req,config).catch(()=>null);
  if(auth)await cloudFetch(config,'/auth/v1/logout?scope=local',{token:auth.token,method:'POST'}).catch(()=>null);
  return cloudJson({signedIn:false},200,{'Set-Cookie':cookieHeader(config,'',0)});
 }
 throw new CloudError(400,'action');
});
export const PUT=handle(async(req,config)=>{
 const auth=await owner(req,config),result=await saveCloudState(auth,await cloudBody(req));
 return cloudJson(result,result.conflict?409:200);
});
