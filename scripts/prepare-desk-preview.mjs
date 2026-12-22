// Prepare a standalone Next.js preview. Never link, upload, or copy a checkout wholesale.
import {lstatSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,writeFileSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=realpathSync(dirname(dirname(fileURLToPath(import.meta.url))));
const stage=mkdtempSync(join(root,'.desk-preview-'));
const files=['public/icons/manifest.webmanifest','public/icons/desk-16.png','public/icons/desk-32.png','public/icons/desk-180.png','public/icons/desk-192.png','public/icons/desk-512.png','public/icons/desk-maskable-512.png',
 'package.json','package-lock.json','proxy.js','public/desk-reminders-sw.js',
 'public/day-icons/sprout.svg','public/day-icons/parcel.svg','public/day-icons/orbit.svg',
 'public/fonts/Vazirmatn-Medium.woff2','public/fonts/OFL-Vazirmatn.txt'];
function collect(dir){
 for(const entry of readdirSync(join(root,dir),{withFileTypes:true})){
  if(entry.name.startsWith('.')||entry.isSymbolicLink())throw Error('Unexpected app entry');
  const file=dir+'/'+entry.name;
  if(entry.isDirectory())collect(file);
  else if(/^[\w-]+\.(jsx?|mjs|css)$/.test(entry.name))files.push(file);
 }
}
collect('app');
const forbidden=/[a-z]:[\\/]Users[\\/]|\/Users\/|\.codex|SKILL\.md|adler|پروژه‌ها|BEGIN [\w ]*PRIVATE KEY|gh[pousr]_[\w-]{30}|sb_secret_[\w-]{15}|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i;
for(const file of files){
 const src=join(root,file),dst=join(stage,file);
 if(!lstatSync(src).isFile()||realpathSync(src)!==src)throw Error('Unsafe path '+file);
 let content=readFileSync(src);
 if(!file.endsWith('.woff2')&&!file.endsWith('.png')){
  content=content.toString('utf8');
  if(file==='app/page.jsx'){
   const from=content.indexOf('function seed('),to=content.indexOf('function DayTitleBands(',from);
   if(from<0||to<0)throw Error('Review preview seed');
   content=content.slice(0,from)+'function seed(){return {items:[],done:{},passes:{},boards:[]};}\n'+content.slice(to);
   content=content.replaceAll('پروژه‌ها','پروژه‌ها').replaceAll("arena:'Projects'","arena:'Projects'");
  }
  if(file==='app/DeskDocs.jsx')content=content.replace("process.env.NEXT_PUBLIC_DESK_STATIC==='1'","true");
  if(file==='app/cloud/desk-cloud-server.mjs')content=content.replace('function cloudConfig(env=process.env)','function cloudConfig(env={})');
  if(file==='app/desk-push-config.mjs')content=content.replace('function pushConfig(env=process.env)','function pushConfig(env={})');
  content=content.replaceAll('yodo-','preview-');
  if(forbidden.test(content)||/function (cloudConfig|pushConfig)\(env=process\.env\)/.test(content))throw Error('Review '+file);
 }
 mkdirSync(dirname(dst),{recursive:true});
 writeFileSync(dst,content);
}
console.log(stage);
