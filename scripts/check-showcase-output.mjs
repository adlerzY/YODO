import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
const root=new URL('../out-showcase/',import.meta.url);
test('combined site has one actual Next app, local flags and no server endpoints',async()=>{
 const base=new URL('demo/',root),html=await readFile(new URL('index.html',base),'utf8');
 assert.match(html,/\/demo\/_next\/static\//);
 assert.ok(html.includes('/demo/flags/iran-lion-sun.svg'));
 const assets=[...html.matchAll(/(?:src|href)="(\/demo\/_next\/[^"]+)"/g)];
 assert.ok(assets.length);
 for(const [,asset] of assets)assert.ok((await stat(new URL(asset.slice(1),root))).isFile());
 for(const dir of [root,base]){
  const files=await readdir(dir);
  for(const denied of ['api','cloud-login','desk-reminders-sw.js'])assert.ok(!files.includes(denied));
 }
 assert.ok((await readFile(new URL('index.html',root),'utf8')).includes('YODO'));
});
test('retired playground is only a same-origin redirect retaining language and hash',async()=>{
 const base=new URL('playground/',root);
 const files=await readdir(base);
 assert.deepEqual(files.sort(),['index.html','redirect.js']);
 const html=await readFile(new URL('index.html',base),'utf8'),js=await readFile(new URL('redirect.js',base),'utf8');
 assert.doesNotMatch(html,/_next/);
 assert.match(html,/src="\.\/redirect.js"/);
 const url=new URL('https://sample.invalid/playground/?lang=fa#/bank');
 let href;
 const location={href:url.href,search:url.search,hash:url.hash,replace:target=>{href=target;}};
 Function('location',js)(location);
 assert.equal(href,'https://sample.invalid/demo/?lang=fa#/bank');
});
test('start fresh removes pristine samples, not edits, links or user notes',async()=>{
 const {showcaseSeed,withoutShowcaseSamples}=await import('./showcase-seed.mjs');
 const seed=showcaseSeed('2026-04-15','en'),edited={...seed.items[0],name:'My garden'};
 const own={id:'own',kind:'note',day:'2026-04-15',name:'Personal',links:['notes']};
 const next=withoutShowcaseSamples({...seed,items:[edited,...seed.items.slice(1),own]});
 assert.deepEqual(next.items.map(x=>x.id),[edited.id,'notes',own.id]);
 assert.deepEqual(next.boards,[]);
 assert.deepEqual(next.done,{});
 assert.deepEqual(withoutShowcaseSamples(seed).items,[]);
 const personal={items:[own],boards:[],done:{}};
 assert.equal(withoutShowcaseSamples(personal),personal);
});

test('showcase preserves the published local storage namespace and preloads its local font',async()=>{
 const base=new URL('demo/',root),html=await readFile(new URL('index.html',base),'utf8');
 assert.match(html,/rel="preload"[^>]*href="\/demo\/fonts\/Vazirmatn-Medium\.woff2"/);
 const dir=new URL('_next/static/chunks/',base),files=await readdir(dir,{recursive:true});
 const source=(await Promise.all(files.filter(f=>f.endsWith('.js')).map(f=>readFile(new URL(f.replaceAll('\\','/'),dir),'utf8')))).join('\n');
 assert.ok(source.includes('desk-pages:/playground:yodo-personal-desk-v1'),'published browser storage key must stay stable');
 assert.doesNotMatch(source,/(?:adler|preview)-personal-desk-v1/,'private workspace namespaces must not enter the public bundle');
});
