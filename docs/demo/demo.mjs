import {iso,add,parts,startMonth,moveMonth,startYear,moveYear,weekOffset} from './dates.mjs';
import {anchor,categories,entries,boards} from './fixture.mjs';
const $=id=>document.getElementById(id);
const fa=new URLSearchParams(location.search).get('lang')==='fa',lang=fa?'fa':'en',locale=fa?'fa-IR-u-ca-persian':'en-GB';
const t=(en,ir)=>fa?ir:en,text=obj=>obj?.[lang]??'';
document.documentElement.lang=lang;document.documentElement.dir=fa?'rtl':'ltr';
$('home').href=fa?'../fa/':'../';
$(lang).setAttribute('aria-current','page');
$('badge').textContent=t('READ-ONLY DEMO','دموی فقط خواندنی');
$('title').textContent=t('Sample workspace','میز کار نمونه');
$('privacy').textContent=t('Fictional sample data. No private workspace is connected.','همهٔ داده‌ها نمونه و ساختگی هستند. هیچ میز کار خصوصی متصل نیست.');
$('search').placeholder=t('Search sample data…','جستجو در داده‌های نمونه…');
$('search').setAttribute('aria-label',$('search').placeholder);
$('close').setAttribute('aria-label',t('Close','بستن'));
const names={desk:t('Calendar','تقویم'),bank:t('Knowledge bank','بانک دانش'),canvas:t('Canvas','بوم'),archive:t('Archive','آرشیو')};
const num=new Intl.NumberFormat(locale,{useGrouping:false});
const date=(key,opts)=>new Intl.DateTimeFormat(locale,{timeZone:'UTC',...opts}).format(new Date(key+'T12:00:00Z'));
const part=key=>parts(key,fa);
const active=entries.filter(e=>!e.archive);
const byId=new Map(entries.map(e=>[e.id,e]));
const days=new Map();
for(const e of active){if(!days.has(e.day))days.set(e.day,[]);days.get(e.day).push(e);}
let section='desk',selected=new URLSearchParams(location.search).get('day')||anchor,month=selected;
if(!/^\d{4}-\d{2}-\d{2}$/.test(selected)||!Number.isFinite(Date.parse(selected))||new Date(selected).toISOString().slice(0,10)!==selected||selected<'1900-01-01'||selected>'2200-01-01')selected=month=anchor;
function localeLinks(){
 for(const id of ['fa','en']){
  const q=new URLSearchParams({lang:id,day:selected});
  $(id).href='?'+q+'#'+section;
 }
}
function el(tag,cls='',content=''){
 const e=document.createElement(tag);if(cls)e.className=cls;if(content)e.textContent=content;return e;
}
function btn(label,fn,cls=''){
 const e=el('button',cls,label);e.type='button';e.addEventListener('click',fn);return e;
}
function show(entry){
 const panel=$('article');panel.replaceChildren(el('h2','',text(entry.title)),el('p','muted',date(entry.day,{dateStyle:'long'})));
 if(categories[entry.cat])panel.append(el('small','',text(categories[entry.cat])));
 let list;
 for(const line of text(entry.body).split('\n')){
  if(line.startsWith('## ')){list=null;panel.append(el('h3','',line.slice(3)));continue;}
  if(line.startsWith('- ')){
   if(!list){list=el('ul');panel.append(list);}
   list.append(el('li','',line.slice(2)));continue;
  }
  list=null;if(line.trim())panel.append(el('p','',line));
 }
 if(!$('detail').open)$('detail').showModal();
}
$('close').addEventListener('click',()=>$('detail').close());
const dot=cat=>{const e=el('span','dot');if(categories[cat])e.style.setProperty('--color',categories[cat].color);return e;};
function row(entry){
 const e=btn('',()=>show(entry),'row'),label=el('span','',text(entry.title));
 const category=text(categories[entry.cat]),status=entry.status==='done'?t('Completed','انجام‌شده'):entry.status==='pending'?t('Planned','برنامه‌ریزی‌شده'):'';
 label.append(el('small','',[category,date(entry.day,{month:'short',day:'numeric'}),status].filter(Boolean).join(' · ')));
 e.append(dot(entry.cat),label);return e;
}
function listing(items,empty){
 const box=el('div','rows');
 if(items.length)box.append(...items.map(row));else box.append(el('p','muted',empty));
 return box;
}
function jumpDate(key,source){
 selected=key;if(source==='year')month=key;
 draw();const b=[...$('view').querySelectorAll('[data-date]')].find(x=>x.dataset.date===key&&x.dataset.source===source);
 if(b)b.focus({preventScroll:true});
}
function dayButton(key,source,nonmonth=false){
 const seen=days.get(key),full=date(key,{dateStyle:'full'});
 const button=btn(source==='month'?num.format(part(key)[2]):'',()=>jumpDate(key,source),source==='month'?'date'+(nonmonth?' empty':''):seen?'filled':'');
 button.dataset.date=key;button.dataset.source=source;
 button.setAttribute('aria-pressed',String(selected===key));
 button.title=full+(seen?.length?' · '+num.format(seen.length):'');
 button.setAttribute('aria-label',button.title);
 if(seen){
  if(source==='month')button.append(dot(seen[0].cat));
  else button.style.setProperty('--color',categories[seen[0].cat]?.color||'#00dc64');
 }
 return button;
}
function calendar(){
 const first=startMonth(month,fa),m=part(month)[1],shift=fa?6:0,offset=weekOffset(first,fa);
 const outer=el('div','desk'),panel=el('section','panel'),side=el('section','panel');
 const bar=el('div','bar'),arrows=el('div','switch');
 function move(n){month=moveMonth(month,fa,n);draw();$('view').querySelector('[data-month="'+n+'"]')?.focus();}
 const previous=btn(t('‹ Previous','ماه قبل'),()=>move(-1)),next=btn(t('Next ›','ماه بعد'),()=>move(1));
 previous.dataset.month='-1';next.dataset.month='1';
 arrows.append(previous,btn(t('Sample date','روز نمونه'),()=>{month=selected=anchor;draw();}),next);
 bar.append(el('h2','',date(month,{month:'long',year:'numeric'})),arrows);panel.append(bar);
 const grid=el('div','calendar');
 for(let i=0;i<7;i++)grid.append(el('b','',date(iso(2026,0,4+(shift+i)%7),{weekday:'short'})));
 for(let i=0;i<42;i++){const key=add(first,i-offset);grid.append(dayButton(key,'month',part(key)[1]!==m));}
 panel.append(grid);side.append(el('h2','',t('Selected day','روز انتخاب‌شده')),el('p','muted',date(selected,{dateStyle:'full'})),listing(days.get(selected)||[],t('No sample entries on this date.','در این تاریخ مورد نمونه‌ای وجود ندارد.')));
 outer.append(panel,side);
 const year=el('section','panel'),yearGrid=el('div','year');
 const yr=part(selected)[0],yearBars=el('div','bar');
 function yearMove(n){selected=month=moveYear(selected,fa,n);draw();}
 yearBars.append(el('h2','',t('Annual activity','فعالیت سالانه')+' · '+num.format(yr)),btn(t('Previous year','سال قبل'),()=>yearMove(-1)),btn(t('Next year','سال بعد'),()=>yearMove(1)));year.append(yearBars);
 const start=startYear(selected,fa),yearOffset=weekOffset(start,fa), labels=el('div','year-labels');
 for(let i=0;i<yearOffset;i++)yearGrid.append(el('span'));
 for(let i=0;part(add(start,i))[0]===yr;i++){const key=add(start,i);yearGrid.append(dayButton(key,'year'));if(part(key)[2]===1)labels.append(el('small','',date(key,{month:'short'})));}
 year.append(labels,yearGrid);return [outer,year];
}
function canvas(){
 return boards.map(board=>{
  const panel=el('section','panel board'),surface=el('div','canvas'), layer=el('div','canvas-world'), tools=el('div','switch canvas-tools');
  panel.append(el('h2','',text(board.title)),el('p','muted',text(board.description)));
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 100 100');svg.setAttribute('preserveAspectRatio','none');svg.setAttribute('aria-hidden','true');
  const index=new Map(board.nodes.map(n=>[n.id,n]));
  for(const [a,b] of board.edges){
   const f=index.get(a),g=index.get(b);if(!f||!g)continue;
   const line=document.createElementNS(svg.namespaceURI,'line');
   for(const [k,v] of Object.entries({x1:f.x+5,y1:f.y+4,x2:g.x+5,y2:g.y+4,stroke:'#008f45','stroke-width':'.4'}))line.setAttribute(k,v);
   svg.append(line);
  }
  layer.append(svg);
  for(const n of board.nodes){
   const item=byId.get(n.id);if(!item)continue;
   const b=btn(text(item.title),()=>show(item),'node');
   b.style.left=Math.max(0,Math.min(65,n.x))+'%';b.style.top=Math.max(0,Math.min(85,n.y))+'%';layer.append(b);
  }
  let zoom=1,x=0,y=0;
  const render=()=>{layer.style.transform='translate('+x+'%, '+y+'%) scale('+zoom+')';};
  const move=(dx,dy)=>{x=Math.max(-65,Math.min(65,x+dx));y=Math.max(-65,Math.min(65,y+dy));render();};
  for(const [label,action] of [[t('Zoom in','بزرگ‌نمایی'),()=>{zoom=Math.min(2,zoom+.2);render();}],[t('Zoom out','کوچک‌نمایی'),()=>{zoom=Math.max(.6,zoom-.2);render();}],[t('Pan left','حرکت چپ'),()=>move(-12,0)],[t('Pan right','حرکت راست'),()=>move(12,0)],[t('Pan up','حرکت بالا'),()=>move(0,-12)],[t('Pan down','حرکت پایین'),()=>move(0,12)],[t('Reset view','بازنشانی نما'),()=>{zoom=1;x=y=0;render();}]]){
   tools.append(btn(label,action));
  }
  surface.append(layer);panel.append(tools,surface);return panel;
 });
}
function readHash(){const key=location.hash.slice(1);return Object.hasOwn(names,key)?key:'desk';}
function draw(){
 const view=$('view'),q=$('search').value.trim().toLocaleLowerCase(lang);
 view.replaceChildren();localeLinks();
 for(const button of $('nav').children)button.setAttribute('aria-pressed',String(button.dataset.section===section&&!q));
 if(q){
  const found=entries.filter(entry=>[text(entry.title),text(entry.body),text(categories[entry.cat])].some(x=>x.toLocaleLowerCase(lang).includes(q)));
  const panel=el('section','panel');panel.append(el('h2','',t('Search results','نتایج جستجو')),listing(found,t('No matching entries.','موردی پیدا نشد.')));view.append(panel);return;
 }
 if(section==='desk')view.append(...calendar());
 else if(section==='canvas')view.append(...canvas());
 else{
  const panel=el('section','panel');
  const rows=section==='archive'?entries.filter(e=>e.archive):active.filter(e=>e.kind==='note');
  panel.append(el('h2','',names[section]),listing(rows,t('No sample documents here.','سند نمونه‌ای وجود ندارد.')));view.append(panel);
 }
}
for(const [key,name] of Object.entries(names)){
 const button=btn(name,()=>{$('search').value='';section=key;if(location.hash!=='#'+key)location.hash=key;draw();});
 button.dataset.section=key;$('nav').append(button);
}
$('search').addEventListener('input',draw);
window.addEventListener('hashchange',()=>{section=readHash();draw();});
section=readHash();draw();