const fmt=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{timeZone:'UTC',year:'numeric',month:'numeric',day:'numeric'});
export const iso=(y,m,d)=>new Date(Date.UTC(y,m,d)).toISOString().slice(0,10);
export const add=(key,n)=>{const [y,m,d]=key.split('-').map(Number);return iso(y,m-1,d+n)};
export function parts(key,fa){
 if(!fa)return key.split('-').map(Number);
 const p=Object.fromEntries(fmt.formatToParts(new Date(key+'T12:00:00Z')).map(x=>[x.type,Number(x.value)]));
 return [p.year,p.month,p.day];
}
export const startMonth=(key,fa)=>add(key,1-parts(key,fa)[2]);
export function moveMonth(key,fa,n){
 const start=startMonth(key,fa);
 return startMonth(add(start,n>0?32:-1),fa);
}
export function startYear(key,fa){
 let start=startMonth(key,fa);
 while(parts(start,fa)[1]!==1)start=moveMonth(start,fa,-1);
 return start;
}
export function moveYear(key,fa,n){
 const start=startYear(key,fa);
 return n<0?startYear(add(start,-1),fa):startYear(add(start,367),fa);
}
export const weekOffset=(key,fa)=>(new Date(key+'T12:00:00Z').getUTCDay()-(fa?6:0)+7)%7;
