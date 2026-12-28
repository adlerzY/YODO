'use client';
import {useDeskLocale} from './locale';
import DeskSelect from './DeskSelect';
import {useEffect,useRef,useState} from 'react';
import {dayColors,normalizeSwatch} from './day-look.mjs';
import {batchTime,hasBatchPlan} from './batch-plan.mjs';
import {normalize} from './search-groups.mjs';
import {DayIconSelect,DayLabel} from './DayIcon';
import DockPicker from './DockPicker';

const freshColor={id:'',mode:'border',label:'',swatch:null,icon:'keep'};
const freshTask={kind:'',name:'',time:''};

export default function BatchDock({days,jump,categories,palette,items,onApply,onCancel,onPass,onManage,blocked,taskCount=0,canComplete=false,canPass=false,canMove=false,onComplete,onPassTasks,onMoveTasks,onClearTasks}){
 const {t,fa,title,colorName:localColor}=useDeskLocale();
 const sections=[['color',t("تنظیمات رنگ","Color settings")],['task',t("تنظیم تودو","Item settings")],['category',t("تنظیم دسته‌بندی","Category settings")]];

 const ref=useRef(null),drag=useRef(null);
 const [pos,setPos]=useState(null),[moving,setMoving]=useState(false),[step,setStep]=useState('home');
 const [plan,setPlan]=useState({}),[color,setColor]=useState(freshColor),[task,setTask]=useState(freshTask),[cat,setCat]=useState(null);
 const [making,setMaking]=useState(false),[swatchName,setSwatchName]=useState(''),[swatchCode,setSwatchCode]=useState('');
 const range=batchTime(days),custom=normalizeSwatch({name:swatchName,hex:swatchCode});
 const colors=[...Object.entries(dayColors).map(([id,[name,hex]])=>[id,{name,hex}]),...Object.entries(palette||{})];
 if(color.swatch&&!colors.some(([id])=>id===color.id))colors.push([color.id,color.swatch]);
 const currentColor=colors.find(([id])=>id===color.id)?.[1];
 const findSource=id=>items.find(i=>i.id===id&&i.carryForward!==true&&!i.archived&&['task','note'].includes(i.kind));
 const source=task.kind==='existing'?findSource(task.sourceId):null;
 const sharedPlan=plan.task?.kind==='existing';
 const confirmedSource=sharedPlan?findSource(plan.task.sourceId):null;
 const ready=hasBatchPlan(plan)&&(!sharedPlan||!!confirmedSource);
 const selectedCount=range?.count||0;
 const shareCount=fa(selectedCount)+t(' روز انتخاب‌شده',selectedCount===1?' selected day':' selected days');
 const itemKind=i=>i.kind==='task'?t('کار','Task'):i.document?t('سند جامع','Document'):t('یادداشت','Note');
 const colorName=plan.color?.clear?t("پاک کردن رنگ","Clear color"):plan.color?.label||plan.color?.swatch?.name||localColor(plan.color?.id,dayColors[plan.color?.id]?.[0]);
 const taskName=sharedPlan?(confirmedSource?confirmedSource.name+' · '+shareCount:t('مورد دیگر در دسترس نیست','Item is no longer available')):plan.task?.kind==='pass'?fa(plan.task.keys.length)+t(' رد موجه',' excused'):plan.task?.name;
 const categoryName=plan.category?.created?.name||categories.find(c=>c[0]===plan.category?.id)?.[1];
 const summaries={color:colorName,task:taskName,category:categoryName};

 function bounded(x,y){const r=ref.current.getBoundingClientRect();return {left:Math.max(8,Math.min(x,innerWidth-r.width-8)),top:Math.max(8,Math.min(y,innerHeight-r.height-8))};}
 function down(e){if(e.button!==0)return;const r=ref.current.getBoundingClientRect();drag.current={id:e.pointerId,x:e.clientX-r.left,y:e.clientY-r.top};e.currentTarget.setPointerCapture(e.pointerId);setMoving(true);}
 function move(e){const a=drag.current;if(a?.id===e.pointerId)setPos(bounded(e.clientX-a.x,e.clientY-a.y));}
 function stop(){drag.current=null;setMoving(false);}
 function arrow(e){const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!dir)return;e.preventDefault();const r=ref.current.getBoundingClientRect();setPos(bounded(r.left+dir[0]*22,r.top+dir[1]*22));}
 function go(which){
  setMaking(false);setSwatchName('');setSwatchCode('');
  if(which==='color')setColor(plan.color?.clear?freshColor:(plan.color||freshColor));
  if(which==='task')setTask(plan.task?.kind==='pass'?freshTask:(plan.task||freshTask));
  if(which==='category')setCat(plan.category||null);
  setStep(which);
 }
 useEffect(()=>{
  if(!ref.current||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const anim=Array.from(ref.current.children).filter(el=>!el.classList.contains('dockLead')).map(el=>el.animate(
   [{opacity:.3,transform:'translateX(7px)'},{opacity:1,transform:'translateX(0)'}],
   {duration:235,easing:'cubic-bezier(.18,.75,.22,1)'}
  ));
  return()=>anim.forEach(a=>a.cancel());
 },[step,making]);

 useEffect(()=>{if(jump?.step)go(jump.step);},[jump]);
 useEffect(()=>{
  if(!ref.current)return;
  const observer=new ResizeObserver(()=>setPos(p=>{if(!p||!ref.current)return p;const next=bounded(p.left,p.top);return p.left===next.left&&p.top===next.top?p:next;}));
  observer.observe(ref.current);return()=>observer.disconnect();
 },[]);
 function confirm(which,draft){setPlan(p=>({...p,[which]:draft}));go('home');}
 function removeStep(which){setPlan(p=>{const next={...p};delete next[which];return next;});go('home');}
 function saveSwatch(){
  if(!custom)return;
  if(step==='color'){
   const match=colors.find(([,s])=>s.hex.toLowerCase()===custom.hex&&normalize(s.name)===normalize(custom.name));
   setColor(c=>({...c,id:match?.[0]||crypto.randomUUID(),swatch:match?(Object.hasOwn(dayColors,match[0])?null:match[1]):custom,clear:false}));
  }else{
   const match=categories.find(c=>normalize(c[1])===normalize(custom.name));
   setCat(match?{id:match[0]}:{id:crypto.randomUUID(),created:custom});
  }
  setMaking(false);
 }
 function submit(e){
  e?.preventDefault();
  if(!range||blocked)return;
  if(making){saveSwatch();return;}
  if(step==='home'&&ready){go('review');return;}
  if(step==='review'&&ready){onApply(plan);setPlan({});go('home');return;}
  if(step==='color'&&(color.clear||currentColor))confirm('color',color);
  if(step==='task'&&source)confirm('task',{kind:'existing',sourceId:source.id});
  else if(step==='task'&&['task','note'].includes(task.kind)&&task.name.trim())confirm('task',{...task,name:task.name.trim()});
  if(step==='category'&&cat)confirm('category',cat);
 }
 useEffect(()=>{
  function key(e){if(blocked||e.repeat||!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.key.toLowerCase()!=='s')return;e.preventDefault();submit(e);}
  window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key);
 });
 const titleOf=sections.find(([key])=>key===step)?.[1];
 const rangeText=range?(range.count===1?title(range.start):t('از ','From ')+title(range.start)+t(' تا ',' to ')+title(range.end)):'';
 function addFields(){
  return <div className="batchFields batchSwatchFields">
   <input aria-label={step==='color'?t("نام رنگ جدید","New color name"):t("نام دستهٔ جدید","New category name")} placeholder={step==='color'?t("اسم رنگ","Color name"):t("اسم دسته","Category name")} maxLength={32} value={swatchName} onChange={e=>setSwatchName(e.target.value)}/>
   <input dir="ltr" aria-label={t("کد رنگ","Color code")} placeholder="#00DC64" maxLength={7} value={swatchCode} onChange={e=>setSwatchCode(e.target.value)}/>
   <input type="color" aria-label={t("انتخاب کد رنگ","Pick a color code")} value={custom?.hex||normalizeSwatch({name:'pick',hex:swatchCode})?.hex||'#00dc64'} onChange={e=>setSwatchCode(e.target.value)}/>
   <button type="submit" className="primary" disabled={!custom}>{t("افزودن به این مرحله","Add to this step")}</button>
   <button type="button" onClick={()=>setMaking(false)}>{t("برگشت","Back")}</button>
  </div>;
 }
 const confirmOK=step==='color'?!!(color.clear||currentColor):step==='task'?!!(source||(['task','note'].includes(task.kind)&&task.name.trim())):step==='category'?!!cat:false;
 return <form ref={ref} className="batchBar panel movableDock stagedDock" style={pos?{left:pos.left,top:pos.top,bottom:'auto',right:'auto'}:undefined} data-moving={moving||undefined} aria-label={t("ویرایش روزهای انتخاب‌شده","Edit selected days")} onSubmit={submit}
  onKeyDown={e=>{if(e.key==='Escape'&&(making||step!=='home')){e.stopPropagation();if(making)setMaking(false);else go('home');}}}>
  <div className="dockLead"><button type="button" className="dockGrip" aria-label={t("جابه‌جایی نوار انتخاب","Move selection bar")} title={t("بگیر و بکش؛ یا با کلیدهای جهت جابه‌جا کن","Drag or use the arrow keys to move")} onPointerDown={down} onPointerMove={move} onPointerUp={stop} onPointerCancel={stop} onLostPointerCapture={stop} onKeyDown={arrow}>⠿</button><div><strong aria-live="polite">{days.length||!taskCount?fa(days.length)+t(' روز انتخاب شده',days.length===1?' day selected':' days selected'):''}{days.length&&taskCount?' · ':''}{taskCount?fa(taskCount)+t(' کار انتخاب‌شده',taskCount===1?' task selected':' tasks selected'):''}</strong>{step==='home'&&range&&<small title={rangeText}>{rangeText}</small>}</div></div>
  {step==='home'?<>
   {(range||!taskCount)&&<div className="batchFields batchSteps">{sections.map(([key,label])=><button type="button" key={key} aria-label={label} disabled={!range} data-confirmed={!!plan[key]||undefined} onClick={()=>go(key)}><span>{label}</span>{plan[key]&&<small title={summaries[key]}>✓ {summaries[key]}</small>}</button>)}</div>}
   {taskCount>0&&<div className="taskBatchActions" role="group" aria-label={t("کارهای انتخاب‌شده","Selected tasks")}><button type="button" className="dockKind" disabled={!canComplete} onClick={onComplete}>{t("✓ تیک همه","✓ Complete all")}</button><button type="button" disabled={!canPass} title={canPass?'':t("فقط کارهای باقی‌ماندهٔ امروز و گذشته","Only unfinished tasks from today or earlier")} onClick={onPassTasks}>{t("رد موجه","Excused")}</button><button type="button" disabled={!canMove} onClick={onMoveTasks}>{t('انتقال / ادامه','Move / continue')}</button><button type="button" className="clearTasks" onClick={onClearTasks}>{t("لغو انتخاب کارها","Deselect tasks")}</button></div>}
   {range&&<button type="button" className="batchManage" onClick={onManage}>{t("مدیریت موارد","Manage items")}</button>}
   {(range||!taskCount)&&<button className="primary batchConfirm" type="submit" disabled={!range||!ready}>{t("تنظیم نهایی","Review changes")}</button>}
   <button type="button" onClick={onCancel}>{t("لغو","Cancel")}</button>
  </>:step==='review'?<>
   <div className="batchFields batchReview"><div><strong>{t("تنظیم نهایی","Review changes")}</strong><small>{rangeText} · {t('فقط ','Only ')}{fa(range?.count||0)}{t(' روز انتخاب‌شده',range?.count===1?' selected day':' selected days')}</small></div>
   {sections.filter(([k])=>plan[k]).map(([k,label])=><span key={k}><b>✓ {label}</b><small>{k==='color'?<DayLabel icon={plan.color?.clear?null:plan.color?.icon}>{summaries[k]}</DayLabel>:summaries[k]}</small></span>)}</div>
   <button className="primary batchConfirm" type="submit" disabled={!range||!ready}>{t("تأیید نهایی","Apply changes")}</button><button type="button" onClick={()=>go('home')}>{t("برگشت","Back")}</button>
  </>:<>
   <strong className="batchStageTitle">{titleOf}</strong>
   {making?addFields():<>
    {step==='color'&&<div className="batchFields">
     <DockPicker label={t("رنگ روزها","Day colors")} placeholder={t("انتخاب رنگ","Select a color")} value={color.clear?'__clear':color.id}
      options={[...colors.map(([id,c])=>({id,name:localColor(id,c.name),tone:c.hex})),{id:'__clear',name:t("پاک کردن رنگ","Clear color")}]}
      onChange={id=>setColor(c=>({...c,id,clear:id==='__clear',swatch:Object.hasOwn(dayColors,id)?null:colors.find(([key])=>key===id)?.[1]||null}))}
      addLabel={t("＋ افزودن رنگ","＋ Add color")} onAdd={()=>setMaking(true)}/>
     <DeskSelect aria-label={t("حالت رنگ روزها","Day color style")} value={color.mode} disabled={color.clear} onChange={e=>setColor(c=>({...c,mode:e.target.value}))}><option value="border">{t("فقط حاشیه","Border only")}</option><option value="fill">{t("پس‌زمینهٔ ملایم","Subtle fill")}</option></DeskSelect>
     <input aria-label={t("عنوان رنگ روز","Day color label")} placeholder={t("عنوان روز (اختیاری)","Day label (optional)")} maxLength={40} disabled={color.clear} value={color.label} onChange={e=>setColor(c=>({...c,label:e.target.value}))}/><DayIconSelect value={color.icon} disabled={color.clear} onChange={icon=>setColor(c=>({...c,icon}))}/>
    </div>}
    {step==='task'&&<div className="batchFields">
     <DeskSelect aria-label={t("نوع تودو","Item type")} value={task.kind} onChange={e=>{setTask({...freshTask,kind:e.target.value});}}><option value="">{t("انتخاب نوع","Select a type")}</option><option value="task">{t("کارهایی برای انجام","Tasks")}</option><option value="note">{t("یادداشت","Note")}</option><option value="existing">{t("نمایش مورد موجود در روزهای انتخابی","Show an existing item on selected days")}</option><option value="pass">{t("رد موجه","Excused")}</option></DeskSelect>
     {task.kind==='existing'&&<>
      <DeskSelect aria-label={t("کار، یادداشت یا سند موجود","Existing task, note or document")} value={source?.id||''} onChange={e=>setTask({kind:'existing',sourceId:e.target.value})}><option value="">{t("انتخاب مورد موجود","Choose an existing item")}</option>{items.filter(i=>i.carryForward!==true&&!i.archived&&['task','note'].includes(i.kind)).map(i=><option key={i.id} value={i.id}>{i.name} · {itemKind(i)} · {title(i.day)}</option>)}</DeskSelect>
      <small title={t("همان مورد به این تاریخ‌ها وصل می‌شود؛ نسخهٔ تازه‌ای ساخته نمی‌شود.","These dates share the original item; no copies are created.")}>{shareCount} · {t("بدون ساخت نسخهٔ تازه","No copies")}</small>
     </>}
     {task.kind==='pass'&&<button type="button" onClick={()=>onPass(days,(keys,reason)=>confirm('task',{kind:'pass',reason,keys}))}>{t("انتخاب کارها و دلیل رد…","Select tasks and enter a reason…")}</button>}
     {['task','note'].includes(task.kind)&&<input id="quick-title" aria-label={t("عنوان تودو","Item title")} placeholder={t("عنوان برای روزهای انتخاب‌شده","Title for selected days")} maxLength={120} value={task.name} onChange={e=>setTask(t=>({...t,name:e.target.value}))}/>}
     {task.kind==='task'&&<input type="time" aria-label={t("ساعت انجام (اختیاری)","Time (optional)")} value={task.time} onChange={e=>setTask(t=>({...t,time:e.target.value}))}/>}
    </div>}
    {step==='category'&&<div className="batchFields">
     <DockPicker label={t("دسته‌بندی روزها","Day category")} placeholder={t("انتخاب دسته‌بندی","Select a category")} value={cat?.id||''}
      options={[...categories.map(([id,name,tone])=>({id,name,tone})),...(cat?.created?[{id:cat.id,name:cat.created.name,tone:cat.created.hex}]:[])]}
      onChange={id=>setCat(id===cat?.id?cat:{id})} addLabel={t("＋ افزودن دسته‌بندی","＋ Add category")} onAdd={()=>setMaking(true)}/>
    </div>}
    {plan[step]&&<button type="button" onClick={()=>removeStep(step)}>{t("حذف از پیش‌نویس","Remove from draft")}</button>}
    <button className="primary batchConfirm" type="submit" disabled={!range||!confirmOK}>{t("تأیید بخش","Confirm this step")}</button>
    <button type="button" onClick={()=>go('home')}>{t("برگشت","Back")}</button>
   </>}
  </>}
 </form>;
}
