import {NextResponse} from 'next/server';
import {cloudConfig,requireCloudOwner} from './app/cloud/desk-cloud-server.mjs';

export const config={matcher:['/','/docs/:path*']};
const noStore={'Cache-Control':'private, no-store'};
export async function proxy(req){
 if(process.env.DESK_CLOUD_ENABLED!=='true')return NextResponse.next();
 const settings=cloudConfig();
 if(!settings)return new NextResponse('Private workspace is not configured.',{status:503,headers:noStore});
 try{
  if(!await requireCloudOwner(req,settings)){
   const denied=NextResponse.redirect(new URL('/cloud-login',settings.origin));
   denied.headers.set('Cache-Control',noStore['Cache-Control']);return denied;
  }
  const pass=NextResponse.next();
  pass.headers.set('Cache-Control',noStore['Cache-Control']);
  return pass;
 }catch{return new NextResponse('Private sign-in is temporarily unavailable.',{status:503,headers:noStore})}
}
