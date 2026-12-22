import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freshDeskAfterConfirmation,erasePhrase,changeCategory,changeSwatch,parseDeskBackup,serializeDeskBackup,backupMaxBytes,defaultThemeColor} from './app/desk-settings.mjs';
test('erase requires explicit exact phrase and returns a fresh empty desk',()=>{
 assert.equal(freshDeskAfterConfirmation(''),null);
 assert.equal(freshDeskAfterConfirmation('پاک کردن'),null);
 const next=freshDeskAfterConfirmation(erasePhrase);
 assert.deepEqual(next,{items:[],done:{},passes:{},boards:[]});
 assert.notEqual(next,freshDeskAfterConfirmation(erasePhrase));
});
test('category edits preserve identity and existing data',()=>{
 const defaults=[['a','A','#abcdef']];
 const data={items:[{id:'one',cat:'a'}],categories:[['b','B','#123456']]};
 const next=changeCategory(data,defaults,'a','C','#00dc64');
 assert.deepEqual(next.categoryOverrides.a,['a','C','#00dc64']);
 assert.equal(next.items,data.items);
 assert.equal(changeCategory(next,defaults,'b','C','#aa0000'),next);
});
test('custom swatch changes reach all linked days without touching unrelated colors',()=>{
 const data={dayPalette:{x:{name:'Old',hex:'#abcdef'}},dayLooks:{one:{color:'x',label:'Keep',mode:'fill'},two:{color:'gold'}}};
 const next=changeSwatch(data,'x','New','#123456');
 assert.deepEqual(next.dayLooks.one,{color:'x',label:'Keep',mode:'fill',swatch:{name:'New',hex:'#123456'}});
 assert.equal(next.dayLooks.two,data.dayLooks.two);
 assert.equal(changeSwatch(data,'gold','No','#abc123'),data);
});

const at='2026-12-22T03:20:00.000Z';
const richBackup={
 items:[
  {id:'work-1',day:'2026-02-28',name:'تمرین',kind:'task',cat:'custom-category',time:'19:30',body:'تمرین',repeat:'monthly',repeatUntil:'2026-12-31',weekdays:[0,3],monthMode:'nth',monthOrdinal:-1,skippedDays:['2026-04-04'],links:['note-1']},
  {id:'note-1',day:'2026-03-01',name:'سند',kind:'note',document:true,cat:'',time:'',body:'**یادداشت**',repeat:'none',archived:true},
 ],
 done:{'work-1@2026-02-28':true,'work-1@2026-05-01':false},
 passes:{'work-1@2026-06-06':{reason:'تعطیل',at}},
 categories:[['custom-category','تمرین','#00dc64']],
 categoryOverrides:{arena:['arena','پروژه','#5e55a1']},
 dayLooks:{'2026-02-28':{color:'my-color',label:'روز خاص',mode:'fill',icon:'mark-v1',topicId:'topic-1',swatch:{name:'خاص',hex:'#00dc64'}}},
 dayPalette:{'my-color':{name:'خاص',hex:'#00dc64'}},
 dayCategories:{'2026-02-28':'arena'},
 boards:[{id:'board-1',name:'برنامه',board:{nodes:[{id:'node-1',itemId:'note-1',x:20,y:80},{id:'node-2',name:'تصویر',body:'',imageUrl:'https://example.test/card.png',x:60,y:120,color:'#00dc64'}],edges:[{id:'edge-1',from:'node-1',to:'node-2',label:'مثال'}]}}],
 themeColor:"#a679ff",hideYearTitles:true,hideMonthTitles:false,hideAnnualHover:true,hideAnnualChecklist:false,disableAnnualHoverPage:true,
};
test('backup v1 restores an exact copy of a complex exported desk',()=>{
 const raw=serializeDeskBackup(richBackup,at);
 assert.deepEqual(parseDeskBackup(raw),{exportedAt:at,data:richBackup});
 const legacy={items:[],done:{},board:{nodes:[],edges:[]}};
 assert.deepEqual(parseDeskBackup('\uFEFF'+serializeDeskBackup(legacy,at)).data,legacy);
});
test('backup refuses incomplete, wrong-version, unsafe and oversized envelopes',()=>{
 assert.throws(()=>parseDeskBackup('{}'));
 assert.throws(()=>parseDeskBackup(JSON.stringify({version:2,exportedAt:at,data:richBackup})));
 assert.throws(()=>parseDeskBackup('{"version":1,"exportedAt":"'+at+'","data":{"items":[],"done":{},"__proto__":{"bad":true}}}'));
 assert.throws(()=>parseDeskBackup(serializeDeskBackup({items:[],done:{},dayPalette:JSON.parse('{"prototype":{}}')},at)));
 assert.throws(()=>parseDeskBackup(' '.repeat(backupMaxBytes+1)));
});
test('backup rejects unsafe nested shapes before they can reach the desk',()=>{
 const verify=data=>assert.throws(()=>parseDeskBackup(serializeDeskBackup({...richBackup,...data},at)));
 verify({items:[{...richBackup.items[0],weekdays:'2'}]});
 verify({items:[{...richBackup.items[0],day:'2026-02-30'}]});
 verify({items:[{...richBackup.items[0],links:{bad:1}}]});
 verify({items:[{...richBackup.items[0],body:{bad:1}}]});
 verify({items:[richBackup.items[0],richBackup.items[0]]});
 verify({categories:[['custom-category','خراب','url(https://example.test)']]});
 verify({done:{'work-1@2026-05-01':'true'}});
 verify({passes:{'work-1@2026-05-01':{reason:['wrong'],at}}});
 verify({dayLooks:{'2026-03-01':{color:'unknown',mode:'fill'}}});
 verify({boards:[{id:'b',name:'b',board:{nodes:[{id:'n',x:0,y:0,name:'n',imageUrl:'javascript:alert(1)'}],edges:[]}}]});
 verify({boards:[{id:'b',name:'b',board:{nodes:[],edges:[{id:'e',from:'missing',to:'missing'}]}}]});
 verify({disableAnnualHoverPage:'false'});
});


