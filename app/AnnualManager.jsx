'use client';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {weekday,explicitDays} from './dates.mjs';
import {dateSummary,normalize} from './search-groups.mjs';
import {validQuickEnd} from './annual-entry.mjs';
import RepeatEditor from './RepeatEditor';
import {selectedOccurrences,removeAnnualItems,removeAnnualPrograms} from './annual-management.mjs';
import {editAnnualPrograms} from './annual-edit.mjs';
import {groupCatalog} from './catalog-groups.mjs';

const inset=12;
const clamp=(value,max)=>Math.max(inset,Math.min(value,max));

function localEditError(error,t){
 const prefix='پایان تکرار «',suffix='» نمی‌تونه قبل از شروعش باشه.';
 if(error.startsWith(prefix)&&error.endsWith(suffix)){
  const name=error.slice(prefix.length,-suffix.length);
  return t(error,'The repeat end date for “'+name+'” cannot be before its start.');
 }
 const english={
  'یکی از برنامه‌ها دیگه در دسترس نیست.':'One of the schedules is no longer available.',
  'عنوان و تاریخ شروع باید درست باشن.':'Enter a valid title and start date.',
  'نوع تکرار معتبر نیست.':'Choose a valid repeat pattern.',
  'کار ماندگار فقط یک تاریخ دارد.':'A carry-forward task has just one date.'
 };
 return t(error,english[error]||'Unable to edit the selected schedules.');
}

