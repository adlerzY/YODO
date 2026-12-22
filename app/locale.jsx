'use client';
import {createContext,useContext} from 'react';
import {fa as persianNumber,title as persianDate,months as persianMonths,gregorianTitle} from './dates.mjs';
import {dayCaption as persianCaption,dayColors} from './day-look.mjs';
const enMonths='January February March April May June July August September October November December'.split(' ');
const faWeekdays=['شنبه','یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه'];
const enWeekdays=['Saturday','Sunday','Monday','Tuesday','Wednesday','Thursday','Friday'];
const colorNames={gold:'Gold',green:'Green',blue:'Blue',purple:'Purple',pink:'Pink',orange:'Orange'};
export function createDeskLocale(value='fa'){
 const lang=value==='en'?'en':'fa',en=lang==='en';
 const t=(fa,eng)=>en?(eng??fa):fa;
 const fa=en?n=>Number(n).toLocaleString('en-US'):persianNumber;
 const title=en?gregorianTitle:persianDate;
 const colorName=(id,original)=>en?(colorNames[id]??original??id):(original??dayColors[id]?.[0]??id);
 const dayCaption=look=>{const base=persianCaption(look);if(!en||!base||look?.label?.trim())return base;return colorName(look.color,look.swatch?.name)+' day';};
 return {lang,dir:en?'ltr':'rtl',t,fa,title,months:en?enMonths:persianMonths,weekOrder:en?[1,2,3,4,5,6,0]:[0,1,2,3,4,5,6],weekdays:en?enWeekdays:faWeekdays,colorName,dayCaption};
}
const LocaleContext=createContext(createDeskLocale('fa'));
export function DeskLocaleProvider({value,children}){return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>}
export function useDeskLocale(){return useContext(LocaleContext)}
