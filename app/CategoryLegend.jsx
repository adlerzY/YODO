'use client';
import {useDeskLocale} from './locale';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {normalize} from './search-groups.mjs';
function GuideList({heading,items}){
 return <section className="guideGroup"><strong>{heading}</strong><dl>{items.map(([key,desc])=><div key={key}><dt><kbd>{key}</kbd></dt><dd>{desc}</dd></div>)}</dl></section>;
}
export default function CategoryLegend({categories}){
 const {t,lang}=useDeskLocale();
const keyboard=[
 ['Ctrl',t("نگه‌دار: حالت انتخاب","Hold to select")],[t("Ctrl تنها","Ctrl alone"),t("پاک کردن همهٔ انتخاب‌ها","Clear all selections")],
 ['Ctrl + S',t("باز کردن انتخاب یا ثبت","Open selection or save")],['Alt + Enter',t("ثابت کردن جزئیات روز","Pin day details")],['Esc',t("لغو و بستن پنجره‌ها","Cancel and close panels")]
];
const mouse=[
 [t("کلیک","Click"),t("انتخاب روز","Select a day")],[t("هاور","Hover"),t("پیش‌نمایش جزئیات روز","Preview day details")],[t("دوبار کلیک","Double-click"),t("ثابت کردن جزئیات روز","Pin day details")],
 [t("Ctrl + کلیک","Ctrl + click"),t("انتخاب یا حذف یک مورد","Select or deselect an item")],[t("Ctrl + کشیدن","Ctrl + drag"),t("انتخاب گروهی","Select multiple items")],[t("Shift + کلیک","Shift + click"),t("انتخاب بازه","Select a range")],
 [t("Ctrl + هاور","Ctrl + hover"),t("فعال کردن حالت انتخاب","Enter selection mode")],['⚙',t("تنظیمات و ویرایش مورد","Settings and item editing")]
];

 const ref=useRef(null),panel=useRef(null),drag=useRef(null);
 const [pos,setPos]=useState(null),[query,setQuery]=useState(''),[limit,setLimit]=useState(40);
 const matches=categories.filter(c=>normalize(c[1]).includes(normalize(query)));
 function place(x,y){
  const r=panel.current?.getBoundingClientRect(),width=r?.width||Math.min(610,innerWidth-24),height=r?.height||Math.min(400,innerHeight-24);
  setPos(p=>({...p,x:Math.max(12,Math.min(x,innerWidth-width-12)),y:Math.max(12,Math.min(y,innerHeight-height-12))}));
 }
 function toggle(){
  if(pos){setPos(null);return;}
  const r=ref.current.getBoundingClientRect(),w=Math.min(610,innerWidth-24),h=Math.min(400,innerHeight-24);
  const x=Math.max(12,Math.min(r.left+r.width/2-w*.12,innerWidth-w-12)),y=Math.max(12,Math.min(r.top-h-8,innerHeight-h-12));
  setQuery('');setLimit(40);setPos({x,y,ox:r.left+r.width/2-x,oy:r.top-y});
 }
 useEffect(()=>{
  if(!pos)return;
  const outside=e=>{if(!panel.current?.contains(e.target)&&!ref.current?.contains(e.target))setPos(null)};
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();setPos(null);ref.current?.focus()}};
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key,true);
  return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key,true)};
 },[!!pos]);
 return <>
  <button type="button" ref={ref} className="legendTrigger" aria-label={t("راهنمای میان‌برها و رنگ‌ها","Shortcut and color guide")} aria-expanded={!!pos} onClick={toggle}>{t('؟','?')}</button>
  {pos&&createPortal(<section ref={panel} className="deskHelpPanel panel" role="dialog" aria-label={t("راهنمای میان‌برها و رنگ‌ها","Shortcut and color guide")} style={{left:pos.x,top:pos.y,'--help-x':pos.ox+'px','--help-y':pos.oy+'px'}} dir={lang==='en'?'ltr':'rtl'}>
   <header><button type="button" className="guideGrip" aria-label={t("جابه‌جایی راهنما","Move the guide")} onPointerDown={e=>{if(e.button!==0)return;drag.current={id:e.pointerId,x:e.clientX-pos.x,y:e.clientY-pos.y};e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(drag.current?.id===e.pointerId)place(e.clientX-drag.current.x,e.clientY-drag.current.y)}} onLostPointerCapture={()=>{drag.current=null}} onKeyDown={e=>{const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(d){e.preventDefault();place(pos.x+12*d[0],pos.y+12*d[1])}}}><span className="guideMoveIcon" aria-hidden="true"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d="M12 3v18M3 12h18M9 6l3-3 3 3M9 18l3 3 3-3M6 9l-3 3 3 3M18 9l3 3-3 3"/></svg></span><span className="guideGripText">{t("راهنما","Guide")}<small>{t("برای جابه‌جایی بکشید","Drag to move")}</small></span></button><button type="button" aria-label={t("بستن راهنما","Close guide")} onClick={()=>{setPos(null);ref.current?.focus()}}>×</button></header>
   <div className="deskHelpColumns"><section className="deskHelpKeys"><GuideList heading={t("موس","Mouse")} items={mouse}/><GuideList heading={t("کیبورد","Keyboard")} items={keyboard}/></section>
   <section className="deskHelpColors"><strong>{t("راهنمای رنگ‌ها","Color guide")}</strong><input type="search" aria-label={t("جست‌وجوی دسته‌بندی","Search categories")} placeholder={t("جستجو","Search")} value={query} onChange={e=>{setQuery(e.target.value);setLimit(40)}}/><ul aria-label={t("دسته‌بندی‌ها","Categories")} onScroll={e=>{const t=e.currentTarget;if(t.scrollHeight-t.scrollTop-t.clientHeight<70)setLimit(n=>Math.min(matches.length,n+40))}}>{matches.slice(0,limit).map(([id,name,color])=><li key={id}><i style={{background:color}} aria-hidden="true"/><span>{name}</span></li>)}{!matches.length&&<li>{t("موردی پیدا نشد","No results")}</li>}</ul></section></div>
  </section>,document.body)}
 </>;
}