export default function AnnualManager({data,days,categories,onSave,onClose,catalog=false}){
 const locale=useDeskLocale(),{t,fa,title,lang}=locale;
 const displayDate=key=>validQuickEnd(key,key)?title(key):'';
 const summary=item=>displayDate(item.day)?dateSummary([item],locale):t('بدون تاریخ','No date');
 const countLabel=(n,local,singular,plural=singular+'s')=>fa(n)+' '+t(local,n===1?singular:plural);
 const labels={task:t("کار","Task"),note:t("یادداشت","Note")};

 const frame=useRef(null),body=useRef(null),handle=useRef(null),drag=useRef(null);
 const [pos,setPos]=useState(null),[stage,setStage]=useState('list'),[query,setQuery]=useState(''),[dateMatch,setDateMatch]=useState('');
 const [pick,setPick]=useState(()=>new Set()),[expanded,setExpanded]=useState({}),[groupsLimit,setGroupsLimit]=useState(40);
 const [whole,setWhole]=useState(false),[draft,setDraft]=useState(null),[fields,setFields]=useState({}),[error,setError]=useState(''),[feedback,setFeedback]=useState('');
 const groups=useMemo(()=>catalog?data.items.filter(i=>!i.archived&&(i.kind==='task'||i.kind==='note')).map(item=>({id:item.id,item,occurrences:[{key:item.id,day:item.day}]})).sort((a,b)=>a.item.day>b.item.day?-1:a.item.day<b.item.day?1:0):selectedOccurrences(data,days),[data,days,catalog]);
 const datedCatalog=useMemo(()=>catalog&&dateMatch?new Set(selectedOccurrences(data,[dateMatch]).map(g=>g.id)):null,[data,dateMatch,catalog]);
 const cat=id=>categories.find(c=>c[0]===id);
 const needle=normalize(query);
 const matches=groups.flatMap(g=>{
  if(needle&&!normalize(g.item.name+' '+(cat(g.item.cat)?.[1]||'')+' '+(labels[g.item.kind]||'')).includes(needle))return [];
  const occurrences=catalog?(datedCatalog&&!datedCatalog.has(g.id)?[]:g.occurrences):dateMatch?g.occurrences.filter(o=>o.day===dateMatch):g.occurrences;
  return occurrences.length?[{...g,occurrences}]:[];
 });
 const visible=catalog?groupCatalog(matches,locale):matches;
 const visibleKeys=visible.flatMap(g=>g.occurrences.map(o=>o.key));
 const checked=groups.flatMap(g=>g.occurrences.filter(o=>pick.has(o.key)).map(o=>({id:g.id,day:o.day,key:o.key})));
 const checkedIds=new Set(checked.map(o=>o.id));
 const chosen=groups.filter(g=>checkedIds.has(g.id));
 const taskCount=chosen.filter(g=>g.item.kind==='task').length;
 const bulkReady=Boolean(fields.cat||fields.time||fields.day||fields.rule);
 function place(x,y){
  const r=frame.current.getBoundingClientRect();
  setPos({x:clamp(x,innerWidth-r.width-inset),y:clamp(y,innerHeight-r.height-inset)});
 }
 useEffect(()=>{
  if(catalog)return;
  const previous=document.activeElement;
  const r=frame.current.getBoundingClientRect();
  place((innerWidth-r.width)/2,(innerHeight-r.height)/2);
  handle.current?.focus({preventScroll:true});
  const resize=()=>{const r=frame.current?.getBoundingClientRect();if(r)place(r.left,r.top);};
  window.addEventListener('resize',resize);
  return()=>{window.removeEventListener('resize',resize);if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[]);
 useEffect(()=>{if(body.current)body.current.scrollTop=0;},[stage]);
 function startDrag(e){
  if(e.button!==0)return;
  const r=frame.current.getBoundingClientRect();drag.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};
  e.currentTarget.setPointerCapture(e.pointerId);
 }
 function moveDrag(e){const a=drag.current;if(a?.id===e.pointerId)place(e.clientX-a.x,e.clientY-a.y);}
 function keyDrag(e){
  const delta={ArrowLeft:[-16,0],ArrowRight:[16,0],ArrowUp:[0,-16],ArrowDown:[0,16]}[e.key];if(!delta)return;
  const r=frame.current.getBoundingClientRect();e.preventDefault();place(r.left+delta[0],r.top+delta[1]);
 }
 function toggle(keys,checkedNow){setPick(prev=>{const next=new Set(prev);for(const key of keys)if(checkedNow)next.add(key);else next.delete(key);return next;});}
 function screen(s){setError('');setFeedback('');setStage(s);}
 function editOne(g){setDraft({...g.item,repeat:g.item.repeat||'none',extraDates:explicitDays(g.item).filter(day=>day!==g.item.day),newDate:''});screen('single');}
 function bulk(){
  const item=chosen.find(g=>g.item.kind==='task')?.item||chosen[0]?.item;if(!item)return;
  setDraft({day:item.day,name:'',cat:'',time:'',repeat:'none',repeatUntil:'',monthMode:'date',weekdays:[]});
  setFields({});screen('bulk');
 }
 function patchDraft(patch){setDraft(d=>({...d,...patch}));}
 function submitEdit(e){
  e.preventDefault();
  let patches;
  if(stage==='single'){
   const fields={name:draft.name,body:draft.body||'',cat:draft.cat,day:draft.day,time:draft.time||'',repeat:draft.repeat,repeatCalendar:draft.repeatCalendar,repeatUntil:draft.repeatUntil||'',weekdays:draft.weekdays,monthMode:draft.monthMode,monthOrdinal:draft.monthOrdinal};
   if(draft.datesTouched)fields.scheduledDays=draft.extraDates; patches=[{id:draft.id,patch:fields}];
  }else{
   if(!bulkReady||!chosen.length)return;
   patches=chosen.map(({id,item})=>{
    const patch={};
    if(fields.cat&&draft.cat)patch.cat=draft.cat;
    if(fields.time)patch.time=draft.time||'';
    if(fields.day)patch.day=draft.day;
    if(fields.rule&&item.kind==='task'){
     patch.repeat=draft.repeat;patch.repeatUntil=draft.repeatUntil||'';
     patch.weekdays=draft.weekdays?.length?draft.weekdays:[weekday(patch.day||item.day)];
     patch.repeatCalendar=draft.repeatCalendar;patch.monthMode=draft.monthMode||'date';patch.monthOrdinal=draft.monthOrdinal||1;
    }
    return {id,patch};
   });
  }
  const result=editAnnualPrograms(data,patches,categories);
  if(result.error){setError(localEditError(result.error,t));return;}
  if(result.data!==data)onSave(result.data);
  screen('list');setFeedback(countLabel(patches.length,'برنامه ویرایش شد.','schedule edited.','schedules edited.'));
 }
 function applyRemoval(){
  const updated=catalog?removeAnnualPrograms(data,[...checkedIds]):removeAnnualItems(data,checked,{whole});
  if(updated!==data){onSave(updated);setPick(new Set());screen('list');setFeedback(whole||catalog?countLabel(chosen.length,'برنامه حذف شد.','schedule deleted.','schedules deleted.'):countLabel(checked.length,'نوبت حذف شد.','occurrence deleted.','occurrences deleted.'));}
  else {screen('list');setFeedback(t("موردی برای حذف باقی نمونده.","There are no items left to delete."));}
 }
 function ruleChanger(next){setDraft(next);}
 function flag(key,label){return <label className="managerFlag"><input type="checkbox" checked={!!fields[key]} onChange={e=>setFields(p=>({...p,[key]:e.target.checked}))}/>{label}</label>;}
 const panel=<section className={'annualManager panel'+(catalog?' annualManagerEmbedded':'')} ref={frame} role={catalog?'region':'dialog'} aria-modal={catalog?undefined:'false'} aria-label={catalog?t("فهرست فعالیت‌های ثبت‌شده","Saved activities"):undefined} aria-labelledby={catalog?undefined:'annual-manager-title'} dir={lang==='en'?'ltr':'rtl'}
  style={pos?{left:pos.x,top:pos.y}:undefined} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(stage==='list'){if(catalog)setPick(new Set());else onClose();}else screen('list');}}}>
  {!catalog&&<header className="managerHeader"><button ref={handle} className="managerHandle" aria-label={t("جابه‌جایی پنجره مدیریت با کلیدهای جهت","Move manager with arrow keys")} title={t("بگیر و بکش تا جابه‌جا بشه","Drag to move")}
    onPointerDown={startDrag} onPointerMove={moveDrag} onLostPointerCapture={()=>{drag.current=null}} onKeyDown={keyDrag}><span aria-hidden="true">⠿</span>
    <div><strong id="annual-manager-title">{t("مدیریت موارد سالانه","Manage annual activities")}</strong><small>{countLabel(days.length,'روز انتخاب‌شده','day selected','days selected')}</small></div>
   </button><button type="button" className="managerClose" aria-label={t("بستن مدیریت سالانه","Close annual manager")} onClick={onClose}>×</button></header>}
  <div ref={body} className="managerBody">
   {stage==='list'?<>
    <div className="managerFilters"><input type="search" aria-label={t("جست‌وجوی عنوان یا دسته‌بندی","Search by title or category")} placeholder={t("جست‌وجوی عنوان یا دسته‌بندی…","Search by title or category…")} value={query} onChange={e=>{setQuery(e.target.value);setGroupsLimit(40);}}/>
      <label>{t("روز مشخص ","Specific day ")}<input type="date" aria-label={t("فیلتر تاریخ نوبت‌ها","Filter by occurrence date")} value={dateMatch} onChange={e=>{setDateMatch(e.target.value);setGroupsLimit(40);}}/></label>{dateMatch&&<button type="button" onClick={()=>setDateMatch('')}>{t("همه تاریخ‌ها","All dates")}</button>}</div>
    {dateMatch&&<small className="managerHint">{displayDate(dateMatch)}</small>}
    {feedback&&<p className="managerMessage" role="status">{feedback}</p>}
    <div className="managerPickLine"><button type="button" onClick={()=>toggle(visibleKeys,!visibleKeys.every(k=>pick.has(k)))} disabled={!visibleKeys.length}>{visibleKeys.length&&visibleKeys.every(k=>pick.has(k))?t("برداشتن انتخاب نتایج","Deselect results"):t("انتخاب همهٔ نتایج","Select all results")}</button>
     <small>{catalog?<>{countLabel(visible.length,'عنوان','title')} · {countLabel(visibleKeys.length,'مورد','item')}</>:<>{countLabel(visible.length,'برنامه','schedule')} · {countLabel(visibleKeys.length,'نوبت','occurrence')}</>}</small></div>
    {!visible.length&&<p className="placeholder">{t("موردی برای این روزها پیدا نشد.","No items found for these days.")}</p>}
    {visible.slice(0,groupsLimit).map(g=>{
     const tone=cat(g.item.cat),keys=g.occurrences.map(o=>o.key),count=keys.filter(k=>pick.has(k)).length,limit=expanded[g.id]||12,multi=catalog&&g.programs.length>1;
     return <div key={g.id} className="managerGroup" data-chosen={count>0||undefined}>
      <input type="checkbox" aria-label={(multi?t('انتخاب همهٔ موارد ','Select all items for '):catalog?t('انتخاب برنامهٔ ','Select schedule '):t('انتخاب همهٔ نوبت‌های ','Select all occurrences of '))+g.item.name+t(' از ',' from ')+displayDate(g.item.day)} checked={count===keys.length} ref={el=>{if(el)el.indeterminate=count>0&&count<keys.length;}} onChange={e=>toggle(keys,e.target.checked)}/>
      <details>
       <summary><span className="managerItem"><i aria-hidden="true" style={{background:tone?.[2]||'var(--sub)'}}/><strong>{g.item.name}</strong>{multi&&<span className="managerCount">{countLabel(keys.length,'مورد','item')}</span>}<small>{tone?.[1]||labels[g.item.kind]}</small></span><small>{catalog?g.summary:summary(g.item)}{g.item.time?' · '+g.item.time:''}{!catalog&&<> · {countLabel(keys.length,'نوبت','occurrence')}{count?' · '+fa(count)+t(' انتخاب‌شده',' selected'):''}</>}</small>{catalog&&<span className="managerChevron" aria-hidden="true"><svg viewBox="0 0 16 16" fill="none"><path d="m4 6 4 4 4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg></span>}</summary>
       <div className="managerGroupBody">{multi?<div className="managerCatalogDates">{g.programs.slice(0,limit).map(program=><div key={program.id}><label><input type="checkbox" checked={pick.has(program.id)} onChange={e=>toggle([program.id],e.target.checked)}/>{displayDate(program.item.day)}</label><button type="button" aria-label={t('ویرایش موردِ ','Edit item from ')+displayDate(program.item.day)} onClick={()=>editOne(program)}>{t("ویرایش","Edit")}</button></div>)}</div>:<button type="button" onClick={()=>editOne(g)}>{t("ویرایش همین برنامه","Edit this schedule")}</button>}
        {!catalog&&<div className="managerDates">{g.occurrences.slice(0,limit).map(o=><label key={o.key}><input type="checkbox" checked={pick.has(o.key)} onChange={e=>toggle([o.key],e.target.checked)}/>{displayDate(o.day)}{data.done[o.key]?<small>✓</small>:data.passes?.[o.key]?<small>{t("رد موجه","Excused")}</small>:null}</label>)}</div>}
        {keys.length>limit&&<button type="button" onClick={()=>setExpanded(p=>({...p,[g.id]:limit+30}))}>{multi?t("موارد بیشتر","More items"):t("نوبت‌های بیشتر","More occurrences")} · {fa(keys.length-limit)}</button>}
       </div>
      </details>
     </div>;
    })}
    {visible.length>groupsLimit&&<button type="button" onClick={()=>setGroupsLimit(n=>n+40)}>{t("نمایش برنامه‌های بیشتر","Show more schedules")}</button>}
   </>:stage==='delete'?<>
    <h3>{t("حذف موارد انتخاب‌شده","Delete selected items")}</h3>
    <div className="managerDeleteScope">
     {!catalog&&<label><input type="radio" name="annualRemoveScope" checked={!whole} onChange={()=>setWhole(false)}/><span><strong>{t('فقط ','Only ')}{countLabel(checked.length,'نوبت انتخاب‌شده','selected occurrence','selected occurrences')}</strong><small>{t("بقیهٔ تکرارهای هر برنامه دست‌نخورده می‌مونن.","Other occurrences of each schedule will stay unchanged.")}</small></span></label>}
     <label>{!catalog&&<input type="radio" name="annualRemoveScope" checked={whole} onChange={()=>setWhole(true)}/>}<span><strong>{t('حذف کامل ','Delete entire ')}{countLabel(chosen.length,'برنامه','schedule')}</strong><small>{t("همهٔ تکرارها، ثبت انجام و رد موجه و کارت‌های پیوندی روی بوم هم حذف می‌شن.","This also deletes all occurrences, completion and excuse history, and linked canvas cards.")}</small></span></label>
    </div><p className="managerHint">{t("حذف قابل بازگشت نیست.","This cannot be undone.")}</p>
   </>:<form id={catalog?'catalog-edit-form':'annual-edit-form'} className="managerEdit" onSubmit={submitEdit}>
     <h3>{stage==='single'?t('ویرایش «','Edit “')+draft.name+t('»','”'):t('ویرایش گروهی ','Bulk edit ')+countLabel(chosen.length,'برنامه','schedule')}</h3>
     <p className="managerHint">{t("ویرایش روی خود برنامه اعمال میشه، نه فقط نوبت‌های داخل این انتخاب. سابقهٔ تیک و رد موجه پاک نمیشه.","Edits apply to the entire schedule, not just the selected occurrences. Completion and excuse history stay unchanged.")}</p>
     {stage==='single'?<>
      <label>{t("عنوان","Title")}<input aria-label={t("عنوان برنامه","Schedule title")} required maxLength={120} value={draft.name} onChange={e=>patchDraft({name:e.target.value})}/></label>
      <div className="managerEditGrid"><label>{t("تاریخ شروع","Start date")}<input type="date" aria-label={t("تاریخ شروع برنامه","Schedule start date")} required disabled={draft.carryForward===true&&!!data.done?.[draft.id+'@'+draft.day]} value={draft.day} onChange={e=>patchDraft({day:e.target.value})}/><small>{displayDate(draft.day)}</small></label>
       <label>{t("دسته‌بندی","Category")}<DeskSelect aria-label={t("دسته‌بندی برنامه","Schedule category")} value={draft.cat||''} onChange={e=>patchDraft({cat:e.target.value})}><option value="">{t("بدون دسته‌بندی","Uncategorized")}</option>{categories.map(([id,name,tone])=><option key={id} value={id} data-tone={tone}>{name}</option>)}</DeskSelect></label>
       <label>{t("ساعت","Time")}<input type="time" aria-label={t("ساعت برنامه","Schedule time")} value={draft.time||''} onChange={e=>patchDraft({time:e.target.value})}/></label></div>
      {draft.kind==='note'&&<label>{t("متن یادداشت","Note text")}<textarea rows={4} value={draft.body||''} onChange={e=>patchDraft({body:e.target.value})}/></label>}
      {draft.carryForward===true?<p className="managerHint">{t('کار ماندگار فقط در روز جاری تا زمان انجام نمایش داده می‌شود.','A carry-forward task stays on Today until completed.')}</p>:<div className="managerDates"><strong>{t("تاریخ‌های دیگر","Other scheduled dates")}</strong>
      {draft.extraDates?.map(day=><button key={day} type="button" aria-label={t("برداشتن تاریخ ","Remove date ")+displayDate(day)} onClick={()=>patchDraft({extraDates:draft.extraDates.filter(x=>x!==day),datesTouched:true})}>{displayDate(day)} ×</button>)}
      <label>{t("افزودن تاریخ","Add a date")} <input type="date" value={draft.newDate||''} onChange={e=>patchDraft({newDate:e.target.value})}/></label>
      <button type="button" disabled={!displayDate(draft.newDate)||draft.newDate===draft.day||draft.extraDates?.includes(draft.newDate)} onClick={()=>patchDraft({extraDates:[...(draft.extraDates||[]),draft.newDate].sort(),newDate:'',datesTouched:true})}>{t("افزودن","Add")}</button></div>}
      {draft.kind==='task'&&draft.carryForward!==true&&displayDate(draft.day)&&<RepeatEditor item={draft} setItem={ruleChanger}/>}
     </>:<>
      <div className="managerBulkRow">{flag('cat',t("یکسان کردن دسته‌بندی","Set a shared category"))}{fields.cat&&<DeskSelect aria-label={t("دسته‌بندی مشترک","Shared category")} required value={draft.cat} onChange={e=>patchDraft({cat:e.target.value})}><option value="">{t("انتخاب دسته‌بندی","Select a category")}</option>{categories.map(([id,name,tone])=><option key={id} value={id} data-tone={tone}>{name}</option>)}</DeskSelect>}</div>
      <div className="managerBulkRow">{flag('time',t("یکسان کردن ساعت","Set a shared time"))}{fields.time&&<><input aria-label={t("ساعت مشترک","Shared time")} type="time" value={draft.time} onChange={e=>patchDraft({time:e.target.value})}/><small>{t("اگر خالی باشه، ساعت قبلی پاک میشه.","Leave blank to clear the existing time.")}</small></>}</div>
      <div className="managerBulkRow">{flag('day',t("یکسان کردن تاریخ شروع","Set a shared start date"))}{fields.day&&<><input aria-label={t("تاریخ شروع مشترک","Shared start date")} type="date" required value={draft.day} onChange={e=>patchDraft({day:e.target.value})}/><small>{displayDate(draft.day)}</small></>}</div>
      {taskCount>0&&<div className="managerBulkRow">{flag('rule',t("یکسان کردن قاعدهٔ تکرار کارها","Set a shared repeat rule"))}{fields.rule&&displayDate(draft.day)&&<RepeatEditor item={draft} setItem={ruleChanger}/>}</div>}
     </>}
     {error&&<p className="managerError" role="alert">{error}</p>}
   </form>}
  </div>
  <footer className="managerFooter">
   {stage==='list'?<><span aria-live="polite">{catalog?countLabel(chosen.length,'مورد انتخاب‌شده','item selected','items selected'):countLabel(checked.length,'نوبت','occurrence')+t(' از ',' from ')+countLabel(chosen.length,'برنامه انتخاب‌شده','selected schedule','selected schedules')}</span><button type="button" disabled={!chosen.length} onClick={bulk}>{t("ویرایش گروهی","Bulk edit")}</button><button type="button" className="managerDanger" disabled={!chosen.length} onClick={()=>{setWhole(false);screen('delete');}}>{t("حذف موارد","Delete items")}</button></>:<>
    <button type="button" onClick={()=>screen('list')}>{t("برگشت","Back")}</button>
    {stage==='delete'?<button type="button" className="managerDanger" disabled={!checked.length} onClick={applyRemoval}>{whole||catalog?t("تأیید حذف کامل","Confirm full deletion"):t("تأیید حذف نوبت‌ها","Confirm occurrence deletion")}</button>:<button className="primary" type="submit" form={catalog?'catalog-edit-form':'annual-edit-form'} disabled={stage==='bulk'&&!bulkReady}>{stage==='bulk'?t('اعمال روی ','Apply to ')+countLabel(chosen.length,'برنامه','schedule'):t("ذخیرهٔ برنامه","Save schedule")}</button>}
   </>}
  </footer>
 </section>;
 return catalog?panel:createPortal(panel,document.body);
}