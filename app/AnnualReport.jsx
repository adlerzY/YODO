'use client';
import TabFrame from './TabFrame';
import {useDeskLocale} from './locale';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {annualReportCsv,buildAnnualReport,buildPerformanceReport,filterAnnualReport,REPORT_TYPES} from './annual-report.mjs';
import './annual-report.css';

const EMPTY={};
const NO_CATEGORIES=[];

const STATUS=['done','missed','excused'];
function PerformanceCounts({stats,locale,compact=false}){
  const {t,fa}=locale;
  const labels={done:t('انجام‌شده','Done'),missed:t('انجام‌نشده','Missed'),excused:t('رد موجه','Excused')};
  return <span className={'reportCounts'+(compact?' compact':'')}>{STATUS.map(status=>
    <span key={status} className={'reportCount '+status} title={labels[status]}>
      <span className="reportCountDot" aria-hidden="true"/><strong>{fa(stats[status])}</strong> <span>{labels[status]}</span>
    </span>
  )}</span>;
}
function PerformancePeriods({periods,categories,locale}){
  const {t,title}=locale;
  const categoryNames=new Map(categories.map(([id,name])=>[id,name]));
  const recent=periods.filter(period=>period.total>0);
  return <div className="reportPerformance">
    <p>{t('عملکرد یک سال اخیر؛ کارهای باز امروز هنوز انجام‌نشده حساب نمی‌شوند.','Past year. Open tasks today aren’t counted as missed.')}</p>
    {!recent.length?<p className="placeholder">{t('هنوز کاری برای این گزارش ثبت نشده.','No task outcomes to report yet.')}</p>:recent.map(period=>
      <details className="reportPeriod" key={period.key}>
        <summary>
          <strong>{period.start===period.end?title(period.start):title(period.start)+' '+t('تا','to')+' '+title(period.end)}</strong>
          <PerformanceCounts stats={period} locale={locale}/>
        </summary>
        <div className="reportPeriodBar" aria-hidden="true">{STATUS.filter(status=>period[status]).map(status=><i key={status} className={status} style={{flex:period[status]}}/>)}</div>
        <ul className="reportCategories">{period.categories.map(group=><li key={group.id}>
          <span>{categoryNames.get(group.id)||t('بدون دسته‌بندی','Uncategorized')}</span><PerformanceCounts stats={group} locale={locale} compact/>
        </li>)}</ul>
      </details>
    )}
  </div>;
}


