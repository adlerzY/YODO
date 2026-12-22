export const dayIcons={
 'mark-v1':['جوانه','sprout.svg'],
 gift:['هدیه','parcel.svg'],
 'mark-star':['ستاره','orbit.svg']
};
export const customDayIconLimit=16;
export const maxDayIconSourceBytes=1_500_000;
export const maxDayIconSourceSide=2048;
export const maxDayIconSide=80;
export const maxDayIconDataUrl=42_000;
const prefix='data:image/png;base64,';
const customId=/^custom-[a-f\d]{8}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{4}-[a-f\d]{12}$/i;
export const isCustomDayIconId=id=>typeof id==='string'&&customId.test(id);
export function validDayIcon(id,catalog){
 if(typeof id!=='string')return '';
 if(Object.hasOwn(dayIcons,id))return id;
 // Grouping only compares references. Mutations pass the actual catalog.
 return isCustomDayIconId(id)&&(catalog===undefined||Object.hasOwn(catalog||{},id))?id:'';
}
const pngMagic=[137,80,78,71,13,10,26,10];
const match=(bytes,offset,values)=>offset+values.length<=bytes.length&&values.every((v,i)=>bytes[offset+i]===v);
const text=(bytes,offset,value)=>match(bytes,offset,Array.from(value,c=>c.charCodeAt(0)));
function pngInfo(bytes){
 if(bytes.length<33||!match(bytes,0,pngMagic)||!text(bytes,12,'IHDR'))return null;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(v.getUint32(8)!==13)return null;
 return {type:'image/png',width:v.getUint32(16),height:v.getUint32(20)};
}
const SOF=new Set([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf]);
function jpegInfo(bytes){
 if(!match(bytes,0,[0xff,0xd8]))return null;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 let p=2;
 while(p+3<bytes.length){
  if(bytes[p++]!==255)return null;
  while(p<bytes.length&&bytes[p]===255)p++;
  const marker=bytes[p++];
  if(marker===0xda||marker===0xd9||p+2>bytes.length)return null;
  if(marker===0x01||marker>=0xd0&&marker<=0xd7)continue;
  const length=v.getUint16(p);
  if(length<2||p+length>bytes.length)return null;
  if(SOF.has(marker)){
   if(length<8)return null;
   return {type:'image/jpeg',width:v.getUint16(p+5),height:v.getUint16(p+3)};
  }
  p+=length;
 }
 return null;
}
function webpInfo(bytes){
 if(bytes.length<26||!text(bytes,0,'RIFF')||!text(bytes,8,'WEBP'))return null;
 const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength),end=v.getUint32(4,true)+8;
 if(end!==bytes.length)return null;
 for(let p=12;p+8<=end;){
  const n=v.getUint32(p+4,true),at=p+8,next=at+n+(n%2);
  if(next>end)return null;
  let width,height;
  if(text(bytes,p,'VP8X')&&n>=10){
   width=1+bytes[at+4]+(bytes[at+5]<<8)+(bytes[at+6]<<16);
   height=1+bytes[at+7]+(bytes[at+8]<<8)+(bytes[at+9]<<16);
  }else if(text(bytes,p,'VP8L')&&n>=5&&bytes[at]===0x2f){
   const bits=v.getUint32(at+1,true);
   width=1+(bits&0x3fff);height=1+((bits>>>14)&0x3fff);
  }else if(text(bytes,p,'VP8 ')&&n>=10&&match(bytes,at+3,[0x9d,1,0x2a])){
   width=v.getUint16(at+6,true)&0x3fff;
   height=v.getUint16(at+8,true)&0x3fff;
  }
  if(width!==undefined)return {type:'image/webp',width,height};
  p=next;
 }
 return null;
}
export function localIconInfo(data){
 if(!(data instanceof Uint8Array)||!data.length||data.length>maxDayIconSourceBytes)return null;
 const info=pngInfo(data)||jpegInfo(data)||webpInfo(data);
 return info&&info.width>0&&info.height>0&&info.width<=maxDayIconSourceSide&&info.height<=maxDayIconSourceSide?info:null;
}
export function validDayIconAsset(icon){
 if(!icon||Object.getPrototypeOf(icon)!==Object.prototype||Object.keys(icon).some(k=>k!=='name'&&k!=='src')||
  typeof icon.name!=='string'||!icon.name.trim()||icon.name.length>32||
  typeof icon.src!=='string'||icon.src.length>maxDayIconDataUrl||!icon.src.startsWith(prefix))return false;
 const b64=icon.src.slice(prefix.length);
 if(!b64.length||b64.length%4||!/^[a-zA-Z0-9+/]+={0,2}$/.test(b64))return false;
 try{
  const bytes=Uint8Array.from(atob(b64),c=>c.charCodeAt(0)),info=pngInfo(bytes);
  if(!info||!info.width||!info.height||info.width>maxDayIconSide||info.height>maxDayIconSide)return false;
  const v=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);let pixels=false;
  for(let p=8;p+12<=bytes.length;){
   const n=v.getUint32(p),next=p+12+n;
   if(next>bytes.length||text(bytes,p+4,'acTL')||text(bytes,p+4,'fcTL')||text(bytes,p+4,'fdAT'))return false;
   if(text(bytes,p+4,'IDAT')&&n)pixels=true;
   if(text(bytes,p+4,'IEND'))return n===0&&pixels&&next===bytes.length;
   p=next;
  }
 }catch{}
 return false;
}
export function validDayIconCatalog(icons){
 return !!icons&&Object.getPrototypeOf(icons)===Object.prototype&&Object.keys(icons).length<=customDayIconLimit&&Object.entries(icons).every(([id,icon])=>isCustomDayIconId(id)&&validDayIconAsset(icon));
}
export function addCustomDayIcon(data,id,icon){
 const existing=data.customDayIcons??{};
 if(!isCustomDayIconId(id)||Object.hasOwn(existing,id)||Object.keys(existing).length>=customDayIconLimit||!validDayIconAsset(icon))return null;
 return {...data,customDayIcons:{...existing,[id]:icon}};
}

