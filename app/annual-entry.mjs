import {addOrScheduleEntry} from './desk-shared-entry.mjs';
import {weekday,isDateKey} from './dates.mjs';
import {dayColors,normalizeSwatch} from './day-look.mjs';
import {validDayIcon} from './day-icons.mjs';

export function validQuickEnd(day,until){return isDateKey(day)&&isDateKey(until)&&until>=day;}
export function addAnnualEntry(data,draft,{newId,categories}){
 const {day,until}=draft,name=draft.name?.trim().slice(0,120),kind=draft.kind==='note'?'note':'task';
 const recurring=kind==='task'&&draft.repeat;
 if(!isDateKey(day)||!name||(recurring&&!validQuickEnd(day,until)))return data;
 const cat=categories.some(c=>c[0]===draft.cat)?draft.cat:'';
 const item={id:newId(),day,name,kind,cat,body:'',time:'',repeat:recurring?'weekly':'none',...(recurring?{weekdays:[weekday(day)],repeatUntil:until}:{})};
 const next={...data,items:addOrScheduleEntry(data.items,item).items};
 const color=draft.color,custom=Object.hasOwn(data.dayPalette||{},color)?normalizeSwatch(data.dayPalette[color]):null;
 const prev=data.dayLooks?.[day];
 const validColor=color&&(Object.hasOwn(dayColors,color)||custom);
 const iconChange=draft.icon!==undefined&&draft.icon!=='keep';
 if(validColor||(prev&&iconChange)){
  const look=validColor?{color,mode:prev?.mode==='fill'?'fill':'border',label:prev?.label||'',...(custom?{swatch:custom}:{})}:{...prev};
  const icon=validDayIcon(iconChange?draft.icon:prev?.icon,data.customDayIcons??{});
  if(icon)look.icon=icon;else delete look.icon;
  next.dayLooks={...data.dayLooks,[day]:look};
 }
 return next;
}