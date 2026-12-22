'use client';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {add, applies, weekday} from './dates.mjs';
export default function RepeatEditor({item,setItem}){
 const {t,title,weekdays,weekOrder,lang}=useDeskLocale();
 const choices=[['none',t("بدون تکرار","Does not repeat")],['daily',t("روزانه","Daily")],['weekly',t("هفتگی","Weekly")],['monthly',t("ماهانه","Monthly")],['bimonthly',t("دوماهه","Every two months")],['yearly',t("سالانه","Yearly")]];

 const write=value=>setItem({...item,...value});const nowDay=weekday(item.day);
 const week=item.weekdays?.length?item.weekdays:[nowDay];
 const usesMonths=repeat=>['monthly','bimonthly','yearly'].includes(repeat);
 const monthly=usesMonths(item.repeat);
 function changeRepeat(repeat){
  const next={...item,repeat};
  if(!usesMonths(repeat))delete next.repeatCalendar;
  else if(!monthly)next.repeatCalendar=lang==='en'?'gregory':'persian';
  setItem(next);
 }
 const mode=item.monthMode||'date';
 const repeated=item.repeat!=='none';
 const displayed=[];
 if(repeated){for(let i=0;i<800&&displayed.length<3;i++){const k=add(item.day,i);if(item.repeatUntil&&k>item.repeatUntil)break;if(applies(item,k))displayed.push(k)}}
 return <fieldset className="repeatRule"><legend>{t("زمان‌بندی","Schedule")}</legend>
   <div className="fields"><label>{t("تکرار","Repeat")}<DeskSelect aria-label={t("تکرار","Repeat")} value={item.repeat} onChange={e=>changeRepeat(e.target.value)}>{choices.map(([k,label])=><option key={k} value={k}>{label}</option>)}</DeskSelect></label>
   {repeated&&<label>{t("پایان تکرار (اختیاری)","Repeat end date (optional)")}<input type="date" min={item.day} value={item.repeatUntil||''} onChange={e=>write({repeatUntil:e.target.value})}/></label>}</div>
   {monthly&&<label>{t("قاعدهٔ ماه","Monthly rule")}<DeskSelect aria-label={t("الگوی ماه","Monthly pattern")} value={mode} onChange={e=>write({monthMode:e.target.value})}><option value="date">{t("همان شمارهٔ روز در ماه","Same day of the month")}</option><option value="nth">{t("هفتهٔ مشخص از ماه","Specific week of the month")}</option><option value="all">{t("همهٔ روزهای منتخب در ماه","All selected weekdays in the month")}</option></DeskSelect></label>}
   {monthly&&(item.repeatCalendar==='gregory')!==(lang==='en')&&<small>{t('این برنامه با تقویم میلادی تکرار می‌شود.','This schedule follows the Persian calendar.')}</small>}
   {monthly&&mode==='nth'&&<label>{t("نوبت در ماه","Week of the month")}<DeskSelect aria-label={t("چندم در ماه","Which week of the month")} value={item.monthOrdinal??1} onChange={e=>write({monthOrdinal:+e.target.value})}><option value={1}>{t("اولین","First")}</option><option value={2}>{t("دومین","Second")}</option><option value={3}>{t("سومین","Third")}</option><option value={4}>{t("چهارمین","Fourth")}</option><option value={-1}>{t("آخرین","Last")}</option></DeskSelect></label>}
   {(item.repeat==='weekly'||(monthly&&mode!=='date'))&&<div className="repeatDays" role="group" aria-label={t("روزهای تکرار","Repeat weekdays")}>{weekOrder.map(i=><label key={i}><input type="checkbox" checked={week.includes(i)} onChange={()=>{const next=week.includes(i)?week.filter(x=>x!==i):[...week,i]; if(next.length)write({weekdays:next})}}/>{weekdays[i]}</label>)}</div>}
   {monthly&&mode==='date'&&<small>{t("اگر آن شماره در ماه نباشد، آخرین روز ماه حساب می‌شود.","If that day does not exist in a month, the last day is used.")}</small>}
   {repeated&&<p className="occurrences">{displayed.length?t("نوبت‌های بعد از تاریخ شروع: ","Upcoming occurrences: ")+displayed.map(title).join(' · '):t("تا تاریخ پایان هیچ نوبتی ندارد.","No occurrences before the end date.")}</p>}
 </fieldset>
}