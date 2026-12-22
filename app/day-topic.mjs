import {dayColors,dayStyle,dayCaption,normalizeSwatch} from './day-look.mjs';
import {validDayIcon} from './day-icons.mjs';

export function dayTopicDates(data,day){
 const looks=data.dayLooks||{},current=looks[day];
 const tone=dayStyle(current)?.['--day-mark'];
 if(!tone)return [];
 const icon=validDayIcon(current.icon),label=typeof current.label==='string'?current.label.trim():'';
 if(!current.topicId&&!label)return [day];
 return Object.entries(looks).filter(([date,look])=>{
  if(!dayStyle(look))return false;
  if(current.topicId)return look.topicId===current.topicId;
  return !look.topicId&&dayCaption(look)===label&&look.label?.trim()===label&&dayStyle(look)['--day-mark']===tone&&validDayIcon(look.icon)===icon;
 }).map(([date])=>date).sort();
}

export function editDayTopic(data,day,patch,{scope='topic',newId}={}){
 const current=data.dayLooks?.[day],dates=dayTopicDates(data,day);
 if(!dates.length)return data;
 const color=patch.color,swatch=Object.hasOwn(data.dayPalette||{},color)?normalizeSwatch(data.dayPalette[color]):color===current.color?normalizeSwatch(current.swatch):null;
 if(!Object.hasOwn(dayColors,color)&&!swatch)return data;
 const mode=['border','fill'].includes(patch.mode)?patch.mode:current.mode;
 const label=typeof patch.label==='string'?patch.label.trim().slice(0,40):'';
 const icon=validDayIcon(patch.icon==='keep'?current.icon:patch.icon,data.customDayIcons??{});
 const topicId=scope==='day'?(dates.length>1?(newId?.()||'day:'+day):current.topicId):(current.topicId||(dates.length>1?newId?.():null));
 const looks={...data.dayLooks};
 for(const date of scope==='day'?[day]:dates){
  looks[date]={color,mode,label,...(icon?{icon}:{}),...(swatch?{swatch}:{}),...(topicId?{topicId}:{})};
 }
 return {...data,dayLooks:looks};
}