// Manual checks and dirty writes are never suppressed.
export const CLOUD_FOCUS_WINDOW=10000;
export function skipCloudRead({sameHash,automatic=false,dirtyOnly=false,lastContact=null,now=Date.now()}){
 return sameHash&&automatic&&lastContact!==null&&(dirtyOnly||now-lastContact>=0&&now-lastContact<CLOUD_FOCUS_WINDOW);
}
