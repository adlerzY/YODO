import {spawnSync} from 'node:child_process';
import {cpSync,existsSync,mkdirSync,mkdtempSync,readFileSync,rmSync,lstatSync,realpathSync,renameSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=realpathSync(dirname(dirname(fileURLToPath(import.meta.url))));
const target=join(root,'out-showcase'),stage=mkdtempSync(join(root,'.desk-showcase-stage-'));
const ready=join(stage,'ready'),old=join(stage,'old'),marker='.yodo-showcase-export';
try{
 cpSync(join(root,'docs'),ready,{recursive:true});
 {const mode='demo';
  const built=spawnSync(process.execPath,[join(root,'scripts/build-desk-pages.mjs'),'--base-path=/'+mode,'--edition='+mode],{cwd:root,env:process.env,stdio:'inherit'});
  if(built.error||built.status!==0)throw built.error||Error(mode+' export failed');
  const bundle=join(root,'out-pages-'+mode),destination=join(ready,mode);
  // Overwrite the lightweight viewer entry point only in the combined Vercel artifact.
  cpSync(bundle,destination,{recursive:true,filter:f=>!f.endsWith('.desk-pages-export.json')});
  if(!readFileSync(join(destination,'index.html'),'utf8').includes('/'+mode+'/_next/static/'))throw Error('Incorrect '+mode+' output paths');
  for(const path of ['api','cloud-login','desk-reminders-sw.js'])if(existsSync(join(destination,path)))throw Error('Unexpected online route: '+path);
 }
 const alias=join(ready,'playground');
 mkdirSync(alias,{recursive:true});
 writeFileSync(join(alias,'index.html'),'<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>YODO demo</title><script src="./redirect.js" defer></script><p><a href="../demo/">Open the YODO demo / مشاهده دمو</a></p></html>');
 writeFileSync(join(alias,'redirect.js'),"const next=new URL('../demo/',location.href);next.search=location.search;next.hash=location.hash;location.replace(next.href);\n");
 writeFileSync(join(ready,marker),'1');
 const exists=existsSync(target);
 if(exists){
  if(lstatSync(target).isSymbolicLink()||realpathSync(target)!==target||!existsSync(join(target,marker)))throw Error('Will not replace existing unmarked out-showcase');
  renameSync(target,old);
 }
 try{renameSync(ready,target)}catch(e){if(exists)renameSync(old,target);throw e;}
 console.log('Combined showcase static artifact: '+target);
}finally{
 if(realpathSync(stage)===stage&&dirname(stage)===root)rmSync(stage,{recursive:true,force:true});
}
