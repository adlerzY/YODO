const endpointHosts=new Set(['fcm.googleapis.com','updates.push.services.mozilla.com','web.push.apple.com']);
const base64url=/^[A-Za-z0-9_-]+={0,2}$/;

export function safePushEndpoint(value){
 if(typeof value!=='string'||value.length>2048)return null;
 try{
  const u=new URL(value);
  if(u.protocol!=='https:'||u.port||u.username||u.password||u.hash)return null;
  if(!endpointHosts.has(u.hostname)&&!u.hostname.endsWith('.notify.windows.com'))return null;
  if(u.pathname==='/'||u.href!==value)return null;
  return u.href;
 }catch{return null}
}
function validKey(value,n,uncompressed=false){
 if(typeof value!=='string'||value.length>100||!base64url.test(value))return false;
 const bytes=Buffer.from(value,'base64url');
 return bytes.length===n&&(!uncompressed||bytes[0]===4);
}
export const validPushPublicKey=value=>validKey(value,65,true);
export function readPushSubscription(value){
 const endpoint=safePushEndpoint(value?.endpoint);
 if(!endpoint||!validKey(value?.keys?.p256dh,65,true)||!validKey(value?.keys?.auth,16))return null;
 return {endpoint,keys:{p256dh:value.keys.p256dh.replace(/=+$/,''),auth:value.keys.auth.replace(/=+$/,'')}};
}
export function pushConfig(env=process.env){
 const publicKey=env.DESK_VAPID_PUBLIC_KEY?.trim();
 return env.DESK_PUSH_ENABLED==='true'&&validPushPublicKey(publicKey)?{publicKey}:null;
}