export default function AnnualReport({dates=[],now,items=[],done=EMPTY,passes=EMPTY,categories=NO_CATEGORIES,onJump,onClose,manageEscape=true}){
 const locale=useDeskLocale(),{lang,t,fa,title}=locale;
  const panel=useRef(null),grip=useRef(null),drag=useRef(null);
  const [position,setPosition]=useState(null);
  function place(left,top){
    const r=panel.current?.getBoundingClientRect();
    if(r)setPosition({left:Math.max(8,Math.min(left,innerWidth-r.width-8)),top:Math.max(8,Math.min(top,innerHeight-r.height-8))});
  }
  useEffect(()=>{
    const previous=document.activeElement;
    grip.current?.focus({preventScroll:true});
    function resized(){const r=panel.current?.getBoundingClientRect();if(r)place(r.left,r.top);}
    window.addEventListener('resize',resized);
    return()=>{window.removeEventListener('resize',resized);if(document.activeElement===document.body&&previous?.isConnected)previous.focus({preventScroll:true});};
  },[]);
  useEffect(()=>{
    if(!manageEscape)return;
    const escape=e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open],.deskSearchResults,.annualManager:not(.annualManagerEmbedded),.popFrame[data-pinned],.displaySettingsPanel,.deskHelpPanel')){e.preventDefault();e.stopPropagation();onClose?.();}};
    document.addEventListener('keydown',escape,true);
    return()=>document.removeEventListener('keydown',escape,true);
  },[manageEscape,onClose]);
  function startMove(e){
    if(e.button!==0)return;
    const r=panel.current.getBoundingClientRect();
    drag.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function move(e){const a=drag.current;if(a?.id===e.pointerId)place(e.clientX-a.x,e.clientY-a.y);}
  function moveByKey(e){
    const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!d)return;
    e.preventDefault();const r=panel.current.getBoundingClientRect();place(r.left+d[0]*16,r.top+d[1]*16);
  }
  const [filter,setFilter]=useState('all');
  const [mode,setMode]=useState('week');
  const performance=useMemo(()=>mode==='details'?null:buildPerformanceReport({now,items,done,passes,lang}),[mode==='details',now,items,done,passes,lang]);
  const days=useMemo(()=>buildAnnualReport({dates,now,items,done,passes}),[dates,now,items,done,passes]);
  const shown=useMemo(()=>filterAnnualReport(days,filter),[days,filter]);
  let pass=0,unfinished=0;
  for(const day of days){pass+=day.pass;unfinished+=day.unfinished;}
  function download(){
    const href=URL.createObjectURL(new Blob([annualReportCsv(shown,locale)],{type:'text/csv;charset=utf-8'}));
    const a=document.createElement('a');a.href=href;a.download='desk-annual-report.csv';document.body.appendChild(a);a.click();a.remove();
    window.setTimeout(()=>URL.revokeObjectURL(href),1000);
  }
  return createPortal(<section ref={panel} role="dialog" className="panel annualReport" aria-labelledby="annual-report-title" dir={lang==="en"?"ltr":"rtl"} style={position??undefined}>
    <div className="panelHead annualReportHead"><button type="button" className="annualReportGrip" ref={grip} aria-label={t("جابه‌جایی گزارش","Move report")} onPointerDown={startMove} onPointerMove={move} onLostPointerCapture={()=>{drag.current=null}} onKeyDown={moveByKey}>⠿</button>
      <div><h2 id="annual-report-title"> {t("گزارش فعالیت سالانه","Annual activity report")} </h2>{mode==='details'&&<p>{fa(pass)} {t("رد موجه","excused")} · {fa(unfinished)} {t("انجام‌نشده","unfinished")}</p>}</div>
      <div className="annualReportActions">{mode==='details'&&<button type="button" disabled={!shown.length} onClick={download}> {t("دریافت CSV","Download CSV")} </button>}<button type="button" onClick={onClose}> {t("بستن گزارش","Close report")} </button></div>
    </div>
    <TabFrame className="annualReportOptions reportPeriodTabs" active={mode} role="group" aria-label={t('نوع گزارش','Report view')}>
      {[['week',t('هفتگی','Weekly')],['month',t('ماهانه','Monthly')],['details',t('جزئیات سالانه','Annual details')]].map(([id,label])=><button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}>{label}</button>)}
    </TabFrame>
    {mode!=='details'?<PerformancePeriods key={mode} periods={performance[mode]} categories={categories} locale={locale}/>:<>
    <div className="annualReportOptions" role="group" aria-label={t("فیلتر گزارش","Filter report")}>
      {Object.entries(REPORT_TYPES).map(([id,label])=><button type="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{t(label,({all:"All",pass:"Excused",unfinished:"Unfinished"})[id])}</button>)}
      <small aria-live="polite">{fa(shown.length)} {t("روز","days")}</small>
    </div>
    {!shown.length?<p className="placeholder"> {t("در این بازه موردی برای این فیلتر نیست.","No entries match this filter in the current range.")} </p>:<ul className="annualReportDays">
      {shown.map(d=><li className="annualReportDay" key={d.day}>
        <div className="annualReportDayHead">
          <div><strong>{title(d.day)}</strong><small>{fa(d.pass)} {t("رد موجه","excused")} · {fa(d.unfinished)} {t("انجام‌نشده","unfinished")}</small></div>
          <button type="button" aria-label={t('رفتن به ','Go to ')+title(d.day)} onClick={()=>onJump(d.day)}> {t("رفتن به روز","Go to day")} </button>
        </div>
        <ul className="annualReportEntries">
          {d.entries.map(e=><li key={e.id}>
            <span className={'annualReportBadge '+e.status}>{t(REPORT_TYPES[e.status],e.status==="pass"?"Excused":"Unfinished")}</span><div><strong>{e.name}</strong>{e.reason&&<p>{e.reason}</p>}</div>
          </li>)}
        </ul>
      </li>)}
    </ul>}</>}
  </section>,document.body);
}
