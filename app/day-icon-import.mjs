import {localIconInfo,maxDayIconSourceBytes,maxDayIconSide,validDayIconAsset} from './day-icons.mjs';

async function openImage(blob){
 if(typeof createImageBitmap==='function'){
  const image=await createImageBitmap(blob);
  return {image,release:()=>image.close()};
 }
 const url=URL.createObjectURL(blob),image=new Image();
 try{
  image.src=url;
  await image.decode();
  return {image,release:()=>URL.revokeObjectURL(url)};
 }catch(error){URL.revokeObjectURL(url);throw error;}
}
export async function readLocalDayIcon(file,fallback){
 if(!file?.size||file.size>maxDayIconSourceBytes)throw new Error('size');
 const bytes=new Uint8Array(await file.arrayBuffer()),info=localIconInfo(bytes);
 if(!info)throw new Error('format');
 const {image,release}=await openImage(new Blob([bytes],{type:info.type}));
 try{
  const width=image.naturalWidth??image.width,height=image.naturalHeight??image.height;
  if(!width||!height||Math.max(width,height)>Math.max(info.width,info.height))throw new Error('format');
  const scale=Math.min(1,maxDayIconSide/Math.max(width,height)),canvas=document.createElement('canvas');
  canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
  const paint=canvas.getContext('2d',{alpha:true});
  if(!paint)throw new Error('format');
  paint.imageSmoothingQuality='high';paint.drawImage(image,0,0,canvas.width,canvas.height);
  const name=String(file.name||'').replace(/\.[^.]*$/,'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,32)||fallback;
  const record={name,src:canvas.toDataURL('image/png')};
  if(!validDayIconAsset(record))throw new Error('format');
  return record;
 }finally{release();}
}

