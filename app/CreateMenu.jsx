'use client';
import {useDeskLocale} from './locale';
import {useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {SectionIcon} from './DayIcon';

export default function CreateMenu({mode='desk',label:providedLabel,primary=false,disabled=false,onChoose}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
 const choices={
 task:{label:t("کارهایی برای انجام","Tasks"),desc:t("کار، زمان‌بندی و تکرار","Tasks, schedules and recurrences"),icon:'catalog'},
 note:{label:t("یادداشت","Note"),desc:t("متن کوتاه یا چیزی که یاد گرفتی","A quick note or something you learned"),icon:'bank'},
 document:{label:t("برنامه و سند جامع","Plan and document"),desc:t("متن بلند، برنامه و پیوند به موارد دیگر","Long-form writing, plans and linked items"),icon:'archive'},
 board:{label:t("بوم","Canvas"),desc:t("فضای تصویری برای کارت‌ها و ارتباط‌ها","A visual space for cards and links"),icon:'board'}
};
 const label=providedLabel??t("ثبت جدید","New entry");
 const trigger=useRef(null),panel=useRef(null),[position,setPosition]=useState(null);
 const types=mode==='board'?['board']:mode==='bank'?['note','document']:['task','note','document'];
 function close(restore=false){setPosition(null);if(restore)trigger.current?.focus()}
 function toggle(){
  if(mode==="bank"){onChoose("note");return;}
  if(position){close();return}
  const a=trigger.current.getBoundingClientRect(),width=Math.min(286,innerWidth-24),height=types.length*61+14;
  const above=innerHeight-a.bottom<height+10&&a.top>height+10;
  const x=Math.max(12,Math.min(a.right-width,innerWidth-width-12));
  const y=above?a.top-7:a.bottom+7;
  setPosition({x,y,above,origin:Math.max(14,Math.min(width-14,a.left+a.width/2-x))});
 }
 useEffect(()=>{
  if(!position)return;
  const outside=e=>{if(!trigger.current?.contains(e.target)&&!panel.current?.contains(e.target))close()};
  const key=e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close(true)}};
  const resize=()=>close();
  document.addEventListener('pointerdown',outside,true);document.addEventListener('keydown',key,true);window.addEventListener('resize',resize);
  return()=>{document.removeEventListener('pointerdown',outside,true);document.removeEventListener('keydown',key,true);window.removeEventListener('resize',resize)};
 },[position]);
 return <div className={'createMenu '+(primary?'createMenuPrimary':'')}>
  <button type="button" className={primary?'primary create':'createMenuTrigger'} aria-label={label} title={label} aria-expanded={!!position} ref={trigger} disabled={disabled} onClick={toggle} onKeyDown={e=>{if(e.key==='ArrowDown'){e.preventDefault();if(!position)toggle();requestAnimationFrame(()=>panel.current?.querySelector('button')?.focus());}}}><svg className="createPlus" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg><span>{label}</span></button>
  {position&&createPortal(<div role="group" aria-label={t("نوع ثبت جدید","New entry type")} className="createChoices panel" data-above={position.above||undefined} style={{left:position.x,top:position.y,'--choice-origin':position.origin+'px'}} ref={panel} onKeyDown={e=>{
   if(!['ArrowDown','ArrowUp','Home','End'].includes(e.key))return;e.preventDefault();
   const buttons=[...panel.current.querySelectorAll('button')],at=buttons.indexOf(document.activeElement);
   buttons[e.key==='Home'?0:e.key==='End'?buttons.length-1:e.key==='ArrowDown'?(at+1)%buttons.length:(at+buttons.length-1)%buttons.length]?.focus()
  }}>
   {types.map(kind=>{const c=choices[kind];return <button key={kind} type="button" onClick={e=>{const r=e.currentTarget.getBoundingClientRect();const origin={x:Math.max(-46,Math.min(46,(r.left+r.width/2-innerWidth/2)*.11)),y:Math.max(-36,Math.min(36,(r.top+r.height/2-innerHeight/2)*.10))};close();onChoose(kind,origin)}}>
    <span className="createChoiceIcon"><SectionIcon id={c.icon}/></span><span className="createChoiceText"><strong>{c.label}</strong><small>{c.desc}</small></span><svg className="createChoiceArrow" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={lang==="en"?"M6 4l4 4-4 4":"M10 4 6 8l4 4"}/></svg>
   </button>})}
  </div>,document.body)}
 </div>;
}