test('backup preserves dashboard visibility/order and rejects zero visible panels',()=>{
 const layout={visible:{calendar:false,focus:true,annual:true},side:'calendar-left',annual:'above'};
 const d={items:[],done:{},layout};
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(d,at)).data,d);
 assert.throws(()=>parseDeskBackup(serializeDeskBackup({...d,layout:{...layout,visible:{calendar:false,focus:false,annual:false}}},at)));
});

test('backup preserves any safe accent hex, omits absent colors, and rejects CSS expressions',()=>{
 assert.equal(defaultThemeColor,'#00dc64');
 const raw=serializeDeskBackup({items:[],done:{},themeColor:'#ABC123'},at);
 assert.equal(parseDeskBackup(raw).data.themeColor,'#ABC123');
 assert.equal(parseDeskBackup(serializeDeskBackup({items:[],done:{}},at)).data.themeColor,undefined);
 assert.throws(()=>parseDeskBackup(serializeDeskBackup({items:[],done:{},themeColor:'var(--accent)'},at)));
});
test('backup preserves either interface language and rejects an unknown language',()=>{
 for(const language of ['fa','en']){
  assert.equal(parseDeskBackup(serializeDeskBackup({items:[],done:{},language},at)).data.language,language);
 }
 assert.throws(()=>parseDeskBackup(serializeDeskBackup({items:[],done:{},language:'fr'},at)),{code:'schema'});
});

test('canvas backup validates dimensions and port names without losing blank or old cards',()=>{
 const data={items:[],done:{},board:{nodes:[{id:'one',name:'Old',x:20,y:20},{id:'two',name:'',type:'blank',x:300,y:30,width:320,height:170}],edges:[{id:'edge',from:'one',to:'two',fromSide:'right',toSide:'top'}]}};
 assert.deepEqual(parseDeskBackup(serializeDeskBackup(data,at)).data,data);
 for(const bad of [{width:1},{height:725}]){const next=structuredClone(data);Object.assign(next.board.nodes[1],bad);assert.throws(()=>parseDeskBackup(serializeDeskBackup(next,at)));}
 const next=structuredClone(data);next.board.edges[0].toSide='diagonal';assert.throws(()=>parseDeskBackup(serializeDeskBackup(next,at)));
});

