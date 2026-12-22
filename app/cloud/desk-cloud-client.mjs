const endpoint='/api/desk-cloud';
export const cloudLinkKey='personal-desk-cloud-link-v1';
export async function cloudRequest({mode,known,revision,method='GET',body}={},fetcher=fetch){
 const query=new URLSearchParams();
 if(mode)query.set('mode',mode);
 if(known!==undefined)query.set('known',String(known));
 if(revision!==undefined)query.set('revision',String(revision));
 const url=query.size?endpoint+'?'+query:endpoint;
 const res=await fetcher(url,{method,cache:'no-store',credentials:'same-origin',
  ...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 const payload=await res.json().catch(()=>({}));
 if(!res.ok)throw Object.assign(new Error(payload.code||'upstream'),{code:payload.code||'upstream',status:res.status,revision:payload.revision});
 return payload;
}
function canonical(value){
 if(Array.isArray(value))return value.map(canonical);
 if(value!==null&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort()
  .filter(key=>value[key]!==undefined).map(key=>[key,canonical(value[key])]));
 return value;
}
const hashes=new WeakMap();
export function snapshotHash(data){
 if(hashes.has(data))return hashes.get(data);
 const pending=crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(canonical(data))))
  .then(bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join(''));
 hashes.set(data,pending);
 return pending;
}
export function readCloudLink(storage=localStorage){
 try{
  const x=JSON.parse(storage.getItem(cloudLinkKey));
  return x&&typeof x.owner==='string'&&Number.isInteger(x.revision)&&x.revision>0&&/^[a-f0-9]{64}$/.test(x.hash)?x:null;
 }catch{return null}
}
export function writeCloudLink(value,storage=localStorage){
 try{if(value)storage.setItem(cloudLinkKey,JSON.stringify(value));else storage.removeItem(cloudLinkKey);return true;}
 catch{return false}
}
