import {dayIcons} from '../app/day-icons.mjs';
import {spawnSync} from 'node:child_process';
import {
 cpSync,existsSync,lstatSync,mkdtempSync,readFileSync,readdirSync,
 realpathSync,renameSync,rmSync,writeFileSync,
} from 'node:fs';
import {dirname,isAbsolute,join,relative,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=realpathSync(dirname(dirname(fileURLToPath(import.meta.url))));

const outputMarker='.desk-pages-export.json';
const [baseArg,editionArg,...later]=process.argv.slice(2);
const edition=editionArg?.slice('--edition='.length)||'local';
if(editionArg&&!['--edition=demo'].includes(editionArg))throw Error('Invalid static edition');
const target=join(root,edition==='local'?'out-pages':'out-pages-'+edition);
if(!baseArg?.startsWith('--base-path=')||later.length){
 throw new Error('Use npm run build:pages -- --base-path=/YOUR_REPOSITORY (or --base-path= for root hosting).');
}
const prefix=baseArg.slice('--base-path='.length);
if(prefix!==''&&(!/^\/[A-Za-z0-9][A-Za-z0-9_.-]{0,99}$/.test(prefix)||prefix==='/.'||prefix==='/..')){
 throw new Error('The base path must be empty or one repository slug such as /TODO.');
}
const next=join(root,'node_modules','next','dist','bin','next');
if(!existsSync(next))throw new Error('Install dependencies with npm ci first.');
const stage=mkdtempSync(join(root,'.desk-pages-stage-'));
const old=join(stage,'old-out');
let priorSaved=false;
const inWorkspace=file=>{
 const rel=relative(root,resolve(file));
 return rel!==''&&rel!=='..'&&!rel.startsWith('..'+sep)&&!isAbsolute(rel);
};
function safePath(file){
 if(!inWorkspace(file)||existsSync(file)&&(!inWorkspace(realpathSync(file))||lstatSync(file).isSymbolicLink())){
  throw new Error('Refusing to touch a path outside the export workspace: '+file);
 }
 return file;
}
function verifyReplaceableOutput(){
 if(!existsSync(target))return;
 safePath(target);
 const marker=join(target,outputMarker);
 if(!lstatSync(target).isDirectory()||!existsSync(marker)||lstatSync(marker).isSymbolicLink())
  throw new Error('out-pages already exists without the static export marker. Move it out of the way first.');
 let info;
 try{info=JSON.parse(readFileSync(marker,'utf8'));}catch{}
 if(info?.builder!=='desk-pages-v1')throw new Error('out-pages contains an unrelated directory; not replacing it.');
}
function staged(file,work){
 const path=join(stage,file);
 const source=readFileSync(path,'utf8'),updated=work(source);
 writeFileSync(path,updated);
}
function visit(path,callback){
 for(const entry of readdirSync(path,{withFileTypes:true})){
  const file=join(path,entry.name);
  if(entry.isDirectory())visit(file,callback);
  else if(entry.isFile())callback(file);
 }
}
try{
 verifyReplaceableOutput();
 const app=join(root,'app');
 cpSync(app,join(stage,'app'),{recursive:true,filter:file=>{
  const [head]=relative(app,file).split(sep);
  return head!=='api'&&head!=='cloud-login'&&!/\.test\.(?:mjs|js|jsx)$/.test(file);
 }});
 // Publish only the application's reviewed assets, even on a developer machine.
 const assets=['icons/manifest.webmanifest','icons/desk-16.png','icons/desk-32.png','icons/desk-180.png','icons/desk-192.png','icons/desk-512.png','icons/desk-maskable-512.png',
  'fonts/Vazirmatn-Medium.woff2','fonts/OFL-Vazirmatn.txt',
  ...Object.values(dayIcons).map(([,file])=>'day-icons/'+file)];
 for(const name of assets){
  const source=join(root,'public',name);
  if(!lstatSync(source).isFile()||realpathSync(source)!==source)throw Error('Unexpected public asset: '+name);
  cpSync(source,join(stage,'public',name));
 }
 cpSync(join(root,'package.json'),join(stage,'package.json'));

 writeFileSync(join(stage,'next.config.mjs'),
  'export default '+JSON.stringify({output:'export',env:{NEXT_PUBLIC_DESK_STATIC:'1'},basePath:prefix,trailingSlash:true,outputFileTracingRoot:root,images:{unoptimized:true}})+';\n');

 // Substitute server-bound surfaces in this build ONLY. The production tree
 // is not edited, stores no secrets in the static bundle, and still uses Next.
 writeFileSync(join(stage,'app','cloud','useDeskCloud.js'),
  "export default function useDeskCloud(){return {configured:false,signedIn:false,linked:false,status:'idle'};}\n");
 writeFileSync(join(stage,'app','cloud','DeskCloudSync.jsx'),`'use client';
import {useDeskLocale} from '../locale';
export default function DeskCloudSync(){
 const {t}=useDeskLocale();
 return <p>{t('این نسخه فقط روی همین مرورگر ذخیره می‌کند. برای جابه‌جایی، پشتیبان JSON بگیر.','This edition stores data only in this browser. Export a JSON backup to move it.')}</p>;
}
`);
 writeFileSync(join(stage,'app','DeskReminders.jsx'),
  'export function useLocalReminders(){}\nexport default function DeskReminders(){return null;}\n');

 // Start with an empty workspace instead of publishing test activities, and
 // namespace project-path keys to avoid accidental collisions with siblings.
 staged('app/page.jsx',source=>{
  const from=source.indexOf('function seed(');
  const marker='function DayTitleBands(';
  const to=source.indexOf(marker,from);
  if(from<0||to<0)throw new Error('Static seed anchor changed; verify fresh workspaces start empty.');
  return source.slice(0,from)+'function seed(){return {items:[],done:{},passes:{},boards:[]};}\n'+source.slice(to);
 });
 if(edition!=='local'){
  cpSync(join(root,'docs','assets','iran-lion-sun.svg'),join(stage,'public','flags','iran-lion-sun.svg'));
  cpSync(join(root,'docs','demo','fixture.mjs'),join(stage,'app','sample-fixture.mjs'));
  writeFileSync(join(stage,'app','showcase-seed.mjs'),readFileSync(join(root,'scripts','showcase-seed.mjs'),'utf8').replace('../docs/demo/fixture.mjs','./sample-fixture.mjs'));
  staged('app/page.jsx',source=>{
   const from=source.indexOf('function seed(){'),to=source.indexOf('function DayTitleBands(',from);
   const seed="function seed(n){const l=new URLSearchParams(location.search).get('lang')==='fa'?'fa':'en';return showcaseSeed(n,l);}\n";
   return (source.slice(0,from)+"import {showcaseSeed,withoutShowcaseSamples} from './showcase-seed.mjs';\n"+seed+source.slice(to)).replace('<LocalReminderRuntime data={data}/>','<LocalReminderRuntime data={data}/>{withoutShowcaseSamples(data)!==data&&<button type="button" className="publicStartFresh" onClick={()=>{if(window.confirm(t("فقط نمونه‌های دست‌نخورده حذف شوند؟ مواردی که خودت ساخته یا ویرایش کرده‌ای باقی می‌مانند.","Remove unchanged sample entries? Your own and edited entries will remain.")))save(withoutShowcaseSamples(dataRef.current))}}>{t("شروع از صفر","Start fresh")}</button>}').replace('setData(snapshot.data);',"const requestedLanguage=new URLSearchParams(location.search).get('lang');setData(requestedLanguage==='fa'||requestedLanguage==='en'?{...snapshot.data,language:requestedLanguage}:snapshot.data);").replace('onClearDemo={demoClear}','onClearDemo={undefined}');
  });
  staged('app/layout.jsx',source=>source.replace('<body>', '<body><aside className="publicEdition"><a href="../">YODO</a> · Public workspace · Saved only on this device / میز کار عمومی · ذخیره فقط روی همین دستگاه · <a className="publicDocsEn" href="../guide/">Docs</a><a className="publicDocsFa" href="../guide/fa/" lang="fa">مستندات</a> · <a href="?lang=en" lang="en">🇺🇸 English</a> · <a href="?lang=fa" lang="fa"><img width="18" height="12" alt="" src="'+prefix+'/flags/iran-lion-sun.svg"/> فارسی</a></aside>'));
  staged('app/style.css',s=>s+'\n.publicEdition{font:12px system-ui;padding:5px 12px;color:#ddd;background:#163524;text-align:center}.publicEdition a{color:#81ffab}.publicStartFresh{position:fixed;inset:auto 12px 12px auto;z-index:25;padding:5px 9px;border-radius:8px;background:#1a3b28;color:#a6ffd1;font-size:12px}html[lang=fa] .publicDocsEn,html:not([lang=fa]) .publicDocsFa{display:none}\n');
 }
 const namespace='desk-pages:'+(edition==='demo'?'/playground':prefix||'/')+':';
 visit(join(stage,'app'),file=>{
  if(!/\.(?:mjs|js|jsx|css)$/.test(file))return;
  const source=readFileSync(file,'utf8');
  const next=source
   .replace(/(['"`])\/(fonts|docs|day-icons|icons)\//g,(_,quote,dir)=>quote+prefix+'/'+dir+'/')
   .replace(/url\(\/(fonts|docs|day-icons|icons)\//g,(_,dir)=>'url('+prefix+'/'+dir+'/')
   .replace(/(['"`])(yodo-(?:desk|personal-desk)[\w-]*)(?=['"`])/g,(_,quote,name)=>quote+namespace+name);
  if(next!==source)writeFileSync(file,next);
 });
 const env={...process.env,NEXT_TELEMETRY_DISABLED:'1'};
 for(const key of Object.keys(env))if(key.startsWith('DESK_CLOUD_')||key.startsWith('DESK_SUPABASE_')||key.startsWith('DESK_PUSH_'))delete env[key];
 const build=spawnSync(process.execPath,[next,'build','--webpack'],{cwd:stage,env,stdio:'inherit'});
 if(build.error)throw build.error;
 if(build.status!==0)throw new Error('Static Next export did not complete.');

 const out=join(stage,'out');
 const html=readFileSync(join(out,'index.html'),'utf8');
 for(const name of assets)if(!existsSync(join(out,name)))throw Error('Missing asset: '+name);
 if(!html.includes(prefix+'/icons/manifest.webmanifest')||!html.includes(prefix+'/icons/desk-32.png'))throw Error('Incorrect app icon base path.');
 if(!html.includes(prefix+'/_next/static/'))throw new Error('Static entry point has no correctly prefixed bundle URLs.');
 if(existsSync(join(out,'docs'))||existsSync(join(out,'api'))||existsSync(join(out,'cloud-login'))||existsSync(join(out,'desk-reminders-sw.js')))
  throw new Error('Unexpected online-only route in static export.');
 writeFileSync(join(out,'.nojekyll'),'');
 writeFileSync(join(out,outputMarker),JSON.stringify({builder:'desk-pages-v1',basePath:prefix})+'\n');

 verifyReplaceableOutput();
 if(existsSync(target)){renameSync(safePath(target),safePath(old));priorSaved=true;}
 try{renameSync(safePath(out),safePath(target));}
 catch(error){if(priorSaved)renameSync(safePath(old),safePath(target));throw error;}
 console.log('Static Pages artifact:',target);
 console.log('Host the contents of out-pages at '+(prefix||'/')+'/. No files were published.');
}finally{
 rmSync(safePath(stage),{recursive:true,force:true});
}