test('backup stores 400 dates in one item and round-trips identity, notes, links and occurrence statuses',()=>{
 const first=Date.UTC(2026,0,1);
 const days=Array.from({length:400},(_,i)=>new Date(first+i*864e5).toISOString().slice(0,10));
 const task={...richBackup.items[0],day:days[0],repeat:'none',scheduledDays:days,skippedDays:[days[1]]};
 const state={...richBackup,items:[task,richBackup.items[1]],done:{['work-1@'+days[2]]:true},passes:{['work-1@'+days[3]]:{reason:'Excused',at}}};
 const restored=parseDeskBackup(serializeDeskBackup(state,at)).data;
 assert.deepEqual(restored,state);
 assert.equal(restored.items.filter(item=>item.id===task.id).length,1);
});
test('backup sorts date lists and preserves a recurring anchor outside supplemental dates',()=>{
 const recurring={...richBackup.items[0],scheduledDays:['2027-01-03','2026-02-02']};
 const note={...richBackup.items[1],scheduledDays:['2026-09-10','2026-03-01']};
 const restored=parseDeskBackup(serializeDeskBackup({...richBackup,items:[recurring,note]},at)).data;
 assert.deepEqual(restored.items[0],{...recurring,scheduledDays:['2026-02-02','2027-01-03']});
 assert.deepEqual(restored.items[1],{...note,scheduledDays:['2026-03-01','2026-09-10']});
 assert.equal(restored.items[0].day,'2026-02-28');
 assert.deepEqual(recurring.scheduledDays,['2027-01-03','2026-02-02']);
});
test('backup rejects unsafe, duplicate, invalid and inconsistent explicit dates',()=>{
 const task={...richBackup.items[0],repeat:'none'};
 for(const scheduledDays of [[],null,{},'2026-02-28',['2026-02-30','2026-02-28'],['2026-02-28','2026-02-28'],['2026-03-01'],['2026-02-01','2026-02-28']]){
  assert.throws(()=>parseDeskBackup(serializeDeskBackup({...richBackup,items:[{...task,scheduledDays}]},at)),{code:'schema'});
 }
});


test('backup preserves only valid header preferences without modifying legacy layouts',()=>{
 const legacy={visible:{calendar:true,focus:true,annual:true},side:'calendar-right',annual:'below'};
 const roundTrip=layout=>parseDeskBackup(serializeDeskBackup({items:[],done:{},layout},at)).data.layout;
 assert.deepEqual(roundTrip(legacy),legacy);
 const header={menuCompact:true,dateVisible:false,searchCompact:true};
 assert.deepEqual(roundTrip({...legacy,header}),{...legacy,header});
 for(const malformed of [null,[],{...header,menuCompact:'true'},{...header,unexpected:true},{dateVisible:false}]){
  assert.throws(()=>roundTrip({...legacy,header:malformed}),{code:'schema'});
 }
});


test('backup preserves each physical header position and accepts previous header schema',()=>{
 const layout={visible:{calendar:true,focus:true,annual:true},side:'calendar-left',annual:'above',header:{menuCompact:true,dateVisible:true,searchCompact:true}};
 const roundTrip=L=>parseDeskBackup(serializeDeskBackup({items:[],done:{},layout:L},at)).data.layout;
 assert.deepEqual(roundTrip(layout),layout);
 for(const position of ['top','bottom','left','right']){
  const next={...layout,header:{...layout.header,position}};
  assert.deepEqual(roundTrip(next),next);
 }
 for(const position of ['',null,false,'vertical','__proto__']){
  assert.throws(()=>roundTrip({...layout,header:{...layout.header,position}}),{code:'schema'});
 }
});


test('backup preserves collapsed header and independent page views safely',()=>{
 const layout={visible:{calendar:true,focus:true,annual:true},side:'calendar-left',annual:'above',header:{menuCompact:true,dateVisible:true,searchCompact:true,position:'left',collapsed:true},views:{bank:'grid',board:'list',archive:'list',canvasTools:'left'}};
 const read=L=>parseDeskBackup(serializeDeskBackup({items:[],done:{},layout:L},at)).data.layout;
 assert.deepEqual(read(layout),layout);
 assert.deepEqual(read({...layout,views:{board:'list'}}).views,{board:'list'});
 for(const views of [null,[],{board:'stack'},{canvasTools:'top'},{archive:false},{unknown:'grid'}]){
  assert.throws(()=>read({...layout,views}),{code:'schema'});
 }
 assert.throws(()=>read({...layout,header:{...layout.header,collapsed:'yes'}}),{code:'schema'});
});


test('backup preserves explorer overlay preference and accepts legacy views',()=>{
 const layout={visible:{calendar:true,focus:true,annual:true},side:'calendar-right',annual:'below'};
 for(const value of ['left','auto','right']){
  const data={items:[],done:{},layout:{...layout,views:{explorerSide:value}}};
  assert.deepEqual(parseDeskBackup(serializeDeskBackup(data,at)).data,data);
 }
 assert.throws(()=>parseDeskBackup(serializeDeskBackup({items:[],done:{},layout:{...layout,views:{explorerSide:'center'}}},at)),{code:'schema'});
});


test('Backup preserves the month rule calendar and rejects unknown calendars',()=>{
 const task={id:'a',kind:'task',day:'2024-02-29',name:'Review',repeat:'yearly',repeatCalendar:'gregory'};
 const data={items:[task],done:{},language:'en'};
 const raw=serializeDeskBackup(data);
 assert.deepEqual(parseDeskBackup(raw).data,data);
 assert.throws(()=>parseDeskBackup(raw.replace('gregory','unknown')));
});
