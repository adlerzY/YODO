import {createServer} from 'node:http';
import {createReadStream,existsSync,readFileSync,realpathSync,statSync} from 'node:fs';
import {dirname,extname,isAbsolute,join,relative,sep} from 'node:path';
import {fileURLToPath} from 'node:url';

const workspace=realpathSync(dirname(dirname(fileURLToPath(import.meta.url))));
const root=realpathSync(join(workspace,'out-pages'));
if(root!==join(workspace,'out-pages'))throw new Error('Preview requires a generated out-pages directory.');
const {basePath,builder}=JSON.parse(readFileSync(join(root,'.desk-pages-export.json'),'utf8'));
if(builder!=='desk-pages-v1'||typeof basePath!=='string')throw new Error('Build the Pages artifact before previewing it.');
const port=Number(process.env.DESK_PAGES_PREVIEW_PORT||3055);
if(!Number.isInteger(port)||port<1||port>65535)throw new Error('DESK_PAGES_PREVIEW_PORT must be a valid port.');

const type={
 '.html':'text/html; charset=utf-8','.js':'application/javascript; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.css':'text/css',
 '.txt':'text/plain; charset=utf-8','.svg':'image/svg+xml','.jpeg':'image/jpeg','.jpg':'image/jpeg','.png':'image/png','.webp':'image/webp','.woff2':'font/woff2',
};
const send=(res,status,message)=>{
 res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'});
 res.end(message);
};
createServer((req,res)=>{
 if(req.method!=='GET'&&req.method!=='HEAD')return send(res,405,'Preview only supports GET/HEAD.');
 try{
  const path=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  if(basePath&&path===basePath){res.writeHead(308,{Location:basePath+'/'});return res.end();}
  if(!path.startsWith(basePath+'/'))return send(res,404,'Open '+basePath+'/');
  const route=path.slice(basePath.length+1);
  if(route.split('/').some(s=>s.startsWith('.')||s.includes('\\')))return send(res,404,'Not found.');
  const file=join(root,route,(!route||route.endsWith('/'))?'index.html':'');
  if(!existsSync(file)||!statSync(file).isFile())return send(res,404,'Not found.');
  const resolved=realpathSync(file),rel=relative(root,resolved);
  if(!rel||rel==='..'||rel.startsWith('..'+sep)||isAbsolute(rel))return send(res,404,'Not found.');
  res.writeHead(200,{'Content-Type':type[extname(resolved)]||'application/octet-stream',
   'X-Content-Type-Options':'nosniff','Content-Length':statSync(resolved).size,'Cache-Control':'no-store'});
  if(req.method==='HEAD')return res.end();
  const stream=createReadStream(resolved);stream.on('error',()=>res.destroy());stream.pipe(res);
 }catch{return send(res,404,'Not found.');}
}).listen(port,'127.0.0.1',()=>console.log('Pages preview: http://127.0.0.1:'+port+basePath+'/'));
