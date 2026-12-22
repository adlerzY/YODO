import test from 'node:test';
import assert from 'node:assert/strict';
import {addCustomDayIcon,customDayIconLimit,localIconInfo,validDayIconAsset,validDayIconCatalog,validDayIcon} from './app/day-icons.mjs';
import {readLocalDayIcon} from './app/day-icon-import.mjs';
import {parseDeskBackup,serializeDeskBackup} from './app/desk-settings.mjs';
import {addAnnualEntry} from './app/annual-entry.mjs';
import {editDayTopic} from './app/day-topic.mjs';
import {annualBands} from './app/annual-bands.mjs';
const a='2026-12-22',id='custom-00112233-4455-6677-8899-aabbccddeeff';
const b64='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf5sAAAAASUVORK5CYII=';
const png=Buffer.from(b64,'base64');
const icon={name:'Blue badge',src:'data:image/png;base64,'+b64};
const valid={items:[],done:{},customDayIcons:{[id]:icon}};
test('sniff local PNG, JPEG and WebP by bytes and reject SVG, invalid sizes and false claims',()=>{
 assert.deepEqual(localIconInfo(png),{type:'image/png',width:1,height:1});
 const jpeg=Uint8Array.of(255,216,255,192,0,8,8,0,32,0,48,1);
 assert.deepEqual(localIconInfo(jpeg),{type:'image/jpeg',width:48,height:32});
 const webp=Buffer.alloc(30);webp.write('RIFF');webp.writeUInt32LE(22,4);webp.write('WEBPVP8X',8);webp.writeUInt32LE(10,16);webp[24]=39;webp[27]=59;
 assert.deepEqual(localIconInfo(webp),{type:'image/webp',width:40,height:60});
 const giant=Buffer.from(png);giant.writeUInt32BE(50000,16);
 assert.equal(localIconInfo(giant),null);
 assert.equal(localIconInfo(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"></svg>')),null);
 assert.equal(localIconInfo(Buffer.alloc(1_500_001)),null);
});
test('catalog accepts only real small PNG data URLs with custom IDs; remote/SVG/wrong origins fail',()=>{
 assert.equal(validDayIconAsset(icon),true);
 assert.equal(validDayIconCatalog({[id]:icon}),true);
 for(const src of ['https://example.test/mark.png','data:image/svg+xml;base64,'+b64,'data:image/png;base64,%3cscript','data:image/png;base64,'+b64.slice(0,-8)]){
  assert.equal(validDayIconAsset({...icon,src}),false,src);
 }
 assert.equal(validDayIconCatalog({gift:icon}),false);
 assert.equal(validDayIconAsset({...icon,name:'a'.repeat(33)}),false);
 const giant=Buffer.from(png);giant.writeUInt32BE(81,16);
 assert.equal(validDayIconAsset({...icon,src:'data:image/png;base64,'+giant.toString('base64')}),false);
 assert.equal(validDayIcon('mark-v1',{}),'mark-v1');
 assert.equal(validDayIcon(id,{}),'');
 assert.equal(validDayIcon(id,valid.customDayIcons),id);
 assert.equal(validDayIcon(id),id);
});
test('safe bounded add, day edits, grouping and backup round-trip use the same named custom icon',()=>{
 const empty={items:[],done:{}};
 assert.deepEqual(addCustomDayIcon(empty,id,icon),valid);
 assert.equal(addCustomDayIcon(valid,id,icon),null);
 const full=Object.fromEntries(Array.from({length:customDayIconLimit},(_,n)=>[id.slice(0,-12)+String(n).padStart(12,'0'),icon]));
 assert.equal(addCustomDayIcon({...empty,customDayIcons:full},id,icon),null);
 const opts={newId:()=> 'item-id',categories:[]};
 const quick=addAnnualEntry(valid,{day:a,name:'Some title',color:'gold',icon:id},opts);
 assert.equal(quick.dayLooks[a].icon,id);
 assert.equal(addAnnualEntry(empty,{day:a,name:'Some title',color:'gold',icon:id},opts).dayLooks[a].icon,undefined);
 const next=editDayTopic(quick,a,{color:'gold',mode:'fill',label:'Milestone',icon:'keep'});
 assert.equal(next.dayLooks[a].icon,id);
 const b='2026-12-29',chart=Array(14).fill(null);chart[0]=a;chart[7]=b; const bands=annualBands(chart,{...next.dayLooks,[b]:next.dayLooks[a]},'2026-12-15');
 assert.equal(bands.bands[0]?.icon,id);
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(next)).data,next);
 assert.throws(()=>parseDeskBackup(serializeDeskBackup({...next,customDayIcons:{[id]:{...icon,src:'https://example.test/icon.png'}}})),{code:'schema'});
});
test('local file import ignores spoofed MIME, rasterizes to a PNG, and closes decoder',async()=>{
 const previous={createImageBitmap:globalThis.createImageBitmap,document:globalThis.document};
 let kind,closed=false,drawn;
 globalThis.createImageBitmap=async blob=>{kind=blob.type;return {width:1,height:1,close(){closed=true;}};};
 globalThis.document={createElement(type){assert.equal(type,'canvas');return {getContext(kind){assert.equal(kind,'2d');return {drawImage(...args){drawn=args.slice(1);}};},toDataURL(type){assert.equal(type,'image/png');return icon.src;}};}};
 try{
  const result=await readLocalDayIcon(new File([png],'Blue badge.png',{type:'text/plain'}),'Custom');
  assert.deepEqual(result,icon);
  assert.equal(kind,'image/png');assert.equal(closed,true);assert.deepEqual(drawn,[0,0,1,1]);
  await assert.rejects(readLocalDayIcon(new File(['<svg/>'],'unsafe.svg',{type:'image/svg+xml'}),'Custom'),{message:'format'});
 }finally{
  for(const [key,value] of Object.entries(previous))if(value===undefined)delete globalThis[key];else globalThis[key]=value;
 }
});

