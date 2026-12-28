import {add,applies,gregorianTitle,first,title,weekIndex} from './dates.mjs';
import {projectCarryItems} from './carry-forward.mjs';

export const REPORT_TYPES={all:'همه',pass:'رد موجه',unfinished:'انجام‌نشده'};

export function buildAnnualReport({dates,now,items,done={},passes={}}) {
  const valid=new Set(dates.filter(d=>typeof d==='string'&&d<=now));
  const taskMap=new Map(projectCarryItems(items,done,now).filter(i=>i.kind==='task').map(i=>[i.id,i]));
  const raw={};
  function add(day,entry){(raw[day]??=[]).push(entry);}
  for(const [key,pass] of Object.entries(passes)) {
    const cut=key.lastIndexOf('@');
    if(cut===-1)continue;
    const id=key.slice(0,cut),day=key.slice(cut+1),task=taskMap.get(id);
    if(!task||!valid.has(day)||done[key]||!pass?.reason?.trim())continue;
    add(day,{id,name:task.name,status:'pass',reason:pass.reason.trim()});
  }
  const active=Array.from(taskMap.values()).filter(i=>!i.archived);
  for(const day of valid) {
    if(day===now)continue;
    for(const i of active) {
      const key=i.id+'@'+day;
      if(done[key]||passes[key]?.reason?.trim()||!applies(i,day))continue;
      add(day,{id:i.id,name:i.name,status:'unfinished',reason:''});
    }
  }
  return Object.keys(raw).sort().reverse().map(day=>{
    const entries=raw[day].sort((a,b)=>a.status.localeCompare(b.status)||a.name.localeCompare(b.name,'fa'));
    const pass=entries.filter(i=>i.status==='pass').length;
    return {day,entries,pass,unfinished:entries.length-pass};
  });
}

export function filterAnnualReport(days,filter='all') {
  if(!(filter==='pass'||filter==='unfinished'))return days;
  return days.filter(day=>day[filter]>0).map(day=>({...day,entries:day.entries.filter(i=>i.status===filter)}));
}

function quoted(value){
  const text=String(value??'');
  const safe=/^[\s\u200B-\u200F\u202A-\u202E\u2060-\u206F]*[=+@\-\uFF1D\uFF0B\uFF20\uFF0D]/u.test(text)||/^[\t\r\n]/.test(text)?"'"+text:text;
  return '"'+safe.replaceAll('"','""')+'"';
}

export function annualReportCsv(days,locale) {
  const english=locale==='en'||locale?.lang==='en';
  const formatTitle=locale?.title||(english?gregorianTitle:title);
  const rows=[english?['Date','ISO date','Task','Status','Reason']:['تاریخ شمسی','تاریخ میلادی','کار','وضعیت','دلیل']];
  for(const day of days)for(const e of day.entries) rows.push([formatTitle(day.day),day.day,e.name,english?({pass:"Excused",unfinished:"Unfinished"})[e.status]:REPORT_TYPES[e.status],e.reason]);
  return '\uFEFF'+rows.map(c=>c.map(quoted).join(',')).join('\r\n')+'\r\n';
}

const emptyStats=()=>({done:0,missed:0,excused:0,total:0});
function addStatus(stats,status){stats[status]++;stats.total++;}

// Compare a full year independently of the visible calendar width. Weeks
// and months follow the displayed calendar.
export function buildPerformanceReport({now,items=[],done={},passes={},days=365,lang}) {
  if(!now||days<1)return {week:[],month:[]};
  const periods={week:new Map(),month:new Map()};
  const tasks=projectCarryItems(items,done,now).filter(item=>item.kind==='task');
  for(let offset=days-1;offset>=0;offset--){
    const day=add(now,-offset);
    const starts={week:add(day,-weekIndex(day,lang)),month:first(day,lang)};
    const buckets=Object.entries(starts).map(([period,key])=>{
      const map=periods[period];
      if(!map.has(key))map.set(key,{key,start:day,end:day,...emptyStats(),categories:new Map()});
      const bucket=map.get(key);bucket.end=day;
      return bucket;
    });
    for(const task of tasks){
      const key=task.id+'@'+day;
      const status=done[key]?'done':passes[key]?.reason?.trim()?'excused':day<now&&!task.archived&&applies(task,day)?'missed':null;
      if(!status)continue;
      for(const bucket of buckets){
        addStatus(bucket,status);
        const id=task.cat||'';
        if(!bucket.categories.has(id))bucket.categories.set(id,{id,...emptyStats()});
        addStatus(bucket.categories.get(id),status);
      }
    }
  }
  const finalize=map=>Array.from(map.values(),bucket=>({...bucket,categories:Array.from(bucket.categories.values()).sort((a,b)=>b.total-a.total)})).reverse();
  return {week:finalize(periods.week),month:finalize(periods.month)};
}
