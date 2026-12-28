'use client';
import DeskSelect from './DeskSelect';
import {useEffect,useLayoutEffect,useMemo,useRef,useState} from 'react';
import dynamic from 'next/dynamic';
const Canvas=dynamic(()=>import('./Canvas'));
import BoardLibrary,{BoardNameDialog} from './BoardLibrary';
import {deskBoards,createDeskBoard,updateDeskBoard,reconcileDeskBoards} from './desk-boards.mjs';
import NoteEditor from './NoteEditor';
import EntryDisplayDates from './EntryDisplayDates';
import {readDesk,writeDesk} from './desk-storage.mjs';
import {normalizeDeskEntries} from './desk-normalize-entries.mjs';
import {addOrScheduleEntry} from './desk-shared-entry.mjs';
import RepeatEditor from './RepeatEditor';
import {dayStyle} from './day-look.mjs';
import {annualBands,calendarBands} from './annual-bands.mjs';
import DayBand from './DayBand';
import DisplaySettings from './DisplaySettings';
import DeskLayoutControls,{DeskLayoutGrip} from './DeskLayoutControls';
import {normalizeDeskLayout,changePanelVisibility,moveDeskPanel,changeHeaderLayout,setHeaderPosition,changeDeskView,setExplorerSide,setFolderView} from './desk-layout.mjs';
import ChecklistGlyph from './ChecklistGlyph';
import TabFrame from './TabFrame';
import DeskSearch from './DeskSearch';
import DeskHeader,{HeaderGroup,HeaderDropdown} from './DeskHeader';
import './desk-command.css';
import DeskReminders,{useLocalReminders} from './DeskReminders';
import useDeskCloud from './cloud/useDeskCloud';
import DeskCloudSync from './cloud/DeskCloudSync';
const DeskSettings=dynamic(()=>import('./DeskSettings'));
const DeskDocs=dynamic(()=>import('./DeskDocs'));
import {DeskLocaleProvider,createDeskLocale} from './locale';
import UndoToast from './UndoToast';
import DeskArchive from './DeskArchive';
import {readRecovery,writeRecovery,appendRecovery,restoreRecovery} from './desk-recovery.mjs';
import {undoPatch,reverseUndo,undoLabel,pureAddition} from './desk-undo.mjs';
import {deskTheme} from './desk-theme.mjs';
import DateFrame,{useDatePageMotion} from './DateFrame';
import {freshDeskAfterConfirmation,changeCategory,changeSwatch,isBackupData} from './desk-settings.mjs';
import CreateMenu from './CreateMenu';
import EntryLinks,{LinkGlyph} from './EntryLinks';
import EntryReader from './EntryReader';
import DeskExplorer from './DeskExplorer';
import WorkspaceTabs,{NewTabLanding} from './WorkspaceTabs';
import {parseDeskRoute,formatDeskRoute} from './desk-routes.mjs';
import {normalizeWorkspaceTabs,insertWorkspaceTab,previousWorkspaceTab} from './workspace-tab-model.mjs';
import {materializeNoteDraft,persistedWorkspaceTabs} from './note-draft.mjs';
import FocusOverflow from './FocusOverflow';
import InlineNote from './InlineNote';
import {entryFolder,boardFolder,deskFolders,explorerChildren,moveFolder,moveExplorerItems,reconcileExplorerLinks,deskVaults,explorerVault,createVault,renameVault,removeVault,vaultData,toggleBookmark,explorerBookmarks} from './desk-explorer.mjs';
import CanvasExitDialog from './CanvasExitDialog';
import {linkedEntries,normalizeEntryLinks} from './entry-links.mjs';
import DayTopicEditor from './DayTopicEditor';
import {dayTopicDates,editDayTopic} from './day-topic.mjs';
import KnowledgeBank from './KnowledgeBank';
import {DayLabel,SectionIcon,DayIconsProvider} from './DayIcon';
import {addCustomDayIcon} from './day-icons.mjs';
import {applyBatchPlan} from './batch-plan.mjs';
import BatchDock from './BatchDock';
const AnnualManager=dynamic(()=>import('./AnnualManager'));
const AnnualReport=dynamic(()=>import('./AnnualReport'));
import PassDialog from './PassDialog';
import RescheduleDialog from './RescheduleDialog';
import {continuableTasks,continueTasks,rescheduleTasks} from './desk-reschedule.mjs';
import {entriesByDay} from './desk-calendar-index.mjs';
import {isCarryForward,carryDate,projectCarryItems,canEnableCarry,canCheckTask,setTaskCompletion} from './carry-forward.mjs';
import AnnualQuickEntry from './AnnualQuickEntry';
import {addAnnualEntry} from './annual-entry.mjs';
import useDeskMarquee from './useDeskMarquee';
import {completeSelected,selectedTaskRows} from './desk-selection.mjs';
import CategoryLegend from './CategoryLegend';
import {applyPasses,occurrenceKey,taskProgress,progressByDay,annualChecklistStatus} from './activity-metrics.mjs';
import {dateSummary,normalize,searchGroups} from './search-groups.mjs';
import {add,annualWeekView,fitAnnualColumns,annualTileWidth,applies,explicitDays,marks,monthGrid,monthOffset as shiftMonth,parts as calendarParts,today,weekday} from './dates.mjs';
const types=[['arena','پروژه‌ها','#a58bf8'],['english','انگلیسی','#62d898'],['sport','ورزش','#ffad68'],['learn','یادگیری','#61bfff'],['personal','شخصی','#f082b3']];

const noDates=[];
const empty={items:[],done:{}};
const key='yodo-personal-desk-v1',migrationBackupKey='yodo-personal-desk-before-shared-dates-v1';
function seed(){return {items:[],done:{},passes:{},boards:[]};}
function DayTitleBands({className,bands}){
 if(!bands.length)return null;
 return <div className={className} aria-hidden="true">{bands.map(b=><DayBand key={b.key} band={b}><DayLabel icon={b.icon}>{b.label}</DayLabel></DayBand>)}</div>;
}
function useViewMotion(ref,active,selector,duration){
 const previous=useRef(active);
 useLayoutEffect(()=>{
  if(previous.current===active)return;
  const initial=previous.current===null;
  previous.current=active;
  if(initial)return;
  if(window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const nodes=ref.current?.querySelectorAll(selector)||[];
  const transitions=Array.from(nodes,node=>node.animate?.([{opacity:.82},{opacity:1}],{
   duration,easing:'cubic-bezier(.22,.8,.24,1)'
  }));
  return()=>transitions.forEach(t=>t?.cancel());
 },[active,ref,selector,duration]);
}

function LocalReminderRuntime({data}){useLocalReminders(data);return null}
export default function Desk(){
 const [now,setNow]=useState(''),[selected,setSelected]=useState(''),[month,setMonth]=useState(''),[data,setData]=useState(empty),[tab,setTab]=useState('desk'),[q,setQ]=useState(''),[edit,setEdit]=useState(null),[tip,setTip]=useState(null),[locked,setLocked]=useState(false),[storageError,setStorageError]=useState(false);
 const [focusMode,setFocusMode]=useState(false);
 const visibleItems=useMemo(()=>projectCarryItems(data.items,data.done,now),[data.items,data.done,now]);
 const lastToday=useRef('');
 useEffect(()=>{document.body.classList.toggle("deskFocusMode",focusMode);return()=>document.body.classList.remove("deskFocusMode")},[focusMode]);
 useEffect(()=>{if(tab!=="desk")setFocusMode(false)},[tab]);
 const locale=useMemo(()=>createDeskLocale(data.language),[data.language]);
 const {lang,dir,t,fa,title,months,weekdays,weekOrder,dayCaption}=locale;
 const parts=k=>calendarParts(k,lang),monthOffset=(k,n)=>shiftMonth(k,n,lang);
 const storageSnapshot=useRef(null);
 const cloud=useDeskCloud({data,onAdopt:snapshot=>persistDesk(snapshot),ready:Boolean(now)&&!!storageSnapshot.current&&!storageSnapshot.current.invalid});
 useLayoutEffect(()=>{const root=document.documentElement;root.lang=lang;root.dir=dir;document.title=t('میز کار','Workspace');},[lang,dir]);
 const [recovery,setRecovery]=useState([]),recoveryRef=useRef([]);
 const dataRef=useRef(data),[undoEntries,setUndoEntries]=useState([]),undoSeq=useRef(0);
 useLayoutEffect(()=>{dataRef.current=data},[data]);
 const undoNotice=undoEntries.at(-1);
 function storeRecovery(log){if(writeRecovery(localStorage,log)){recoveryRef.current=log;setRecovery(log);return true;}return false;}
 function recordRecovery(before,next,kind){try{const log=appendRecovery(recoveryRef.current,before,next,{kind});if(log!==recoveryRef.current&&storeRecovery(log))return log[0]?.id}catch{}}
 function applyRecovery(recordId,itemId){const before=dataRef.current,result=restoreRecovery(before,recoveryRef.current,recordId,itemId);if(!result.ok)return result;const next=reconcileExplorerLinks(reconcileDeskBoards(result.next));if(!isBackupData(next))return {ok:false,reason:'conflict'};const changes=undoPatch(before,next,{includeView:true});if(!persistDesk(next))return {ok:false,reason:"storage"};storeRecovery(result.log);if(changes.length)noteUndo("restored",changes);return {ok:true};}
 useEffect(()=>{
  if(!undoEntries.length)return;
  const timer=setTimeout(()=>setUndoEntries(list=>list.filter(n=>n.expires>Date.now())),Math.max(0,Math.min(...undoEntries.map(n=>n.expires))-Date.now()+10));
  return()=>clearTimeout(timer);
 },[undoEntries]);
 function noteUndo(kind,patch=[],duration=7000,recoveryId){
  const at=Date.now(),notice={id:++undoSeq.current,kind,patch,duration,recoveryId,expires:at+duration};
  setUndoEntries(list=>[...list.filter(n=>n.expires>at&&n.patch.length),notice].slice(-6));
 }
 function dismissUndo(id){setUndoEntries(list=>list.filter(n=>n.id!==id));}
 function applyUndo(id){
  const notice=undoEntries.find(n=>n.id===id);
  if(!notice||notice.expires<=Date.now()){dismissUndo(id);return;}
  const before=dataRef.current;const recoveryResult=notice.kind==="boardDeleted"&&notice.recoveryId?restoreRecovery(before,recoveryRef.current,notice.recoveryId):null;const next=recoveryResult?.ok?recoveryResult.next:reverseUndo(before,notice.patch);
  if(!next){dismissUndo(id);noteUndo('failed',[],2500);return;}
  if(!persistDesk(next)){noteUndo('failed',[],2500);return;}if(recoveryResult?.ok)storeRecovery(recoveryResult.log);else recordRecovery(before,next,'undone');
  dismissUndo(id);
  if(undoEntries.filter(n=>n.id!==id&&n.patch.length&&n.expires>Date.now()).length===0)noteUndo('undone',[],2300);
 }
 function persistDesk(next,replace=false){
  try{
   const error=writeDesk(localStorage,key,storageSnapshot.current,next,replace);
   if(error){setStorageError(error);return false}
   dataRef.current=next;setData(next);setStorageError(false);return true;
  }catch{setStorageError(true);return false}
 }
 function downloadUnreadableDesk(){
  const url=URL.createObjectURL(new Blob([storageSnapshot.current.raw],{type:'application/octet-stream'}));
  const link=document.createElement('a');link.href=url;link.download='personal-desk-recovery.txt';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
 const [layoutPhase,setLayoutPhase]=useState(null),[layoutDraft,setLayoutDraft]=useState(null),[layoutToast,setLayoutToast]=useState(''),layoutMotion=useRef(null),layoutTimer=useRef(null),layoutUndo=useRef([]);
 const layoutEditing=layoutPhase==='edit',baseLayout=layoutDraft??normalizeDeskLayout(data.layout,lang),deskLayout=focusMode?{...baseLayout,visible:{calendar:false,focus:true,annual:false}}:baseLayout;
 useLayoutEffect(()=>{
  const t=deskTheme(data.themeColor),root=document.documentElement;
  root.style.setProperty('--accent',t.accent);
  root.style.setProperty('--accent-ink',t.ink);
  root.toggleAttribute('data-custom-theme',t.custom);
  return()=>{root.style.removeProperty('--accent');root.style.removeProperty('--accent-ink');root.removeAttribute('data-custom-theme');};
 },[data.themeColor]);
 const annualVisible=deskLayout.visible.annual,sideCount=Number(deskLayout.visible.calendar)+Number(deskLayout.visible.focus);
 function pushLayoutUndo(previous){layoutUndo.current=[...layoutUndo.current,normalizeDeskLayout(previous)].slice(-25)}
 function undoLayoutDraft(){const previous=layoutUndo.current.pop();if(!previous)return false;applyDeskLayout(previous,{record:false});return true;}
 function applyDeskLayout(next,{record=true}={}){
  if(!next){clearTimeout(layoutTimer.current);setLayoutToast('حداقل یک المان باید فعال باشد');layoutTimer.current=setTimeout(()=>setLayoutToast(''),2300);return}
  clearTimeout(layoutTimer.current);setLayoutToast('');
  if(JSON.stringify(next)===JSON.stringify(deskLayout))return; if(record&&layoutPhase)pushLayoutUndo(deskLayout);
  captureDeskLayout();
  if(!next.visible.annual){setTip(null);setLocked(false);setReportOpen(false);}
  setLayoutDraft(next);
 }
 function captureDeskLayout(){
  layoutMotion.current=new Map([...(deskView.current?.querySelectorAll('[data-layout-panel]:not([data-layout-hidden])')||[])].map(el=>[el.dataset.layoutPanel,el.getBoundingClientRect()]));
 }
 function startDeskLayout(){
  cancelSelection();setTip(null);setLocked(false);setReportOpen(false);setHelpOpen(false);setQ('');ctrlGesture.current=null;setCtrlHeld(false);
  layoutUndo.current=[];setLayoutDraft(normalizeDeskLayout(data.layout,lang));setLayoutPhase('edit');
 }
 function exitDeskLayout(commit=false){
  if(commit&&layoutDraft){
   if(JSON.stringify(layoutDraft)!==JSON.stringify(normalizeDeskLayout(data.layout,lang)))save({...data,layout:layoutDraft});
  }else if(layoutDraft&&JSON.stringify(layoutDraft)!==JSON.stringify(normalizeDeskLayout(data.layout,lang)))captureDeskLayout();
  clearTimeout(layoutTimer.current);setLayoutToast('');layoutUndo.current=[];setLayoutDraft(null);setLayoutPhase(null);
 }
 function toggleDeskPanel(id){applyDeskLayout(changePanelVisibility(deskLayout,id));}
 function moveDeskLayout(id,direction){applyDeskLayout(moveDeskPanel(deskLayout,id,direction));}
 useEffect(()=>()=>clearTimeout(layoutTimer.current),[]);
 
 useLayoutEffect(()=>{
  const previous=layoutMotion.current;layoutMotion.current=null;
  if(!previous||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const anim=Array.from(deskView.current?.querySelectorAll('[data-layout-panel]:not([data-layout-hidden])')||[],el=>{
   const from=previous.get(el.dataset.layoutPanel),r=el.getBoundingClientRect();
   const x=from?from.left-r.left:0,y=from?from.top-r.top:5;
   const sx=from?Math.max(.45,Math.min(1.6,from.width/r.width)):.985,sy=from?Math.max(.55,Math.min(1.6,from.height/r.height)):.985;
   return el.animate?.([{translate:x+'px '+y+'px',scale:sx+' '+sy,transformOrigin:'top left',opacity:from?1:0},{translate:'0px 0px',scale:'1 1',transformOrigin:'top left',opacity:1}],{duration:280,easing:'cubic-bezier(.22,.75,.22,1)'});
  });
  return()=>anim.forEach(a=>a?.cancel());
 },[deskLayout.side,deskLayout.annual,deskLayout.visible.calendar,deskLayout.visible.focus,deskLayout.visible.annual]);

 const [custom,setCustom]=useState(false),[catDraft,setCatDraft]=useState(''),[catColor,setCatColor]=useState('#a882ff');
 const [editingTopic,setEditingTopic]=useState(null),[reader,setReader]=useState(null),[boardId,setBoardId]=useState(null),[boardDraft,setBoardDraft]=useState(null),[entryOrigin,setEntryOrigin]=useState(null); const [noteOptions,setNoteOptions]=useState(false),[noteMetadataOnly,setNoteMetadataOnly]=useState(false),[fileTabs,setFileTabs]=useState([]),[tabsHydrated,setTabsHydrated]=useState(false),[autoFocusNote,setAutoFocusNote]=useState(null);const noteDrafts=useRef(new Map()),notePending=useRef(null),noteTimer=useRef(null),explorerMotionRef=useRef(null),explorerRects=useRef(null),restoredFileTab=useRef(false);const [desktopExplorerOpen,setDesktopExplorerOpen]=useState(true),[mobileExplorerOpen,setMobileExplorerOpen]=useState(false),[smallExplorer,setSmallExplorer]=useState(false),[activeVault,setActiveVault]=useState("default"),[folderFilter,setFolderFilter]=useState("all"),[explorerRequest,setExplorerRequest]=useState(null); const [canvasEdits,setCanvasEdits]=useState(null),[canvasExit,setCanvasExit]=useState(null);const [activeLauncherId,setActiveLauncherId]=useState(null),[launcherFind,setLauncherFind]=useState(false),[navTrail,setNavTrail]=useState({entries:[],index:-1});const explorerOpen=smallExplorer?mobileExplorerOpen:desktopExplorerOpen;useEffect(()=>{const m=matchMedia('(max-width:680px)');const sync=()=>setSmallExplorer(m.matches);sync();m.addEventListener('change',sync);try{const saved=localStorage.getItem('yodo-desk-explorer-open');if(saved!==null)setDesktopExplorerOpen(saved==='true')}catch{}return()=>m.removeEventListener('change',sync)},[]);const navTarget=useRef(null),launcher=fileTabs.find(r=>r.kind==='new'&&r.id===activeLauncherId)||null,launcherActive=!!launcher;
 const [batchJump,setBatchJump]=useState(null),[manageDays,setManageDays]=useState(null),[focusTab,setFocusTab]=useState('day');
 const [passForm,setPassForm]=useState(null),[reportOpen,setReportOpen]=useState(false),[settingsOpen,setSettingsOpen]=useState(false),[docsOpen,setDocsOpen]=useState(false),[settingsTab,setSettingsTab]=useState("view");
 const [annualAnchor,setAnnualAnchor]=useState(null);const [annualSpan,setAnnualSpan]=useState(56);const annualSpanRef=useRef(56),annualMeasured=useRef(false),lastAnnualRects=useRef(null),annualAnimations=useRef([]);const [annualOffset,setAnnualOffset]=useState(0),[annualPicked,setAnnualPicked]=useState('');const annualHovered=useRef(null);const nextYearTimer=useRef(null);const nextYearHovered=useRef(false);
 const [ctrlHeld,setCtrlHeld]=useState(false),[helpOpen,setHelpOpen]=useState(false),[helpSuppressed,setHelpSuppressed]=useState(false);
 const [selectMode,setSelectMode]=useState(false),[selectedDays,setSelectedDays]=useState([]),[selectedTasks,setSelectedTasks]=useState([]),[dragRect,setDragRect]=useState(null);
 const undoKeyRef=useRef(null);
 undoKeyRef.current=e=>{
  if(e.defaultPrevented||e.isComposing||e.repeat||!(e.ctrlKey||e.metaKey)||e.shiftKey||e.altKey||e.key.toLowerCase()!=='z')return;
  const target=e.target;
  if(target instanceof Element&&target.closest('textarea,select,[contenteditable=true],input:not([type=checkbox],[type=radio],[type=button],[type=submit],[type=color],[type=range])'))return;
  if(layoutPhase){if(undoLayoutDraft())e.preventDefault();return;}
  const notice=[...undoEntries].reverse().find(n=>n.patch.length&&n.expires>Date.now());
  if(notice){e.preventDefault();applyUndo(notice.id);return;}
  if(selectMode||selectedDays.length||selectedTasks.length){e.preventDefault();cancelSelection();}
 };
 useEffect(()=>{const handle=e=>undoKeyRef.current?.(e);window.addEventListener('keydown',handle);return()=>window.removeEventListener('keydown',handle)},[]);
 const press=useRef(null),skipClick=useRef(false),rangeAnchor=useRef(null),tipTimer=useRef(null),ctrlGesture=useRef(null);
 const dialog=useRef(null);const focusDate=useRef(null),deskView=useRef(null);const annualScroll=useRef(null);const previewFrame=useRef(null);
 const resetMarquee=useDeskMarquee({enabled:tab==='desk'&&!q&&!edit&&!passForm&&!manageDays&&!settingsOpen&&!docsOpen,selectMode,ctrlHeld,days:selectedDays,tasks:selectedTasks,onStart:startSelection,setDays:setSelectedDays,setTasks:setSelectedTasks,setRect:setDragRect});
 useEffect(()=>{const html=document.documentElement;html.toggleAttribute('data-desk-cursor',tab==='desk'&&!q&&!edit&&!passForm&&(ctrlHeld||!!dragRect));return()=>html.removeAttribute('data-desk-cursor');},[tab,q,edit,passForm,ctrlHeld,dragRect!==null]);
 const categories=useMemo(()=>[...types.map(c=>data.categoryOverrides?.[c[0]]||(lang==='en'?[c[0],({arena:'Projects',english:'English',sport:'Exercise',learn:'Learning',personal:'Personal'})[c[0]]||c[1],c[2]]:c)),...(data.categories||[])],[lang,data.categories,data.categoryOverrides]);
 const category=id=>categories.find(c=>c[0]===id)||['',t('بدون دسته‌بندی','Uncategorized'),'#9a9a9a'];
 useEffect(()=>{
  const n=today();setNow(n);setSelected(n);setMonth(n);
  try{
   const snapshot=readDesk(localStorage,key,()=>normalizeDeskEntries(seed(n)));
   storageSnapshot.current=snapshot;
   if(snapshot.invalid){setStorageError('invalid');return}
   setData(snapshot.data);
   const log=readRecovery(localStorage);recoveryRef.current=log;setRecovery(log);
  }catch{setStorageError(true)}
 },[]);
 useEffect(()=>{if(edit&&!dialog.current.open)dialog.current.showModal();if(!edit&&dialog.current.open)dialog.current.close()},[edit]);
 useEffect(()=>{
  function escape(e){
   if(e.key!=='Escape'||e.defaultPrevented)return;
   if(docsOpen){backFromDocs();return}
   if(dialog.current?.open||passForm||boardDraft||settingsOpen)return; // Native modal closes its own topmost layer.
   if(q){setQ('');return}
   if(layoutPhase){e.preventDefault();exitDeskLayout();return}
   if(manageDays){setManageDays(null);return}
   if(reportOpen){setReportOpen(false);return}
   if(tip){setTip(null);setLocked(false);setEditingTopic(null);return}
   if(selectMode||selectedDays.length||selectedTasks.length){cancelSelection();return}
   if(focusMode){setFocusMode(false);return}
   setHelpOpen(false);setHelpSuppressed(true);
  }
  window.addEventListener('keydown',escape);return()=>window.removeEventListener('keydown',escape);
 },[q,passForm,boardDraft,manageDays,reportOpen,tip,selectMode,selectedDays,selectedTasks,settingsOpen,docsOpen,layoutPhase,layoutDraft,data.layout,focusMode]);

 useEffect(()=>()=>{if(press.current)clearTimeout(press.current.timer);clearTimeout(nextYearTimer.current);clearTimeout(tipTimer.current)},[]);
 useEffect(()=>{const editable=el=>el instanceof HTMLElement&&(el.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(el.tagName));
   function used(){if(ctrlGesture.current)ctrlGesture.current.used=true;}
   function down(e){
    if(e.key!=='Control'&&e.key!=='Meta'){used();return;}
    if(e.repeat||layoutPhase||docsOpen||settingsOpen||tab!=='desk'||q||manageDays||passForm||dialog.current?.open||editable(e.target))return;
    if(ctrlGesture.current){used();return;}
    ctrlGesture.current={key:e.key,used:false,canClear:selectMode};
    setCtrlHeld(true);
    if(annualHovered.current?.matches(':hover'))startSelection();else{clearTimeout(tipTimer.current);setTip(null);setLocked(false);}
   }
   function up(e){
    if(e.key!=='Control'&&e.key!=='Meta')return;
    const g=ctrlGesture.current;
    if(g&&g.key!==e.key)return;
    ctrlGesture.current=null;setCtrlHeld(false);
    if(g?.canClear&&!g.used&&!manageDays&&!passForm&&!dialog.current?.open){
     cancelSelection();
    }
   }
   function reset(){ctrlGesture.current=null;setCtrlHeld(false)}
   window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',reset);
   window.addEventListener('pointerdown',used,true);window.addEventListener('pointermove',used,true);window.addEventListener('wheel',used,true);
   return()=>{window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',reset);window.removeEventListener('pointerdown',used,true);window.removeEventListener('pointermove',used,true);window.removeEventListener('wheel',used,true);};
 },[tab,q,selectMode,manageDays,passForm,resetMarquee,settingsOpen,docsOpen,layoutPhase]);
 useEffect(()=>{
  let timer;
  function refresh(){
   clearTimeout(timer);
   if(document.hidden)return;
   const next=today(),previous=lastToday.current;lastToday.current=next;
   if(previous&&previous!==next){setSelected(k=>k===previous?next:k);setMonth(k=>k===previous?next:k);setSelectedTasks([]);}
   setNow(next);
   timer=setTimeout(refresh,60000-Date.now()%60000);
  }
  refresh();document.addEventListener('visibilitychange',refresh);
  return()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',refresh)};
 },[]);
 useEffect(()=>{
  const el=annualScroll.current;
  if(!el||!annualVisible)return;
  const measure=()=>{
   const css=getComputedStyle(el),width=el.clientWidth-(parseFloat(css.paddingLeft)||0)-(parseFloat(css.paddingRight)||0);
   if(!Number.isFinite(width)||width<=0)return;
   const next=fitAnnualColumns(width);
   const isInitial=!annualMeasured.current;annualMeasured.current=true;
   if(next===annualSpanRef.current)return;
   lastAnnualRects.current=isInitial?null:new Map(Array.from(el.querySelectorAll('[data-annual-date]'),cell=>[
    cell.dataset.annualDate,cell.getBoundingClientRect().left
   ]));
   annualSpanRef.current=next;
   setAnnualSpan(next);
  };
  measure();
  if(!window.ResizeObserver){window.addEventListener('resize',measure);return()=>window.removeEventListener('resize',measure);}
  const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();
 },[now,tab,q,annualVisible]);
 useLayoutEffect(()=>{
  const previous=lastAnnualRects.current;lastAnnualRects.current=null;
  const el=annualScroll.current;
  if(!previous||!el||!el.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  for(const animation of annualAnimations.current)animation.cancel();
  const pivot=Array.from(el.querySelectorAll('[data-annual-date]')).find(cell=>previous.has(cell.dataset.annualDate));
  const delta=pivot?previous.get(pivot.dataset.annualDate)-pivot.getBoundingClientRect().left:0;
  if(Math.abs(delta)<1)return;
  const offset=Math.max(-140,Math.min(140,delta));
  annualAnimations.current=Array.from(el.querySelectorAll('.year,.months,.annualLabelGrid'),layer=>layer.animate(
   [{transform:'translateX('+offset+'px)',opacity:.80},{transform:'translateX(0)',opacity:1}],
   {duration:320,easing:'cubic-bezier(.2,.82,.22,1)'}
  ));
 },[annualSpan]);

 useEffect(()=>{setTip(null);setLocked(false);},[annualSpan]);
 function save(next,{silentUndo=false,historyKind,recordHistory=true,noticeKind}={}){
  const before=dataRef.current;next=reconcileExplorerLinks(reconcileDeskBoards(next));
  const changes=undoPatch(before,next);
  if(!persistDesk(next))return false;
  const kind=changes.length?undoLabel(before,next,changes):undefined;const recoveryId=recordHistory?recordRecovery(before,next,historyKind||kind):undefined;if(changes.length&&!silentUndo&&!pureAddition(before,next,changes))noteUndo(noticeKind||kind,changes,7000,recoveryId);if(silentUndo)setUndoEntries(entries=>entries.filter(n=>n.kind==="boardDeleted"||!n.patch.some(p=>p.key==="board"||p.key==="boards")));
  return true;
 }
 function openDocs(section){setSettingsTab(section);setSettingsOpen(false);setDocsOpen(true);}
 function backFromDocs(){setDocsOpen(false);setSettingsOpen(true);}
 function replaceDeskData(next,kind){
  if(!next)return false;
  next=reconcileExplorerLinks(reconcileDeskBoards(next));const changes=undoPatch(dataRef.current,next,{includeView:true});if(!persistDesk(next,true))return false;clearTimeout(noteTimer.current);notePending.current=null;noteDrafts.current.clear();setUndoEntries([]);storeRecovery([]);if(kind==="erased"){try{localStorage.removeItem(migrationBackupKey)}catch{}}if(changes.length)noteUndo(kind,changes);
  cancelSelection();exitDeskLayout();setData(next);setStorageError(false);setSettingsOpen(false);setDocsOpen(false);setActiveLauncherId(null);setActiveVault('default');setFolderFilter('all');setNavTrail({entries:[],index:-1});setFileTabs([]);setTab('desk');setBoardId(null);setBoardDraft(null);setCanvasEdits(null);setCanvasExit(null);setEdit(null);setReader(null);setReportOpen(false);setPassForm(null);setEditingTopic(null);setQ('');setAnnualAnchor(null);setAnnualOffset(0);setAnnualPicked(now);select(now);return true;
 }
 function eraseDesk(phrase){return replaceDeskData(freshDeskAfterConfirmation(phrase),'erased');}
 function restoreDesk(validatedData){return replaceDeskData(validatedData,'restored');}
 function settingsCategory(id,name,hex){if(categories.some(c=>c[0]!==id&&c[1].trim()===name.trim()))return false;const standard=types.find(c=>c[0]===id);if(lang==='en'&&standard&&!data.categoryOverrides?.[id]&&name.trim()===category(id)[1])name=standard[1];const next=changeCategory(data,types,id,name,hex);return next!==data&&save(next);}
 function settingsSwatch(id,name,hex){const next=changeSwatch(data,id,name,hex);return next!==data&&save(next);}
 function select(k,{keepMonth=false}={}){clearTimeout(tipTimer.current);setSelected(k);setFocusTab('day');if(!keepMonth)setMonth(k);setTip(null);setLocked(false)}
 function form(kind='task',origin=null,folder=(tab==='bank'||tab==='board')&&folderFilter!=='all'?folderFilter:null,requestedVault=null){setNoteOptions(false);setNoteMetadataOnly(false);setEntryOrigin(origin);if(kind==='board'){requestCanvasExit(()=>{if(!flushNote())return;setBoardId(null);setBoardDraft({name:'',origin,folder,vaultId:requestedVault||(tab==="board"||tab==="bank"?activeVault:"default"),fromLauncher:launcher?.id||null})});return;}if(kind==='note'||kind==='document'){createNoteFile(kind,folder,requestedVault);return;}setCtrlHeld(false);setCustom(false);setCatDraft('');setEdit({kind:'task',document:false,day:selected,name:'',body:'',cat:'',time:'',repeat:'none'})}
 function ensureFileTab(ref,replaceId=null){setFileTabs(list=>insertWorkspaceTab(list,ref,replaceId))}
 function flushNote(){clearTimeout(noteTimer.current);const p=notePending.current;if(!p)return true;const before=dataRef.current,item=before.items.find(i=>i.id===p.id);
  if(!item){const draft=noteDrafts.current.get(p.id);if(!draft){notePending.current=null;return false;}
   const candidate={...draft.item,...p.patch};draft.item=candidate;const next=materializeNoteDraft(before,candidate,draft.baseName);notePending.current=null;
   if(!next)return true;
   const ok=save({...before,items:[...before.items,next]},{silentUndo:true,recordHistory:false});
   if(!ok){notePending.current=p;return false;}
   noteDrafts.current.delete(p.id);setReader(v=>v?.id===p.id?{...v,name:next.name}:v);setFileTabs(list=>[...list]);return true;
  }
  const patch={...p.patch};if(Object.hasOwn(patch,'name'))patch.name=patch.name.trim()||item.name;notePending.current=null;const ok=save({...before,items:before.items.map(i=>i.id===p.id?{...i,...patch}:i)},{silentUndo:true,recordHistory:false});if(!ok)notePending.current=p;return ok;}
 function patchInlineNote(patch){if(!reader||reader.kind!=='note')return;const id=reader.id;if(notePending.current&&notePending.current.id!==id&&!flushNote())return;setReader(v=>v?.id===id?{...v,...patch}:v);notePending.current={id,patch:{...(notePending.current?.id===id?notePending.current.patch:{}),...patch}};clearTimeout(noteTimer.current);noteTimer.current=setTimeout(flushNote,280);}
 function createNoteFile(kind='note',folder=null,requestedVault=null){requestCanvasExit(()=>{if(!flushNote())return;const vault=requestedVault||((tab==='bank'||tab==='board')?activeVault:'default'),base=t('بدون عنوان','Untitled'),id=crypto.randomUUID(),item={id,kind:'note',document:kind==='document',name:'',body:'',day:selected||now,cat:folder?.startsWith('cat:')?folder.slice(4):'',time:'',repeat:'none',...(folder&&!folder.startsWith('cat:')?{folderId:folder}:{}),...(vault!=='default'?{vaultId:vault}:{})};noteDrafts.current.set(id,{item,baseName:base});setActiveLauncherId(null);if(vault!==activeVault)setVaultSelection(vault);setTab('bank');setBoardId(null);setReader(item);ensureFileTab({kind:'note',id},launcher?.id);setAutoFocusNote(id);})}
 function openReader(item,replaceId=null){if(item.kind!=='note'){if(!flushNote())return;openEdit(item);return;}requestCanvasExit(()=>{if(!flushNote())return;setActiveLauncherId(null);const vault=explorerVault(item);if(vault!==activeVault){setVaultSelection(vault);setFolderFilter('all')}setTab('bank');setBoardId(null);setReader(dataRef.current.items.find(i=>i.id===item.id)||noteDrafts.current.get(item.id)?.item||item);ensureFileTab({kind:'note',id:item.id},replaceId);setAutoFocusNote(null)})}
 function openEdit(item){if(item.kind==='note'){openNoteMetadata(item);return;}setNoteOptions(false);setNoteMetadataOnly(false);setEntryOrigin(null);setCtrlHeld(false);setCustom(false);setCatDraft('');setEdit(dataRef.current.items.find(i=>i.id===item.id)||item)}
 function openNoteMetadata(item){if(!flushNote())return;const live=dataRef.current.items.find(i=>i.id===item.id);if(!live)return;setNoteOptions(true);setNoteMetadataOnly(true);setEntryOrigin(null);setCustom(false);setCatDraft('');setEdit(live)}
  function addCategory(){const name=catDraft.trim();if(!name)return;const match=categories.find(c=>c[1].trim()===name);const id=match?.[0]||crypto.randomUUID();if(!match)save({...data,categories:[...(data.categories||[]),[id,name,catColor]]});setEdit({...edit,cat:id});setCustom(false);setCatDraft('')}
 function toggle(item,day){const before=dataRef.current,next=setTaskCompletion(before,item.id,day,!before.done[occurrenceKey(item.id,day)],now);if(next!==before)save(next,{noticeKind:'status'})}
 function undoPass(item,day){const passes={...data.passes};delete passes[occurrenceKey(item.id,day)];save({...data,passes});}
 function openPass(days,one,onStage){const rows=days.filter(k=>k&&k<=now).flatMap(k=>taskProgress(data.items,data.done,data.passes,k,now).rows.filter(r=>r.item.carryForward!==true&&r.status==='pending'));setPassForm({rows,initial:one&&rows.some(r=>r.key===one)?[one]:[],onStage});}
 function savePass(keys,reason){const allowed=new Set(passForm.rows.map(r=>r.key));const chosen=keys.filter(k=>allowed.has(k));if(passForm.onStage)passForm.onStage(chosen,reason);else save({...data,passes:applyPasses(data.done,data.passes,chosen,reason,new Date().toISOString())});if(passForm.group)clearTaskSelection();setPassForm(null);}
 function submit(e){e.preventDefault();if(!edit.name.trim())return;let next={...edit,name:edit.name.trim(),id:edit.id||crypto.randomUUID(),links:normalizeEntryLinks(edit.links,data.items,edit.id)};if(next.kind!=='task'||next.carryForward!==true)delete next.carryForward;else {next.repeat='none';delete next.scheduledDays;delete next.skippedDays;delete next.repeatUntil;delete next.repeatCalendar;delete next.weekdays;delete next.monthMode;delete next.monthOrdinal;}const explicit=explicitDays(next),isSeries=next.kind==="task"&&next.repeat&&next.repeat!=="none";if(!isSeries&&explicit.length){next.day=explicit[0];if(explicit.length>1)next.scheduledDays=explicit;else delete next.scheduledDays;}else if(isSeries){if(explicit.length)next.scheduledDays=explicit;else delete next.scheduledDays;}
 const before=dataRef.current,original=before.items.find(i=>i.id===next.id),removed=original&&original.scheduledDays?explicitDays(original).filter(d=>!applies(next,d)):[];const done={...before.done},passes={...before.passes};for(const day of removed){delete done[occurrenceKey(next.id,day)];delete passes[occurrenceKey(next.id,day)];}if(save({...before,done,passes,items:edit.id?before.items.map(i=>i.id===next.id?next:i):addOrScheduleEntry(before.items,next).items})){select(isCarryForward(next)?carryDate(next,done,now):selected&&applies(next,selected)?selected:next.day);if(reader?.id===next.id)setReader(next);setEdit(null)}}
 function archive(item,value=true){if(save({...data,items:data.items.map(i=>i.id===item.id?{...i,archived:value}:i)}))setEdit(null)}
 function deleteArchived(item){if(!item.archived)return;const nodes=(data.board?.nodes||[]).filter(n=>n.itemId!==item.id);const ids=new Set(nodes.map(n=>n.id));save({...data,items:data.items.filter(i=>i.id!==item.id),done:Object.fromEntries(Object.entries(data.done).filter(([id])=>!id.startsWith(item.id+'@'))),passes:Object.fromEntries(Object.entries(data.passes||{}).filter(([id])=>!id.startsWith(item.id+'@'))),board:{nodes,edges:(data.board?.edges||[]).filter(e=>ids.has(e.from)&&ids.has(e.to))}});setEdit(null)}
 function demoClear(){const ids=new Set(data.items.filter(i=>i.demo).map(i=>i.id));save({...data,items:data.items.filter(i=>!i.demo),done:Object.fromEntries(Object.entries(data.done).filter(([id])=>!ids.has(id.split('@')[0]))),passes:Object.fromEntries(Object.entries(data.passes||{}).filter(([id])=>!ids.has(id.split('@')[0])))});}
 function dismissTipSoon(){if(!locked)setTip(null);}
 function show(e,k,pin=false,editTip=false){
  if(!k||settingsOpen||layoutPhase||selectMode||ctrlHeld||(!pin&&data.hideAnnualHover===true)||(!pin&&locked)||(!pin&&e.type==='pointerenter'&&e.pointerType!=='mouse'))return;
  clearTimeout(tipTimer.current);
  if(!pin&&tip?.k===k)return;
   const r=e.currentTarget.getBoundingClientRect(),width=Math.min(300,innerWidth-24);
  let above=r.top>=280;
  const point=e.type==='pointerenter'&&Number.isFinite(e.clientX)?Math.max(r.left,Math.min(r.right,e.clientX)):r.left+r.width/2;
  let minX=12,maxX=innerWidth-width-12; let x=Math.max(minX,Math.min(maxX,point-width/2));
  if(above&&data.dayLooks?.[k]?.icon){
   const artwork=[...(annualScroll.current?.querySelectorAll('.year .dayTagFloat .dayIcon,.annualLabelGrid .dayIcon')||[])]
    .map(icon=>icon.getBoundingClientRect()).filter(a=>a.top<r.top-4&&a.bottom>r.top-60);
   if(artwork.some(a=>a.left<x+width&&a.right>x)){
    const left=Math.min(...artwork.map(a=>a.left))-width-8;
    const right=Math.max(...artwork.map(a=>a.right))+8;
    const alternatives=[left,right].filter(v=>v>=12&&v+width<=innerWidth-12).sort((a,b)=>Math.abs(a-x)-Math.abs(b-x));
    if(alternatives.length){x=alternatives[0];if(x===left)maxX=x;else minX=x;}else above=false;
   }
  }
  const y=above?r.top-4:r.bottom+4;

  const next={k,editTip,x,y,above,minX,maxX,pointerX:point,pointerY:Number.isFinite(e.clientY)?e.clientY:r.top+r.height/2,arrow:Math.max(12,Math.min(width-12,point-x)),maxHeight:Math.max(72,Math.min(260,above?y-12:innerHeight-y-12))};
  for(const key of ['--tip-follow-x','--tip-follow-y','--tip-follow-arrow'])previewFrame.current?.style.removeProperty(key);
  setTip(next);
  if(pin)setLocked(true);
 }

 function followPreview(e){
  const node=previewFrame.current;
  if(!node||!tip||locked||selectMode||ctrlHeld||e.pointerType!=='mouse')return;
  const target=e.target.closest?.('[data-annual-date]');
  if(target?.dataset.annualDate!==tip.k)return;
  const {clientX,clientY}=e;
  const width=Math.min(300,innerWidth-24);
  const x=Math.max(tip.minX??12,Math.min(tip.maxX??innerWidth-width-12,tip.x+clientX-tip.pointerX));
  const moveY=Math.max(-12,Math.min(12,clientY-tip.pointerY));
  node.style.setProperty('--tip-follow-x',(x-tip.x)+'px');
  node.style.setProperty('--tip-follow-y',moveY+'px');
  node.style.setProperty('--tip-follow-arrow',Math.max(12,Math.min(width-12,clientX-x))+'px');
 }

 function pageYear(step){clearTimeout(tipTimer.current);clearTimeout(nextYearTimer.current);setTip(null);setLocked(false);setAnnualOffset(x=>Math.max(-20,Math.min(20,x+step)));}
 function yearArrowEnter(e,step){if(settingsOpen||data.disableAnnualHoverPage||e.pointerType!=='mouse'||nextYearHovered.current||selectMode||ctrlHeld)return;clearTimeout(nextYearTimer.current);nextYearTimer.current=setTimeout(()=>{nextYearHovered.current=true;pageYear(step)},580);}
 function yearArrowLeave(){clearTimeout(nextYearTimer.current);nextYearHovered.current=false;}
 function stopPress(){if(press.current)clearTimeout(press.current.timer);press.current=null;setDragRect(null)}
 function startSelection(){if(layoutPhase)return;clearTimeout(tipTimer.current);setTip(null);setLocked(false);setSelectMode(true);}
 function cancelSelection(){stopPress();resetMarquee();rangeAnchor.current=null;setSelectMode(false);setSelectedDays([]);setSelectedTasks([]);setBatchJump(null);setManageDays(null);setTip(null);setLocked(false);}
 function toggleSelection(k){if(layoutPhase)return;startSelection();rangeAnchor.current=k;setSelectedDays(days=>days.includes(k)?days.filter(d=>d!==k):[...days,k]);}
 function range(a,x,y){const left=Math.min(a.x,x),right=Math.max(a.x,x),top=Math.min(a.y,y),bottom=Math.max(a.y,y);
   setDragRect({left,top,width:right-left,height:bottom-top});
   const keys=a.rects.filter(([_,r])=>r.left<right+1&&r.right>left&&r.top<bottom+1&&r.bottom>top).map(([k])=>k);
   setSelectedDays([...new Set([...a.base,...keys,a.k])]);
 }
 function dayControls(k){return {'data-select-day':k,'data-batch-selected':selectedDays.includes(k)||undefined,
 onPointerDown:e=>{
  if(layoutPhase||e.button!==0)return;skipClick.current=false;if(e.pointerType==='mouse'&&(selectMode||ctrlHeld||e.ctrlKey||e.metaKey))return;stopPress();
  const target=e.currentTarget,scope=target.parentElement,{clientX:x,clientY:y,pointerId}=e;
  const a={x,y,k,target,scope,pointerId,base:[...selectedDays],active:false,immediate:selectMode||ctrlHeld||e.ctrlKey||e.metaKey};
  a.begin=()=>{if(press.current!==a||a.active)return;clearTimeout(a.timer);a.active=true;skipClick.current=true;
   a.rects=Array.from(scope.querySelectorAll('[data-select-day]'),el=>[el.dataset.selectDay,el.getBoundingClientRect()]);
   try{target.setPointerCapture(pointerId)}catch{}
   startSelection();rangeAnchor.current=k;range(a,x,y);
  };
  if(!a.immediate)a.timer=setTimeout(a.begin,380);
  press.current=a;
 },
 onPointerMove:e=>{const a=press.current;if(!a||a.pointerId!==e.pointerId)return;const {clientX:x,clientY:y}=e;
  if(!a.active&&Math.hypot(x-a.x,y-a.y)>8){if(a.immediate)a.begin();else{stopPress();return;}}
  if(a.active)range(a,x,y);
 },
 onPointerUp:stopPress,onPointerCancel:stopPress,
 onPointerLeave:()=>{if(!press.current?.active&&!press.current?.immediate)stopPress()},
 onContextMenu:e=>{if(selectMode||e.pointerType==='touch'||skipClick.current)e.preventDefault()},
 onKeyDown:e=>{if(e.key==='Enter'&&e.shiftKey){e.preventDefault();toggleSelection(k)}}
 };}
 function goToDate(k,reset=false){
  if(!k)return;
  select(k);setAnnualPicked(k);
  if(reset){setAnnualAnchor(null);setAnnualOffset(0);}
  else if(!dates.includes(k)){setAnnualAnchor(k);setAnnualOffset(0);}
 }
 function annualClick(k){setAnnualPicked(k);}
 function annualEnter(e,k){if(layoutPhase)return;if(e.pointerType==='mouse'){annualHovered.current=e.currentTarget;if(ctrlHeld||e.ctrlKey||e.metaKey){if(!selectMode)startSelection();return;}}show(e,k);}
 function annualDouble(e,k){if(layoutPhase)return;if(e.ctrlKey||e.metaKey||e.shiftKey||selectMode)return;setEditingTopic(null);annualClick(k);show(e,k,true,true);if(e.type==='keydown')requestAnimationFrame(()=>document.querySelector('.popFrame[data-pinned] .popClose')?.focus());}
 function jumpFromAnnual(k){
  select(k);
  requestAnimationFrame(()=>{
   const day=document.querySelector('.month .day[aria-pressed=true]');
   day?.focus({preventScroll:true});
   const smooth=!matchMedia('(prefers-reduced-motion: reduce)').matches;
   (day||document.querySelector('.calendar'))?.scrollIntoView({block:'center',behavior:smooth?'smooth':'instant'});
  });
 }
 function saveAnnualEntry(draft){const next=addAnnualEntry(data,draft,{newId:()=>crypto.randomUUID(),categories});if(next!==data)save(next);}
 function chooseDay(e,k,normal){if(layoutPhase)return;if(skipClick.current){skipClick.current=false;return}if(e.shiftKey&&rangeAnchor.current){const bounds=[rangeAnchor.current,k].sort();const keys=Array.from(e.currentTarget.parentElement.querySelectorAll('[data-select-day]'),el=>el.dataset.selectDay).filter(d=>d>=bounds[0]&&d<=bounds[1]);startSelection();setSelectedDays(days=>[...new Set([...days,...keys,k])]);return}if(selectMode||e.ctrlKey||e.metaKey||e.shiftKey){toggleSelection(k);return}rangeAnchor.current=k;normal();}
 function openDatePaint(){if(layoutPhase)return;if(!selectedDays.length&&selected)setSelectedDays([selected]);setBatchJump({step:'color'});startSelection();}
 function commitBatch(plan){const next=applyBatchPlan(data,selectedDays,plan,{newId:()=>crypto.randomUUID(),now,at:new Date().toISOString()});if(next!==data)save(next);if(selectedTasks.length){setSelectedDays([]);setBatchJump(null);}else cancelSelection();}
 useEffect(()=>{
  function shortcut(e){if(layoutPhase||docsOpen||settingsOpen||tab!=='desk'||selectMode||dialog.current?.open||passForm||!(e.ctrlKey||e.metaKey)||e.altKey||e.shiftKey||e.key.toLowerCase()!=='s')return;if(e.target instanceof HTMLElement&&(e.target.isContentEditable||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName)))return;e.preventDefault();if(!e.repeat)startSelection();}
  window.addEventListener('keydown',shortcut);return()=>window.removeEventListener('keydown',shortcut);
 },[tab,selectMode,passForm,settingsOpen,docsOpen,layoutPhase]);

 const tipProgress=useMemo(()=>tip?.k?taskProgress(data.items,data.done,data.passes,tip.k,now):null,[tip?.k,data.items,data.done,data.passes,now]);
 const tipItems=tipProgress?.rows||[];

 const dayItems=useMemo(()=>tab==='desk'&&selected?visibleItems.filter(i=>!i.archived&&(data.done[i.id+'@'+selected]||data.passes?.[i.id+'@'+selected]||applies(i,selected))).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99')):[],[tab,selected,visibleItems,data.done,data.passes]);
 const isDone=i=>Boolean(data.done[i.id+'@'+selected]);const passed=i=>data.passes?.[i.id+'@'+selected];const pending=dayItems.filter(i=>!isDone(i)&&!passed(i));const completed=dayItems.filter(isDone);const passedItems=dayItems.filter(i=>!isDone(i)&&passed(i));
 const query=normalize(q);const boards=deskBoards(data),savedBoard=boards.find(b=>b.id===boardId),activeBoard=savedBoard&&canvasEdits?.id===savedBoard.id?{...savedBoard,board:canvasEdits.board}:savedBoard;
 const explorerVisible=tab!=="desk",explorerSide=deskLayout.header.position==='left'?'right':deskLayout.header.position==='right'?'left':deskLayout.views.explorerSide==='auto'?(lang==='en'?'left':'right'):deskLayout.views.explorerSide;
 const vaults=deskVaults(data).map(v=>v.id==="default"?{...v,name:t("میز کار","Workspace")}:v),currentVaultData=useMemo(()=>vaultData(data,activeVault),[data,activeVault]),vaultBoards=deskBoards(currentVaultData);const parentFolder=folderFilter==='all'?null:folderFilter;const filteredNotes=currentVaultData.items.filter(i=>i.kind!=='note'||entryFolder(i)===parentFolder);
 const filteredBoards=vaultBoards.filter(b=>boardFolder(b)===parentFolder);
 const browseFolders=useMemo(()=>{if(!['bank','board'].includes(tab)||reader||launcherActive||activeBoard)return [];const root=explorerChildren(currentVaultData,categories,parentFolder);const seen=new Set();function count(id){if(seen.has(id))return 0;seen.add(id);const c=explorerChildren(currentVaultData,categories,id);return (tab==='board'?c.boards.length:c.notes.length)+c.folders.reduce((n,f)=>n+count(f.id),0)}return root.folders.filter(f=>tab!=='board'||!f.virtual).map(f=>({...f,count:count(f.id)}))},[currentVaultData,parentFolder,tab,categories,!!reader,launcherActive,!!activeBoard]);
 function dropExplorerFolder(refs,folderId){const before=dataRef.current;let next=moveExplorerItems(before,refs.filter(r=>r.kind!=='folder'),folderId);for(const r of refs.filter(r=>r.kind==='folder'))next=moveFolder(next,r.id,folderId);if(next!==before)save(next);}
 useLayoutEffect(()=>{const rects=explorerRects.current;explorerRects.current=null;if(!rects||matchMedia('(prefers-reduced-motion: reduce)').matches)return;for(const [el,before] of rects){if(!el.isConnected||!el.getClientRects().length)continue;const after=el.getBoundingClientRect();const x=before.left-after.left,y=before.top-after.top,sx=after.width?Math.max(.75,Math.min(1.3,before.width/after.width)):1;if(Math.abs(x)+Math.abs(y)+Math.abs(sx-1)>1)el.animate([{translate:x+'px '+y+'px',scale:sx+' 1',transformOrigin:'left top'},{translate:'0px 0px',scale:'1 1'}],{duration:270,easing:'cubic-bezier(.22,.75,.22,1)'})}},[explorerOpen]);
 
 function sectionHome(){if(tab==='desk'){movePage('desk');return;}if(tab==='archive'){setFolderFilter('all');movePage('archive');return;}requestCanvasExit(()=>{if(!flushNote())return;setActiveLauncherId(null);setFolderFilter('all');setReader(null);setBoardId(null)})}
 
 const bookmarks=useMemo(()=>explorerBookmarks(data,activeVault),[data,activeVault]),activeTabRef=launcherActive&&launcher?{kind:'new',id:launcher.id}:tab==='bank'&&reader?{kind:'note',id:reader.id}:tab==='board'&&activeBoard?{kind:'board',id:activeBoard.id}:null;
 let blankNumber=0;const shownTabs=fileTabs.map(r=>{if(r.kind==='new'){if(r.vault!==activeVault)return null;blankNumber++;return {...r,name:t('تب جدید','New tab')+(blankNumber>1?' '+fa(blankNumber):'')}}const item=r.kind==='note'?(data.items.find(i=>i.id===r.id&&!i.archived)||noteDrafts.current.get(r.id)?.item):boards.find(b=>b.id===r.id);return item&&explorerVault(item)===activeVault?{...r,name:(reader?.id===r.id?reader.name||item.name:item.name)||t('یادداشت جدید','New note')}:null}).filter(Boolean);
 useEffect(()=>{try{const raw=JSON.parse(localStorage.getItem('yodo-desk-open-tabs')||'[]');if(Array.isArray(raw))setFileTabs(normalizeWorkspaceTabs(raw).slice(0,40))}catch{}setTabsHydrated(true)},[]);
 useEffect(()=>{if(tabsHydrated)try{localStorage.setItem('yodo-desk-open-tabs',JSON.stringify(persistedWorkspaceTabs(fileTabs,noteDrafts.current)))}catch{}},[fileTabs,tabsHydrated]);
 function applyDeskRoute(route){const before=dataRef.current,bankNote=route.note?before.items.find(i=>i.kind==='note'&&i.id===route.note&&!i.archived):null,board=route.board?deskBoards(before).find(b=>b.id===route.board):null;const validVaults=deskVaults(before),vault=bankNote?explorerVault(bankNote):board?explorerVault(board):validVaults.some(v=>v.id===route.vault)?route.vault:'default';let folder=route.folder||'all';if(folder!=='all'&&!(folder.startsWith('cat:')?categories.some(c=>c[0]===folder.slice(4)):deskFolders(before).some(f=>f.id===folder&&explorerVault(f)===vault)))folder='all';if(!flushNote())return;setReader(bankNote||null);setBoardId(board?.id||null);setTab(route.tab);if(route.tab==='desk')select(route.day||now);setFolderFilter(folder);if(route.tab!=='desk')setVaultSelection(vault);if(route.launcher){const id=route.launcherId||crypto.randomUUID();ensureFileTab({kind:'new',id,section:route.tab,folder:folder==='all'?null:folder,vault});setActiveLauncherId(id);setLauncherFind(false)}else setActiveLauncherId(null);if(bankNote)ensureFileTab({kind:'note',id:bankNote.id});if(board)ensureFileTab({kind:'board',id:board.id});}
 const [routeReady,setRouteReady]=useState(false),routeMode=useRef('replace'),lastHash=useRef(''),routeHandler=useRef(null);
 useEffect(()=>{if(!now||!tabsHydrated||restoredFileTab.current)return;restoredFileTab.current=true;let route=parseDeskRoute(window.location.hash);if(!route&&!window.location.hash){try{route=parseDeskRoute(localStorage.getItem('yodo-desk-route')||'');if(!route){const ref=JSON.parse(localStorage.getItem('yodo-desk-active-tab')||'null');if(ref?.kind==='note')route={tab:'bank',note:ref.id,folder:'all',vault:'default'};if(ref?.kind==='board')route={tab:'board',board:ref.id,folder:'all',vault:'default'}}}catch{}}applyDeskRoute(route||{tab:'desk',folder:'all',vault:'default'});setRouteReady(true)},[now,tabsHydrated]);
 const currentHash=formatDeskRoute({tab,vault:activeVault,folder:folderFilter,note:tab==='bank'&&!launcherActive&&!noteDrafts.current.has(reader?.id)?reader?.id:undefined,board:tab==='board'&&!launcherActive?boardId:undefined,launcher:launcher?.id||false,day:tab==='desk'&&selected!==now?selected:undefined});
 useEffect(()=>{if(!routeReady)return;try{const method=routeMode.current==='replace'?'replaceState':'pushState';if(window.location.hash!==currentHash)window.history[method](null,'',currentHash);lastHash.current=currentHash;localStorage.setItem('yodo-desk-route',currentHash);routeMode.current='push'}catch{}},[routeReady,currentHash]);
 routeHandler.current=()=>{if(!routeReady||window.location.hash===lastHash.current)return;if(!flushNote()){window.history.replaceState(null,'',currentHash);return;}const hash=window.location.hash,route=parseDeskRoute(hash)||{tab:'desk',folder:'all',vault:'default'};lastHash.current=hash;if(canvasDirty){window.history.replaceState(null,'',currentHash);lastHash.current=currentHash;requestCanvasExit(()=>{routeMode.current='push';applyDeskRoute(route)});return;}routeMode.current='replace';applyDeskRoute(route)};
 useEffect(()=>{const handle=()=>routeHandler.current?.();window.addEventListener('popstate',handle);window.addEventListener('hashchange',handle);return()=>{window.removeEventListener('popstate',handle);window.removeEventListener('hashchange',handle)}},[]);
 useEffect(()=>{if(!restoredFileTab.current)return;try{if(activeTabRef||tab!=='desk'||document.querySelector('.deskFileTab[data-active]'))localStorage.setItem('yodo-desk-active-tab',JSON.stringify(activeTabRef?.kind==='new'||noteDrafts.current.has(activeTabRef?.id)?null:activeTabRef));else if(restoredFileTab.current==='ready')localStorage.setItem('yodo-desk-active-tab','null');restoredFileTab.current='ready'}catch{}},[activeTabRef?.id,activeTabRef?.kind,tab,data.items]);
 
 useEffect(()=>{const flush=e=>{if(!flushNote()){e.preventDefault();e.returnValue=''}};window.addEventListener('beforeunload',flush);return()=>window.removeEventListener('beforeunload',flush)},[]);
 function bookmarkRef(ref){const before=dataRef.current,next=toggleBookmark(before,ref);if(next!==before)save(next,{silentUndo:true,recordHistory:false})}
 function activateLauncher(ref){requestCanvasExit(()=>{if(!flushNote())return;const existing=ref?.kind==='new'?fileTabs.find(r=>r.kind==='new'&&r.id===ref.id):null;const target=existing||{kind:'new',id:crypto.randomUUID(),section:tab==='board'?'board':tab==='archive'?'archive':'bank',folder:reader?entryFolder(reader):folderFilter==='all'?null:folderFilter,vault:activeVault};if(!existing)ensureFileTab(target);setActiveLauncherId(target.id);setLauncherFind(false);setReader(null);setBoardId(null);setTab(target.section);setFolderFilter(target.folder||'all');if(target.vault!==activeVault)setVaultSelection(target.vault)})}
 function chooseLauncher(kind){if(!launcher)return;if(kind==='search'){const el=document.querySelector('.deskSearch input');if(el&&!el.closest('[inert]')){el.focus();return}setLauncherFind(true);return;}const folder=launcher.folder,vault=launcher.vault;if(kind==='board'){setBoardDraft({name:'',origin:null,folder,vaultId:vault,fromLauncher:launcher.id});return}createNoteFile(kind,folder,vault)}
 const recentTabs=useRef([]);
 useLayoutEffect(()=>{
  if(!activeTabRef)return;
  recentTabs.current=[activeTabRef,...recentTabs.current.filter(r=>r.kind!==activeTabRef.kind||r.id!==activeTabRef.id)].slice(0,40);
 },[activeTabRef?.kind,activeTabRef?.id]);
 function closeFileTab(ref){
  const isActive=activeTabRef?.id===ref.id&&activeTabRef?.kind===ref.kind,neighbor=previousWorkspaceTab(shownTabs,ref,recentTabs.current);
  const remove=()=>{if(isActive&&!flushNote())return;noteDrafts.current.delete(ref.id);setFileTabs(list=>list.filter(r=>r.id!==ref.id||r.kind!==ref.kind));if(!isActive)return;
   setReader(null);setBoardId(null);setActiveLauncherId(null);
   if(neighbor?.kind==='new'){setActiveLauncherId(neighbor.id);setLauncherFind(false);setTab(neighbor.section);setFolderFilter(neighbor.folder||'all');return}
   if(neighbor?.kind==='note'){const item=dataRef.current.items.find(i=>i.id===neighbor.id&&!i.archived)||noteDrafts.current.get(neighbor.id)?.item;if(item){setTab('bank');setReader(item);return}}if(neighbor?.kind==='board'&&deskBoards(dataRef.current).some(b=>b.id===neighbor.id)){setTab('board');setBoardId(neighbor.id);return}setFolderFilter('all')};
  if(isActive&&ref.kind==='board')requestCanvasExit(remove);else remove()}
 const noteBreadcrumb=useMemo(()=>{const names=[vaults.find(v=>v.id===activeVault)?.name||t('میز کار','Workspace')];if(!reader)return names;const fs=deskFolders(data),visited=new Set();let id=entryFolder(reader),trail=[];while(id&&!visited.has(id)){visited.add(id);if(id.startsWith('cat:')){trail.unshift(category(id.slice(4))[1]);break}const f=fs.find(x=>x.id===id);if(!f)break;trail.unshift(f.name);id=f.parentId;}return [...names,...trail]},[reader?.id,reader?.folderId,reader?.cat,data.folders,data.categories,data.categoryOverrides,activeVault,lang]);
 useEffect(()=>{if(!now||launcherActive||noteDrafts.current.has(reader?.id))return;const loc={tab,folder:folderFilter,vault:activeVault,note:tab==='bank'?reader?.id:null,board:tab==='board'?boardId:null},key=JSON.stringify(loc);if(navTarget.current===key){navTarget.current=null;return}setNavTrail(v=>{if(JSON.stringify(v.entries[v.index])===key)return v;const entries=[...v.entries.slice(0,v.index+1),loc].slice(-60);return {entries,index:entries.length-1}})},[now,tab,folderFilter,activeVault,reader?.id,boardId,launcherActive,data.items]);
 function goNoteHistory(delta){let index=navTrail.index+delta,loc;while(index>=0&&index<navTrail.entries.length){loc=navTrail.entries[index];if((!loc.note||dataRef.current.items.some(i=>i.id===loc.note&&!i.archived))&&(!loc.board||deskBoards(dataRef.current).some(b=>b.id===loc.board)))break;index+=delta}if(index<0||index>=navTrail.entries.length||!loc)return;requestCanvasExit(()=>{if(!flushNote())return;navTarget.current=JSON.stringify(loc);setNavTrail(v=>({...v,index}));setActiveLauncherId(null);setVaultSelection(loc.vault);setFolderFilter(loc.folder);setTab(loc.tab);setReader(loc.note?dataRef.current.items.find(i=>i.id===loc.note):null);setBoardId(loc.board||null);if(loc.note)ensureFileTab({kind:'note',id:loc.note});if(loc.board)ensureFileTab({kind:'board',id:loc.board})})}
 function setVaultSelection(id){setActiveVault(id);try{localStorage.setItem('yodo-desk-active-vault',id)}catch{}}
 function switchVault(id){if(id===activeVault)return;requestCanvasExit(()=>{if(!flushNote())return;setActiveLauncherId(null);setVaultSelection(id);setFolderFilter('all');setReader(null);setBoardId(null);setExplorerRequest(null)})}
 function addVault(name){requestCanvasExit(()=>{if(!flushNote())return;const id=crypto.randomUUID(),before=dataRef.current,next=createVault(before,id,name);if(next!==before&&save(next)){setVaultSelection(id);setFolderFilter('all');setReader(null);setBoardId(null)}})}
 function updateVault(id,name){const before=dataRef.current,next=renameVault(before,id,name);if(next!==before)save(next)}
 function deleteVault(id){requestCanvasExit(()=>{const before=dataRef.current,next=removeVault(before,id);if(next!==before&&save(next)&&activeVault===id){setVaultSelection('default');setFolderFilter('all');setReader(null);setBoardId(null)}})}
 useEffect(()=>{if(now&&activeVault!=='default'&&!vaults.some(v=>v.id===activeVault)){setVaultSelection('default');setFolderFilter('all')}},[now,data.vaults,activeVault]);
 function toggleExplorer(){if(smallExplorer){setMobileExplorerOpen(v=>!v);return}explorerRects.current=matchMedia('(prefers-reduced-motion: reduce)').matches?null:new Map([...document.querySelectorAll('.workspace :is(.knowledgeCard,.folderCard,.boardCard,.deskArchiveCard,.deskRecoveryRow), .deskWorkspaceTabs :is(.deskFileTab,.deskWorkspaceHome,.deskNewFileTab), .workspace .inlineNote article')].filter(el=>el.getClientRects().length).map(el=>[el,el.getBoundingClientRect()]));document.body.dataset.explorerMotion='true';clearTimeout(explorerMotionRef.current);explorerMotionRef.current=setTimeout(()=>delete document.body.dataset.explorerMotion,350);setDesktopExplorerOpen(v=>{const n=!v;try{localStorage.setItem('yodo-desk-explorer-open',String(n))}catch{}return n})}
 function filterExplorer(folder){requestCanvasExit(()=>{if(!flushNote())return;if(smallExplorer)setMobileExplorerOpen(false);setActiveLauncherId(null);setFolderFilter(folder);setReader(null);if(tab==='board')setBoardId(null);else if(tab!=='bank'){setTab('bank');setBoardId(null)}})}
 function openExplorer(ref,fromTabs=false){if(smallExplorer)setMobileExplorerOpen(false);if(ref.kind==='new'){activateLauncher(ref);return}if(ref.kind==='board'){movePage('board',ref.id,fromTabs?null:launcher?.id);return}const item=dataRef.current.items.find(i=>i.id===ref.id&&!i.archived)||(fromTabs?noteDrafts.current.get(ref.id)?.item:null);if(item)openReader(item,fromTabs?null:launcher?.id)}
 function createExplorer(kind,folder){if(smallExplorer)setMobileExplorerOpen(false);if(kind!=='board'){createNoteFile('note',folder,activeVault);return;}requestCanvasExit(()=>{if(!flushNote())return;setReader(null);setBoardId(null);setTab('board');setBoardDraft({name:'',origin:null,folder,vaultId:activeVault,fromLauncher:launcher?.id||null})})}
 function requestExplorerAction(type,kind,ids){setExplorerRequest({type,refs:ids.map(id=>({kind,id}))});}
 function archiveExplorer(ids){if(!flushNote())return;const set=new Set(ids);if(!save({...dataRef.current,items:dataRef.current.items.map(i=>set.has(i.id)&&i.kind==='note'?{...i,archived:true}:i)}))return;if(reader&&set.has(reader.id))setReader(null)}
 function deleteExplorer(refs){if(!refs.length)return;const notes=new Set(refs.filter(r=>r.kind==='note').map(r=>r.id)),removedBoards=new Set(refs.filter(r=>r.kind==='board').map(r=>r.id));const action=()=>{if(!flushNote())return;const before=dataRef.current,next={...before,items:before.items.filter(i=>!notes.has(i.id)),boards:deskBoards(before).filter(b=>!removedBoards.has(b.id)),done:Object.fromEntries(Object.entries(before.done||{}).filter(([k])=>!notes.has(k.split('@')[0]))),passes:Object.fromEntries(Object.entries(before.passes||{}).filter(([k])=>!notes.has(k.split('@')[0])))};if(!save(next,{historyKind:notes.size?'deleted':'boardDeleted',noticeKind:notes.size?'deleted':'boardDeleted'}))return;if(reader&&notes.has(reader.id))setReader(null);if(removedBoards.has(boardId)){setBoardId(null);setCanvasEdits(null)}};if(removedBoards.has(boardId))requestCanvasExit(action);else action();}
 
 const canvasDirty=useMemo(()=>!!(savedBoard&&canvasEdits?.id===savedBoard.id&&JSON.stringify(savedBoard.board)!==JSON.stringify(canvasEdits.board)),[savedBoard,canvasEdits]);
 useEffect(()=>{if(!canvasDirty)return;const protect=e=>{e.preventDefault();e.returnValue=''};window.addEventListener('beforeunload',protect);return()=>window.removeEventListener('beforeunload',protect)},[canvasDirty]);
 function requestCanvasExit(action){if(canvasDirty){setCanvasExit(()=>action);return false;}setCanvasEdits(null);action();return true;}
 function resolveCanvasExit(commit){if(!canvasExit)return;if(commit&&canvasDirty){const previous=savedBoard.board,next=canvasEdits.board;const nodes=new Set(next.nodes.map(n=>n.id)),edges=new Set(next.edges.map(e=>e.id));const deleted=previous.nodes.some(n=>!nodes.has(n.id))||previous.edges.some(e=>!edges.has(e.id));if(!save(updateDeskBoard(dataRef.current,savedBoard.id,{board:next}),{recordHistory:deleted,historyKind:deleted?'boardDeleted':undefined,noticeKind:deleted?'boardDeleted':'boardSaved'}))return;}const action=canvasExit;setCanvasExit(null);setCanvasEdits(null);action();}
 useViewMotion(deskView,!routeReady?null:launcherActive?'launcher-'+launcher.id:tab==='board'?'board-'+(boardId||'list')+'-'+folderFilter+'-'+activeVault:tab==='bank'?'bank-'+(reader?.id||folderFilter)+'-'+activeVault:tab,':scope > section.panel, :scope > .columns, :scope > .deskCanvas, :scope > .knowledgeBank, :scope > .boardLibrary, :scope > .noteInlineReader, :scope > .inlineNote, :scope > .deskNewTabLanding, :scope > .deskArchive',220);
 useViewMotion(focusDate,focusTab,':scope > [role=tabpanel]',135);
 const view=useMemo(()=>now&&routeReady&&tab==='desk'?annualWeekView(annualAnchor||now,annualOffset,annualSpan,lang):{dates:[],chart:[],start:null,end:null,isFull:true},[now,routeReady,tab,annualAnchor,annualOffset,annualSpan,lang]);
 const {dates,start:firstAnnual,end:nextAnnual,isFull}=view;const chart=routeReady&&tab==='desk'&&annualVisible?view.chart:noDates;
 const weekCount=chart.length/7;const bandInfo=useMemo(()=>annualBands(chart,data.dayLooks,now),[chart,data.dayLooks,now]);const dateColumns=`repeat(${weekCount||53}, ${annualTileWidth}px)`;
 const progressIndex=useMemo(()=>progressByDay(data.items,data.done,data.passes,chart,now),[chart,data.items,data.done,data.passes,now]);
 const firstIndex=chart.findIndex(Boolean),lastIndex=chart.findLastIndex(Boolean);const prevAnnual=firstAnnual?add(firstAnnual,-1):null;
 const monthDates=useMemo(()=>routeReady&&tab==='desk'&&deskLayout.visible.calendar&&month?monthGrid(month,lang):[],[routeReady,tab,deskLayout.visible.calendar,month,lang]);
 const monthEntries=useMemo(()=>entriesByDay(data.items,data.done,data.passes,monthDates,now),[monthDates,data.items,data.done,data.passes,now]);
 const linkedNotes=useMemo(()=>{
  const notes=new Set(),linked=new Set();
  for(const item of data.items)if(item.kind==='note'&&!item.archived){
   notes.add(item.id);for(const id of item.links||[])linked.add(id);
  }
  for(const item of data.items)if(item.links?.some(id=>notes.has(id)))linked.add(item.id);
  return linked;
 },[data.items]);
 const monthBandInfo=useMemo(()=>calendarBands(monthDates,data.dayLooks,now),[monthDates,data.dayLooks,now]);const period=month?parts(month):null;const hasDemo=data.items.some(i=>i.demo);
 useDatePageMotion(deskView,period?period.year+'-'+period.month:'',month,'.monthShell');
 useDatePageMotion(deskView,(annualAnchor||now)+'|'+annualOffset,firstAnnual,'.chartInner');
 const showYearTitles=data.hideYearTitles!==true,showMonthTitles=data.hideMonthTitles!==true,showChecklist=data.hideAnnualChecklist!==true;
 const headDay=selected?parts(selected):null;const headPeriod=tab==='desk'?period:(headDay||period);const headDaySeparate=headDay&&headPeriod&&(headDay.month!==headPeriod.month||headDay.year!==headPeriod.year);
 const close=()=>{setNoteOptions(false);setNoteMetadataOnly(false);setEdit(null)};
 const selectedRows=useMemo(()=>selectedTaskRows(data,selectedTasks,now),[data,selectedTasks,now]);
 const canComplete=selectedRows.some(r=>r.status!=='done'&&canCheckTask(r.item,r.day,data.done,now));
 const moveRows=selectedRows.filter(r=>!r.item.archived&&!isCarryForward(r.item));
 function openMove(keys,group=false){const rows=continuableTasks(dataRef.current,keys);if(rows.length)setPassForm({type:'move',rows,group});}
 function saveMove(keys,destination,mode){const allowed=new Set(passForm.rows.map(r=>r.key));if(!keys.every(k=>allowed.has(k))||!['move','continue'].includes(mode))return false;const result=(mode==='continue'?continueTasks:rescheduleTasks)(dataRef.current,keys,destination);if(result.error||!save(result.data,{noticeKind:mode==='continue'?'continued':'moved'}))return false;if(passForm.group)clearTaskSelection();setPassForm(null);return true;}
 const passRows=selectedRows.filter(r=>!isCarryForward(r.item)&&r.status==='pending'&&r.day<=now);
 function clearTaskSelection(){if(!selectedDays.length)cancelSelection();else setSelectedTasks([]);}
 function toggleTaskSelection(k){if(layoutPhase)return;startSelection();setSelectedTasks(v=>v.includes(k)?v.filter(a=>a!==k):[...v,k]);}
 function completeTasks(){const next=completeSelected(data,selectedTasks,now);if(next!==data)save(next);clearTaskSelection();}
 function passTasks(){if(passRows.length)setPassForm({rows:passRows,initial:passRows.map(r=>r.key),group:true});}
 function chooseFocusTasks(){if(layoutPhase)return;startSelection();setSelectedTasks(v=>[...new Set([...v,...pending.filter(i=>i.kind==='task').map(i=>occurrenceKey(i.id,selected))])]);}
 function row(i){const c=category(i.cat),pat=passed(i),related=linkedEntries(i,data.items).find(t=>t.kind==='note'),taskKey=i.kind==='task'?occurrenceKey(i.id,selected):null,chosen=taskKey&&selectedTasks.includes(taskKey);return <li key={i.id} data-select-task={taskKey||undefined} data-task-selected={chosen||undefined} className={isDone(i)?'done':pat?'passedTask':''} onClickCapture={e=>{if(taskKey&&(selectMode||e.ctrlKey||e.metaKey)){e.preventDefault();e.stopPropagation();toggleTaskSelection(taskKey);}}} onKeyDownCapture={e=>{if(taskKey&&e.key==='Enter'&&(e.ctrlKey||e.metaKey||e.shiftKey)){e.preventDefault();e.stopPropagation();toggleTaskSelection(taskKey);}}}>{i.kind==='task'?<input aria-label={t("انجام شد: ","Completed: ")+i.name} type="checkbox" checked={isDone(i)} disabled={!canCheckTask(i,selected,data.done,now)} onChange={()=>toggle(i,selected)}/>:<span className="noteIcon" aria-hidden="true">▤</span>}<button className="itemTitle" aria-pressed={taskKey&&selectMode?!!chosen:undefined} onClick={()=>related?openReader(related):i.kind==='note'?openReader(i):openEdit(i)} title={i.name}>{related&&<span className="linkedRowIcon"><LinkGlyph/></span>}<span className="itemName">{i.name}</span>{i.body&&<small>{i.body}</small>}</button>{i.kind==='note'||related?<button type="button" className="entryEditShortcut" aria-label={t("تنظیمات ","Settings for ")+i.name} title={t("تنظیمات و ویرایش","Settings and edit")} onClick={()=>openEdit(i)}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4"/><circle cx="12" cy="12" r="7"/></svg></button>:null}{isCarryForward(i)&&!isDone(i)&&<span className="carryBadge" title={t('تا روز انجام در لیست امروز باقی می‌ماند','Stays on Today until completed')}>{t('ماندگار','Until done')}</span>}{c[0]&&<span className="tag" style={{'--tone':c[2]}}>{c[1]}</span>}{i.time&&<time dir="ltr">{i.time}</time>}{taskKey&&!i.archived&&!isCarryForward(i)&&<button type="button" className="taskMoveAction" aria-label={t('انتقال یا ادامه در تاریخ دیگر: ','Move or continue on another date: ')+i.name} title={t('انتقال یا ادامه در تاریخ دیگر','Move or continue on another date')} onClick={()=>openMove([taskKey])}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="5" width="13" height="15" rx="2"/><path d="M6 3v4m7-4v4M3 10h13m-4 5h9m-3-3 3 3-3 3"/></svg></button>}{pat&&!isDone(i)?<button type="button" className="passAction" aria-label={t("لغو رد موجه: ","Undo excused skip: ")+i.name} title={pat.reason} onClick={()=>undoPass(i,selected)}>{t("لغو رد","Undo skip")}</button>:i.kind==='task'&&!isCarryForward(i)&&!isDone(i)&&selected<=now&&<button type="button" className="passAction" aria-label={t("رد موجه: ","Excuse: ")+i.name} onClick={()=>openPass([selected],occurrenceKey(i.id,selected))}>{t("رد موجه","Excused")}</button>}</li>}
 function movePage(id,targetBoard=null,replaceId=null){const action=()=>{if(!flushNote())return;setActiveLauncherId(null);if(layoutPhase)exitDeskLayout();cancelSelection();setQ('');setReader(null);setTab(id);setBoardId(id==='board'?targetBoard:null);if(id==='board'&&targetBoard){const b=deskBoards(dataRef.current).find(v=>v.id===targetBoard);if(b){ensureFileTab({kind:'board',id:b.id},replaceId);const vault=explorerVault(b);if(vault!==activeVault){setVaultSelection(vault);setFolderFilter('all')}}}};return requestCanvasExit(action);}
 function openSettings(){if(layoutPhase)exitDeskLayout();cancelSelection();setReportOpen(false);setQ('');setSettingsTab('view');setSettingsOpen(true);}
 function toggleFocusMode(){if(focusMode){setFocusMode(false);return;}requestCanvasExit(()=>{if(layoutPhase)exitDeskLayout();cancelSelection();setQ('');setTab('desk');setBoardId(null);setFocusTab('day');setTip(null);setLocked(false);setReportOpen(false);setFocusMode(true)})}
 const paletteCommands=[
 {id:'desk',label:t('میز کار','Workspace'),keywords:'dashboard calendar میز کار تقویم',run:()=>movePage('desk')},
 {id:'bank',label:t('بانک دانش','Knowledge'),keywords:'notes bank یادداشت بانک دانش',run:()=>movePage('bank')},
 {id:'board',label:t('بوم','Canvas'),keywords:'canvas board بوم',run:()=>movePage('board')},
 {id:'archive',label:t('آرشیو','Archive'),keywords:'archive آرشیو',run:()=>movePage('archive')},
 {id:'today',label:t('رفتن به امروز','Go to today'),keywords:'date today تاریخ امروز',run:()=>{movePage('desk');goToDate(now,true)}},
 {id:'create-task',label:t('ثبت کار جدید','New task'),keywords:'add create task todo کار ثبت جدید',run:()=>form('task')},
 {id:'create-note',label:t('ثبت یادداشت جدید','New note'),keywords:'add note یادداشت جدید',run:()=>form('note')},
 {id:'create-document',label:t('سند جامع جدید','New document'),keywords:'add create document plan سند برنامه جدید',run:()=>form('document')},
 {id:'create-board',label:t('بوم جدید','New canvas'),keywords:'add new canvas board بوم جدید',run:()=>{movePage('board');form('board')}},
 {id:'settings',label:t('تنظیمات','Settings'),keywords:'preferences settings تنظیمات',run:openSettings},
 {id:'focus',label:focusMode?t('خروج از تمرکز','Exit focus mode'):t('تمرکز تمام‌صفحه','Full-screen focus'),keywords:'focus fullscreen تمرکز تمام صفحه',run:toggleFocusMode},
 ];
 const yesterday=now&&add(now,-1);
 const dateControls=<>
 {tab==='desk'&&<><button type="button" className="headerDateAction datePaintButton" disabled={!selected} onClick={openDatePaint}>{t("رنگ روز","Day color")}</button><button type="button" className="headerDateArrow double" aria-label={t("ماه قبل","Previous month")} title={t("ماه قبل","Previous month")} onClick={()=>goToDate(monthOffset(selected,-1))}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4 4 8l4 4m4-8-4 4 4 4"/></svg></button><button type="button" className="headerDateArrow" aria-label={t("روز قبل","Previous day")} title={t("روز قبل","Previous day")} onClick={()=>goToDate(add(selected,-1))}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M10 4 6 8l4 4"/></svg></button></>}<h1 id="calendar-month-heading" aria-live="polite"><span><SectionIcon id="calendar"/>{headPeriod?months[headPeriod.month-1]+' '+headPeriod.year.toLocaleString(lang==="en"?"en-US":"fa-IR",{useGrouping:false}):t("تقویم","Calendar")}</span>{headDay&&<small>{headDaySeparate?t("روز انتخابی: ","Selected day: "):''}{weekdays[weekday(selected)]}{t('، ',', ')}{lang==='en'&&headDaySeparate?months[headDay.month-1]+' ':''}{fa(headDay.day)}{lang==='fa'&&headDaySeparate?' '+months[headDay.month-1]:''}</small>}</h1>{tab==='desk'&&<><button type="button" className="headerDateArrow" aria-label={t("روز بعد","Next day")} title={t("روز بعد","Next day")} onClick={()=>goToDate(add(selected,1))}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 4l4 4-4 4"/></svg></button><button type="button" className="headerDateArrow double" aria-label={t("ماه بعد","Next month")} title={t("ماه بعد","Next month")} onClick={()=>goToDate(monthOffset(selected,1))}><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 4l4 4-4 4m4-8 4 4-4 4"/></svg></button><button type="button" className="headerDateAction todayAction" onClick={()=>goToDate(now,true)}>{t("امروز","Today")}<svg className="todayResetIcon" aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 7a5 5 0 1 1 .8 4M3 3v4h4"/></svg></button></>}
 </>;
 const renderWorkspaceTabs=()=><WorkspaceTabs tabs={shownTabs} active={activeTabRef} home={!launcherActive&&(tab==="desk"||tab==="archive"||(!activeTabRef&&folderFilter==="all"))} side={explorerSide} explorerOpen={explorerOpen} onToggleExplorer={toggleExplorer} onHome={sectionHome} onOpen={ref=>openExplorer(ref,true)} onClose={closeFileTab} onNew={activateLauncher}/>;
 return <DeskLocaleProvider value={locale}><DayIconsProvider icons={data.customDayIcons} onImport={(id,icon)=>{const next=addCustomDayIcon(dataRef.current,id,icon);return !!next&&save(next,{silentUndo:true,recordHistory:false})}}><LocalReminderRuntime data={data}/>
 {routeReady&&<DeskHeader libraryHeader={explorerVisible} position={deskLayout.header.position} collapsed={deskLayout.header.collapsed} phase={layoutPhase} onEdit={startDeskLayout} onToggle={()=>applyDeskLayout(changeHeaderLayout(deskLayout,'collapsed'))} editing={layoutEditing} inert={docsOpen||!routeReady} onDock={position=>{const next=setHeaderPosition(deskLayout,position);if(layoutPhase)applyDeskLayout(next);else save({...data,layout:next})}}>{(sideHeader,narrow,tablet)=><><div className="headRight"><HeaderGroup className="headerSearchGroup" sideLabel={t("جستجو","Search")} editing={layoutEditing} label={t('تغییر حالت جستجو','Toggle compact search')} value={deskLayout.header.searchCompact} onToggle={()=>applyDeskLayout(changeHeaderLayout(deskLayout,'searchCompact'))}><DeskSearch compact={!sideHeader&&(explorerVisible||deskLayout.header.searchCompact)} scope={tab} items={tab==="bank"||tab==="board"?currentVaultData.items:visibleItems} boards={tab==="bank"||tab==="board"?vaultBoards:boards} categories={categories} commands={paletteCommands} onOpen={(item,k)=>{if(k&&item.kind==="task"){movePage("desk");goToDate(k)}item.kind==="note"?openReader(item,launcher?.id):openEdit(item)}} onOpenBoard={id=>movePage("board",id,launcher?.id)} onJump={k=>{movePage("desk");goToDate(k)}}/></HeaderGroup>{<DeskLayoutControls scope={tab==='board'&&activeBoard?'canvasTools':tab} explorerSide={deskLayout.views.explorerSide} onExplorerSide={side=>applyDeskLayout(setExplorerSide(deskLayout,side))} explorerSideLocked={["left","right"].includes(deskLayout.header.position)} onView={()=>applyDeskLayout(changeDeskView(deskLayout,tab==='board'&&activeBoard?'canvasTools':tab))} onFolderView={value=>applyDeskLayout(setFolderView(deskLayout,value))} layout={deskLayout} phase={layoutPhase} onOpen={startDeskLayout} onFinish={()=>setLayoutPhase('review')} onResume={()=>setLayoutPhase('edit')} onSave={()=>exitDeskLayout(true)} onCancel={()=>exitDeskLayout()} onToggle={toggleDeskPanel}/>}<button type="button" className="headerSettings" data-side-label={t("تنظیمات","Settings")} aria-label={t("تنظیمات میز کار","Workspace settings")} onClick={()=>{if(layoutPhase)exitDeskLayout();cancelSelection();setReportOpen(false);setQ('');setSettingsTab('view');setSettingsOpen(true)}}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"/><path d="m19.4 15 .2.3 1 1.4-1.6 1.6-1.4-1-.3-.2a7 7 0 0 1-2 .9l-.2 1.8h-2.2l-.3-1.8a7 7 0 0 1-2-.9l-1.6 1.2-1.6-1.6 1.2-1.6a7 7 0 0 1-.9-2L6 12.8v-2.2l1.8-.3a7 7 0 0 1 .9-2L7.5 6.7l1.6-1.6 1.6 1.2a7 7 0 0 1 2-.9l.3-1.8h2.2l.2 1.8a7 7 0 0 1 2 .9L19 5.1l1.6 1.6-1.2 1.6a7 7 0 0 1 .9 2l1.7.3v2.2l-1.7.2a7 7 0 0 1-.9 2Z" transform="translate(-2 0)"/></svg></button></div><HeaderGroup className="headerDateGroup" muted={!deskLayout.header.dateVisible} editing={layoutEditing} label={t('تغییر نمایش تاریخ','Toggle date display')} value={deskLayout.header.dateVisible} onToggle={()=>applyDeskLayout(changeHeaderLayout(deskLayout,'dateVisible'))}>{sideHeader||tablet?<HeaderDropdown disabled={!deskLayout.header.dateVisible} label={t('تاریخ و تقویم','Date and calendar')} railLabel={headDay&&!narrow?title(selected):headDay?(lang==='en'?months[headDay.month-1].slice(0,3)+' '+fa(headDay.day):fa(headDay.day)+' '+months[headDay.month-1]):t("تاریخ","Date")} trigger={<SectionIcon id="calendar"/>}><div className="headerDateContents">{dateControls}</div></HeaderDropdown>:<div className="headDate" inert={!deskLayout.header.dateVisible||undefined}>{dateControls}</div>}</HeaderGroup><div className="headLeft"><HeaderGroup className="headerMenuGroup" editing={layoutEditing} label={t('تغییر حالت منو','Toggle compact menu')} value={deskLayout.header.menuCompact} onToggle={()=>applyDeskLayout(changeHeaderLayout(deskLayout,'menuCompact'))}>{sideHeader||narrow||deskLayout.header.menuCompact?<HeaderDropdown label={t('منو','Menu')} railLabel={tab==="desk"?t("میز کار","Workspace"):tab==="bank"?t("بانک دانش","Knowledge"):tab==="board"?t("بوم","Canvas"):t("آرشیو","Archive")} trigger={<SectionIcon id={tab}/>}>{[['desk',t("میز کار","Workspace")],['bank',t("بانک دانش","Knowledge")],['board',t("بوم","Canvas")],['archive',t("آرشیو","Archive")]].map(([id,t])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>{if(id===tab){if(launcherActive||reader||activeBoard||folderFilter!=='all'){sectionHome()}return;}movePage(id)}}><SectionIcon id={id}/>{t}</button>)}</HeaderDropdown>:<TabFrame as="nav" active={tab} aria-label={t("بخش‌ها","Sections")}>{[['desk',t("میز کار","Workspace")],['bank',t("بانک دانش","Knowledge")],['board',t("بوم","Canvas")],['archive',t("آرشیو","Archive")]].map(([id,t])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>{if(id===tab){if(launcherActive||reader||activeBoard||folderFilter!=='all'){sectionHome()}return;}movePage(id)}}><SectionIcon id={id}/>{t}</button>)}</TabFrame>}</HeaderGroup>{tab!=='archive'&&<CreateMenu mode={tab} label={tab==='board'?t("بوم جدید","New canvas"):tab==='bank'?t("یادداشت جدید","New note"):t("ثبت جدید","New entry")} primary disabled={!selected&&tab!=='board'} onChoose={form}/>}{tab==='archive'&&<span className="headerCreateSpacer" aria-hidden="true"/>}</div>{explorerVisible&&!sideHeader&&renderWorkspaceTabs()}</>}</DeskHeader>}
 {explorerVisible&&["left","right"].includes(deskLayout.header.position)&&renderWorkspaceTabs()}
 <main ref={deskView} data-route-loading={!routeReady||undefined} inert={!routeReady||docsOpen||(layoutEditing&&tab!=="desk")||undefined} className="shell workspace" data-explorer-side={explorerVisible?explorerSide:undefined} data-explorer-open={explorerVisible&&explorerOpen||undefined} data-reader-page={tab==="bank"&&!!reader||undefined} data-content-view={deskLayout.views?.[tab]} data-folder-view={deskLayout.views?.folderCards} data-canvas-tools={deskLayout.views?.canvasTools} data-canvas-fit={tab==='board'&&!!activeBoard||undefined} data-bank-fit={tab==='bank'||undefined} data-desk-fit={tab==="desk" || undefined} data-side={deskLayout.side} data-layout-phase={layoutPhase||undefined} data-annual={deskLayout.annual} data-only-annual={!sideCount||undefined} data-no-annual={!annualVisible||undefined} data-selection={(selectMode||ctrlHeld)||undefined}>
 {storageError&&<div role="alert" className="warning deskStorageWarning">
 {storageError==='invalid'?<>{t('دادهٔ ذخیره‌شده خوانده نشد. ذخیرهٔ عادی متوقف است. پیش از بازیابی پشتیبان، نسخهٔ خام را بگیر.','Cannot read the saved workspace. Saving is paused. Download the original before restoring a backup.')}
 <button type="button" onClick={downloadUnreadableDesk}>{t('دریافت نسخهٔ خام','Download original')}</button>
 <button type="button" onClick={()=>{setSettingsTab('data');setSettingsOpen(true)}}>{t('بازیابی پشتیبان','Restore backup')}</button></>:
 storageError==='schema'?t('تغییرات با قالب پشتیبان سازگار نیست و ذخیره نشد. متن خود را کپی کن.','Changes could not be saved in the backup format. Copy your draft before leaving.'):
 storageError==='stale'?t('نسخهٔ مرورگر تغییر کرده است. تغییرات ذخیره نشد. متن یا پیش‌نویس خود را کپی کن و صفحه را تازه کن.','Another window changed this workspace. Changes were not saved. Copy your draft before reloading.'):
 t('ذخیره در مرورگر انجام نشد. فضای ذخیره‌سازی و مجوز مرورگر را بررسی کن.','Could not save. Check browser storage and permissions.')}
 </div>}
 {launcherActive&&launcher?<NewTabLanding onChoose={chooseLauncher}>{launcherFind&&<DeskSearch scope={tab} items={currentVaultData.items} boards={vaultBoards} categories={categories} onOpen={item=>{item.kind==='note'?openReader(item,launcher?.id):openEdit(item)}} onOpenBoard={id=>movePage('board',id,launcher?.id)}/>}</NewTabLanding>:tab==='bank'?(reader?<InlineNote key={reader.id} item={reader} items={data.items} onPatch={patchInlineNote} onFlush={flushNote} breadcrumb={noteBreadcrumb} onBack={()=>goNoteHistory(-1)} onForward={()=>goNoteHistory(1)} canGoBack={navTrail.index>0} canGoForward={navTrail.index<navTrail.entries.length-1} onOpen={openReader} onSettings={noteDrafts.current.has(reader.id)?undefined:openNoteMetadata} bookmarked={bookmarks.some(r=>r.kind==='note'&&r.id===reader.id)} onBookmark={noteDrafts.current.has(reader.id)?undefined:()=>bookmarkRef({kind:'note',id:reader.id})} autoFocus={autoFocusNote===reader.id}/>:<KnowledgeBank folders={browseFolders} onFolder={filterExplorer} folderFilter={folderFilter} onFolderDrop={dropExplorerFolder} items={filteredNotes} categories={categories} onOpen={openReader} onNew={form} onBulkArchive={ids=>requestExplorerAction('archive','note',ids)} onBulkDelete={ids=>requestExplorerAction('delete','note',ids)} onBulkMove={ids=>requestExplorerAction('move','note',ids)}/>):tab==='board'?(activeBoard?<Canvas key={activeBoard.id} items={data.items} board={activeBoard.board} boardName={activeBoard.name} onBack={()=>requestCanvasExit(()=>setBoardId(null))} onRename={()=>setBoardDraft(activeBoard)} onChange={board=>setCanvasEdits({id:activeBoard.id,board})} onOpenItem={openReader} category={category}/>:<BoardLibrary onCreate={()=>form('board')} folders={browseFolders} onFolder={filterExplorer} folderFilter={folderFilter} onFolderDrop={dropExplorerFolder} boards={filteredBoards} onOpen={id=>movePage("board",id)} onRename={setBoardDraft} onBulkDelete={ids=>requestExplorerAction("delete","board",ids)} onBulkMove={ids=>requestExplorerAction("move","board",ids)}/>):tab!=='desk'?<DeskArchive data={data} recovery={recovery} onOpen={openEdit} onRestore={applyRecovery} onClearDemo={demoClear} hasDemo={hasDemo}/>:<><div className="columns" data-layout-hidden={!sideCount||undefined} data-layout-single={sideCount===1||undefined}>
 <section className="panel calendar" data-layout-panel="calendar" data-layout-hidden={!deskLayout.visible.calendar||undefined} aria-labelledby="calendar-month-heading">{layoutEditing&&<DeskLayoutGrip item="calendar" onMove={moveDeskLayout} onHide={toggleDeskPanel} layout={deskLayout} onPreview={applyDeskLayout} onGestureCommit={pushLayoutUndo}/>} 
 <div className="weekdays">{weekOrder.map(i=>weekdays[i]).map(x=><span key={x}>{lang==="en"?x.slice(0,3):x}</span>)}</div>
 <div className="monthShell"><div className="month">{monthDates.map(k=>{const p=parts(k), look=data.dayLooks?.[k], entries=monthEntries[k],fullDate=title(k);
 const label=k===now?t('امروز','Today'):k===yesterday?t('دیروز','Yesterday'):'';
 return <button key={k} title={label?label+' · '+fullDate:fullDate} className={'day '+(k<now?'past ':'')+(p.month!==period.month?'outside':'')} style={dayStyle(look)} data-highlight={dayStyle(look)?look.mode:undefined} aria-label={(label?label+' · ':'')+fullDate+(entries.length?t("، ",", ")+fa(entries.length)+t(" مورد",entries.length===1?" item":" items"):'')+(dayCaption(look)?t("، ",", ")+dayCaption(look):'')} aria-pressed={k===selected} aria-current={k===now?'date':undefined} {...dayControls(k)} onClick={e=>chooseDay(e,k,()=>select(k,{keepMonth:true}))}><span className="dayNum">{fa(p.day)}{entries.some(i=>i.kind==='note'||linkedNotes.has(i.id))&&<span className="dayLinkIcon" title={t("یادداشت یا سند پیوندشده","Linked note or document")}><LinkGlyph/></span>}</span>{showMonthTitles&&!monthBandInfo.covered.has(k)&&dayCaption(look)&&<span className="dayTag dayTagFloat" aria-hidden="true"><DayLabel icon={look?.icon}>{dayCaption(look)}</DayLabel></span>}{entries.slice(0,2).map(i=><span className="chip" key={i.id} style={{'--tone':category(i.cat)[2]}}>{i.name}</span>)}{entries.length>2&&<span className="more">+{fa(entries.length-2)}</span>}{entries.length>0&&<span className="dayCompactCount" aria-hidden="true">{fa(entries.length)}</span>}</button>})}<DateFrame kind="month" target={selected} version={month}/></div>{showMonthTitles&&<DayTitleBands className="calendarLabelGrid" bands={monthBandInfo.bands.map(b=>({...b,label:dayCaption(data.dayLooks?.[b.key])||b.label}))}/>}</div></section>
 <section className="panel focus" data-layout-panel="focus" data-layout-hidden={!deskLayout.visible.focus||undefined} ref={focusDate} data-view={focusTab}>{layoutEditing&&<DeskLayoutGrip item="focus" onMove={moveDeskLayout} onHide={toggleDeskPanel} layout={deskLayout} onPreview={applyDeskLayout} onGestureCommit={pushLayoutUndo}/>} 
 <TabFrame className="focusTabBar" active={focusTab} role="tablist" aria-label={t("برنامهٔ روز و فعالیت‌های ثبت‌شده","Day plan and saved activities")}>{[['day',selected===now?t("تمرکز امروز","Today’s focus"):t("برنامه روز","Day plan")],['catalog',t("فعالیت‌های ثبت‌شده","Saved activities")]].map(([id,label])=><button type="button" key={id} role="tab" id={'focus-tab-'+id} aria-controls={'focus-panel-'+id} aria-selected={focusTab===id} tabIndex={focusTab===id?0:-1} onClick={()=>setFocusTab(id)} onKeyDown={e=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;e.preventDefault();const next=e.key==='Home'?'day':e.key==='End'?'catalog':id==='day'?'catalog':'day';setFocusTab(next);document.getElementById('focus-tab-'+next)?.focus();}}><SectionIcon id={id}/>{label}</button>)}</TabFrame>
 {focusTab==='catalog'?<div className="focusCatalog" role="tabpanel" id="focus-panel-catalog" aria-labelledby="focus-tab-catalog"><AnnualManager data={data} days={[]} categories={categories} onSave={save} catalog/></div>:<div role="tabpanel" id="focus-panel-day" aria-labelledby="focus-tab-day"><div className="panelHead"><div><h2 className="srOnly">{selected===now?t("تمرکز امروز","Today’s focus"):t("برنامه روز","Day plan")}</h2><p>{selected&&title(selected)}{data.dayCategories?.[selected]&&<> · <span className="tag" style={{'--tone':category(data.dayCategories[selected])[2]}}>{category(data.dayCategories[selected])[1]}</span></>}</p></div><div className="controls">{selected&&selected<=now&&pending.some(i=>i.kind==='task'&&!isCarryForward(i))&&<button type="button" className="passAction focusPassGroup" onClick={()=>openPass([selected])}>{t("رد گروهی","Excuse group")}</button>}{pending.some(i=>i.kind==='task')&&<button type="button" className="focusSelect" onClick={chooseFocusTasks}>{t("انتخاب کارها","Select tasks")}</button>}<CreateMenu label={t("افزودن","Add")} onChoose={form}/></div></div><FocusOverflow resetKey={selected}><ul className="list">{pending.map(row)}</ul>{!pending.length&&<p className="placeholder">{t("برای این روز کاری در صف نیست","No tasks pending for this day")}</p>}{!!completed.length&&<details className="doneBox"><summary>{t("انجام‌شده‌ها","Completed")} ({fa(completed.length)})</summary><ul className="list">{completed.map(row)}</ul></details>}{!!passedItems.length&&<details className="doneBox"><summary>{t("رد موجه","Excused")} ({fa(passedItems.length)})</summary><ul className="list">{passedItems.map(row)}</ul></details>}</FocusOverflow></div>}</section></div>
 <section className="panel history" data-layout-panel="annual" data-layout-hidden={!annualVisible||undefined} aria-label={t("فعالیت سالانه","Annual activity")}>{layoutEditing&&<DeskLayoutGrip item="annual" onMove={moveDeskLayout} onHide={toggleDeskPanel} layout={deskLayout} onPreview={applyDeskLayout} onGestureCommit={pushLayoutUndo}/>} <div className="panelHead"><div><h2 className="yearSectionTitle"><SectionIcon id="annual"/>{t("فعالیت سالانه","Annual activity")}</h2><p>{(annualAnchor||annualOffset||!isFull)&&firstAnnual?(t("از ","From ")+title(firstAnnual)+t(" تا "," to ")+title(add(nextAnnual,-1))):t("۳ ماه گذشته · ۹ ماه آینده","3 months past · 9 months ahead")}</p></div><div className="historyActions"><button type="button" aria-expanded={reportOpen} onClick={()=>setReportOpen(x=>!x)}>{t("گزارش فعالیت","Activity report")}</button>{(annualAnchor||annualOffset!==0)&&<div className="controls annualBack"><button type="button" onClick={()=>{setAnnualAnchor(null);setAnnualOffset(0);setTip(null);setLocked(false)}}>{t("بازهٔ امروز","Current range")}</button></div>}<button type="button" aria-pressed={selectMode} aria-keyshortcuts="Control+s Meta+s" title={t("میان‌بر: Ctrl+S","Shortcut: Ctrl+S")} onClick={()=>selectMode?cancelSelection():startSelection()}>{selectMode?t("خروج از انتخاب","Exit selection"):t("انتخاب چند روز","Select days")}</button><DisplaySettings calendar={showMonthTitles} annual={showYearTitles} checklist={showChecklist} onChecklist={enabled=>save({...data,hideAnnualChecklist:!enabled})} onCalendar={enabled=>save({...data,hideMonthTitles:!enabled})} onAnnual={enabled=>save({...data,hideYearTitles:!enabled})}/><CategoryLegend categories={categories}/></div></div>
 <div className="chartScroll" ref={annualScroll} onScroll={()=>{clearTimeout(tipTimer.current);if(!locked)setTip(null)}}><div className="chartInner" style={{'--weeks':weekCount||53,'--date-columns':dateColumns}}><div className="yearWeekdays" aria-hidden="true">{weekOrder.map(i=>weekdays[i]).map(d=><span key={d}>{lang==="en"?d.slice(0,3):d}</span>)}</div><div className="months">{Array.from({length:chart.length/7},(_,i)=>{const block=chart.slice(i*7,i*7+7);const k=block.find(x=>x&&parts(x).day===1);return <span key={i}>{k?months[parts(k).month-1]:''}</span>})}</div>
 <div className="year" onPointerMove={followPreview} onPointerLeave={dismissTipSoon}>{chart.map((k,i)=>{if(!k&&prevAnnual&&i===0)return <button type="button" className="yearPageShortcut yearPageArrow yearPageBack" key="annual-prev-arrow" disabled={annualOffset<=-20} aria-label={t("بازهٔ قبل","Previous range")} title={t("بازهٔ قبل","Previous range")} onPointerEnter={e=>yearArrowEnter(e,-1)} onPointerLeave={yearArrowLeave} onPointerDown={()=>clearTimeout(nextYearTimer.current)} onClick={()=>{nextYearHovered.current=true;pageYear(-1)}}>←</button>;if(!k&&prevAnnual&&i>0&&i<firstIndex){const day=add(firstAnnual,i-firstIndex);return <button type="button" className="yearPageShortcut yearPageDate yearPagePrevDate" key={'annual-prev-'+day} disabled={annualOffset<=-20} aria-label={t("روز بازهٔ قبل: ","Previous range day: ")+title(day)} title={title(day)} onClick={()=>{select(day);pageYear(-1)}}>{fa(parts(day).day)}</button>;}if(!k&&nextAnnual&&i>lastIndex&&i<chart.length-1){const day=add(nextAnnual,i-lastIndex-1);return <button type="button" className="yearPageShortcut yearPageDate" key={'annual-next-'+day} disabled={annualOffset>=20} aria-label={t("روز بازهٔ بعد: ","Next range day: ")+title(day)} title={title(day)} onClick={()=>{select(day);pageYear(1)}}>{fa(parts(day).day)}</button>;}if(!k&&nextAnnual&&i===chart.length-1)return <button type="button" className="yearPageShortcut yearPageArrow" key="annual-next-arrow" disabled={annualOffset>=20} aria-label={t("بازهٔ بعد","Next range")} title={t("بازهٔ بعد","Next range")} onPointerEnter={e=>yearArrowEnter(e,1)} onPointerLeave={yearArrowLeave} onPointerDown={()=>clearTimeout(nextYearTimer.current)} onClick={()=>{nextYearHovered.current=true;pageYear(1)}}>→</button>;if(!k)return <span key={i}/>;const look=data.dayLooks?.[k];const progress=progressIndex[k],controls=dayControls(k),checklist=showChecklist?annualChecklistStatus(k,now,progress):null;const caption=showYearTitles&&!bandInfo.covered.has(k)?dayCaption(look):'';const priorityTag=k===annualPicked||k===now;const crowded=caption&&[-14,-7,7,14].some(n=>dayStyle(data.dayLooks?.[chart[i+n]]));return <button key={k} data-annual-date={k} data-checklist={checklist||undefined} aria-label={title(k)+(checklist?t("، ",", ")+({done:t("همه کارها انجام شده","All tasks completed"),missed:t("کار انجام‌نشده","Incomplete tasks"),pass:t("رد موجه ثبت شده","Excused skip recorded")})[checklist]:'')+t("، ",", ")+fa(progress.completed)+t(" از "," of ")+fa(progress.total)+t(" انجام شده"," completed")+(progress.passed?t("، ",", ")+fa(progress.passed)+t(" رد موجه"," excused"):'')+(dayCaption(look)?t("، ",", ")+dayCaption(look):'')} style={dayStyle(look)} data-highlight={dayStyle(look)?look.mode:undefined} className={'mark '+(k<now?'past ':k===now?'isToday ':'future ')+(k===annualPicked?'picked':'')} aria-pressed={k===annualPicked} aria-keyshortcuts="Alt+Enter" aria-current={k===now?'date':undefined} onPointerEnter={e=>annualEnter(e,k)} onFocus={e=>{if(e.currentTarget.matches(':focus-visible'))show(e,k)}} onBlur={dismissTipSoon} {...controls} onPointerLeave={e=>{annualHovered.current=null;controls.onPointerLeave(e);dismissTipSoon()}} onKeyDown={e=>{if(e.altKey&&e.key==='Enter'){e.preventDefault();annualDouble(e,k);}else controls.onKeyDown(e);}} onClick={e=>chooseDay(e,k,()=>annualClick(k))} onDoubleClick={e=>annualDouble(e,k)} >{caption&&<span className={'dayTag dayTagFloat'+(priorityTag?'':' yearSingleTag')} data-compact={!!crowded&&!priorityTag||undefined} aria-hidden="true"><DayLabel icon={look?.icon}>{caption}</DayLabel></span>}{checklist&&<ChecklistGlyph state={checklist}/>}{progress.total>0&&<><span className="activityDots" aria-hidden="true">{progress.rows.slice(0,5).map(r=><i data-status={r.status} style={{'--dot':category(r.item.cat)[2]}} key={r.key}/>)}</span>{progress.total>5&&<span className="activityExtra" aria-hidden="true" dir="ltr">+{fa(progress.total-5)}</span>}</>}</button>})}<DateFrame kind="year" target={annualPicked} version={(annualAnchor||now)+"|"+annualOffset+"|"+annualSpan}/></div>{showYearTitles&&<DayTitleBands className="annualLabelGrid" bands={bandInfo.bands.map(b=>({...b,label:dayCaption(data.dayLooks?.[b.key])||b.label}))}/>}</div></div></section>{reportOpen&&<AnnualReport categories={categories} dates={dates.filter(Boolean)} now={now} items={data.items} done={data.done} passes={data.passes} onJump={k=>{select(k);setReportOpen(false)}} onClose={()=>setReportOpen(false)}/>}</>}
 </main>{routeReady&&<DeskExplorer data={currentVaultData} categories={categories} position={explorerSide} vaults={vaults} activeVault={activeVault} bookmarks={bookmarks} onBookmark={bookmarkRef} onVaultChange={switchVault} onVaultCreate={addVault} onVaultRename={updateVault} onVaultRemove={deleteVault} open={explorerOpen} onToggle={toggleExplorer} folderFilter={folderFilter} onFilter={filterExplorer} onOpen={openExplorer} onCreate={createExplorer} onChange={fn=>{const before=dataRef.current,next=fn(before);if(next!==before){save(next);if(folderFilter&&folderFilter!=="all"&&!folderFilter.startsWith("cat:")&&!deskFolders(next).some(f=>f.id===folderFilter))setFolderFilter("all")}}} onDelete={deleteExplorer} onArchive={archiveExplorer} onRenameCategory={(id,name)=>settingsCategory(id,name,category(id)[2])} request={explorerRequest} clearRequest={()=>setExplorerRequest(null)} activeRef={tab==='bank'&&reader?{kind:'note',id:reader.id}:tab==='board'&&activeBoard?{kind:'board',id:activeBoard.id}:null}/>} {layoutToast&&<div className="deskLayoutToast" role="status">{t(layoutToast,"At least one panel must stay visible")}</div>}
 {tip&&<div ref={previewFrame} className="popFrame" data-pinned={locked||undefined} data-above={tip.above||undefined} style={{left:tip.x,top:tip.y,'--tip-arrow':tip.arrow+'px','--tip-max':tip.maxHeight+'px'}} onPointerEnter={()=>{clearTimeout(tipTimer.current);clearTimeout(nextYearTimer.current)}} onPointerLeave={dismissTipSoon} onFocusCapture={()=>clearTimeout(tipTimer.current)} onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))dismissTipSoon()}} dir={dir}><aside className="pop panel" role={locked?'dialog':'tooltip'} aria-label={locked?t("جزئیات روز: ","Day details: ")+title(tip.k):undefined} data-empty={!tipItems.length||undefined}><div className="panelHead"><div><strong>{title(tip.k)}</strong>{dayCaption(data.dayLooks?.[tip.k])&&<small className="popDayLabel popTopicLabel"><DayLabel icon={data.dayLooks[tip.k].icon}>{dayCaption(data.dayLooks[tip.k])}</DayLabel></small>}{data.dayCategories?.[tip.k]&&<small className="popDayLabel">{category(data.dayCategories[tip.k])[1]}</small>}</div><div className="popMetrics">{tipProgress?.total>0&&<div className="popProgress" aria-label={fa(tipProgress.completed)+t(" از "," of ")+fa(tipProgress.total)+t(" انجام شده"," completed")}><b dir="ltr">{fa(tipProgress.completed)}/{fa(tipProgress.total)}</b>{tipProgress.badge&&<span className={'activityCheck '+tipProgress.badge} role="img" aria-label={tipProgress.badge==='pass'?t("تعیین‌تکلیف با رد موجه","Resolved with excused skip"):t("همه انجام شدند","All completed")}>✓</span>}</div>}{locked&&dayCaption(data.dayLooks?.[tip.k])&&<button type="button" className="editDayTopic" aria-expanded={editingTopic===tip.k} aria-label={t("ویرایش تنظیمات ","Edit settings for ")+dayCaption(data.dayLooks[tip.k])} title={t("ویرایش عنوان، رنگ و آیکون","Edit title, color and icon")} onClick={()=>setEditingTopic(v=>v===tip.k?null:tip.k)}>⚙</button>}{locked&&<button type="button" className="popClose" aria-label={t("بستن جزئیات روز","Close day details")} onClick={()=>{setLocked(false);setTip(null)}}>×</button>}</div></div>{locked&&editingTopic===tip.k&&dayStyle(data.dayLooks?.[tip.k])&&<DayTopicEditor key={tip.k} look={data.dayLooks[tip.k]} palette={data.dayPalette} count={dayTopicDates(data,tip.k).length} onClose={()=>setEditingTopic(null)} onSave={(patch,scope)=>{const next=editDayTopic(data,tip.k,patch,{scope,newId:()=>crypto.randomUUID()});if(next!==data)save(next);setEditingTopic(null);}}/>}{tipItems.length?<ul>{tipItems.map(({item:i,status,pass,key})=><li key={key}><i style={{background:category(i.cat)[2]}}/><div>{i.name}{status==='pass'&&<small className="activityReason">{pass.reason}</small>}</div><span className="statusWord">{status==='done'?t("انجام‌شده","Completed"):status==='pass'?t("رد موجه","Excused"):t("در انتظار","Pending")}</span></li>)}</ul>:!locked&&<p className="annualPassiveEmpty">{t("موردی برای این روز ثبت نشده","Nothing scheduled for this day")}</p>}{locked&&<AnnualQuickEntry key={tip.k} day={tip.k} empty={!tipItems.length} categories={categories} palette={data.dayPalette} onSave={saveAnnualEntry} onJump={()=>jumpFromAnnual(tip.k)}/>}</aside></div>}

 {manageDays&&<AnnualManager data={data} days={manageDays} categories={categories} onSave={save} onClose={()=>setManageDays(null)}/>}
 {passForm?.type==='move'?<RescheduleDialog data={data} rows={passForm.rows} now={now} onSave={saveMove} onClose={()=>setPassForm(null)}/>:passForm&&<PassDialog staged={!!passForm.onStage} rows={passForm.rows} initial={passForm.initial} onSave={savePass} onClose={()=>setPassForm(null)}/>}
 {dragRect&&<div className="dateDragRect" style={dragRect} aria-hidden="true"/>}
 {selectMode&&tab==='desk'&&!q&&<BatchDock days={selectedDays} taskCount={selectedTasks.length} canComplete={canComplete} canPass={passRows.length>0} canMove={moveRows.length>0} onMoveTasks={()=>openMove(moveRows.map(r=>r.key),true)} onComplete={completeTasks} onPassTasks={passTasks} onClearTasks={clearTaskSelection} jump={batchJump} categories={categories} palette={data.dayPalette} items={data.items} blocked={!!passForm||!!edit||!!manageDays} onManage={()=>{if(selectedDays.length){setTip(null);setLocked(false);setManageDays([...selectedDays].sort());}}} onApply={commitBatch} onCancel={cancelSelection} onPass={(days,stage)=>openPass(days,undefined,stage)}/>}


 <dialog data-note-page={edit?.kind==="note"&&!noteMetadataOnly||undefined} data-note-metadata={edit?.kind==="note"&&noteMetadataOnly||undefined} data-entry-kind={edit?.kind} className={edit?.kind==='note'?'entryDialog noteDialog':'entryDialog'} ref={dialog} data-entry-origin={!!entryOrigin||undefined} style={entryOrigin?{'--entry-from-x':entryOrigin.x+'px','--entry-from-y':entryOrigin.y+'px'}:undefined} onClose={close} onCancel={close}>{edit&&<form onSubmit={submit}><div className="panelHead entryHeader">{edit.kind==="note"?<><button type="button" className="notePageBack" onClick={close}><span aria-hidden="true">{lang==="en"?"←":"→"}</span>{t("بازگشت","Back")}</button><span className="notePageKind">{noteMetadataOnly?t("تنظیمات یادداشت","Note settings"):edit.document?t("سند جامع","Document"):t("یادداشت","Note")}</span><div className="notePageHeaderActions"><button className="notePageSettings" type="button" aria-label={t("تنظیمات یادداشت","Note settings")} title={t("تنظیمات یادداشت","Note settings")} aria-expanded={noteOptions} onClick={()=>setNoteOptions(v=>!v)}><svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="1.7" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="7"/><path d="M12 3v2m0 14v2M3 12h2m14 0h2M5.6 5.6 7 7m10 10 1.4 1.4m0-12.8L17 7M7 17l-1.4 1.4"/></svg></button><button className="primary" type="submit">{noteMetadataOnly?t("تأیید","Confirm"):t("ذخیره","Save")}</button></div></>:<><div><h2>{edit.id?t("ویرایش","Edit"):t("ثبت جدید","New entry")}</h2><small>{title(edit.day)}</small></div><button type="button" aria-label={t("بستن","Close")} onClick={close}>×</button></>}</div><TabFrame className="entryTypes" active={edit.document?'document':edit.kind} role="tablist" aria-label={t("نوع مورد","Entry type")}>{[['task',t("کارهایی برای انجام","Tasks")],['note',t("یادداشت","Note")],['document',t("برنامه و سند جامع","Document and plan")]].map(([kind,label])=><button type="button" role="tab" key={kind} aria-selected={(edit.document?'document':edit.kind)===kind} disabled={isCarryForward(edit)&&!!edit.id&&kind!=='task'} onClick={()=>setEdit({...edit,kind:kind==='document'?'note':kind,document:kind==='document',repeat:'none',carryForward:kind==='task'?edit.carryForward:undefined})}><SectionIcon id={kind==='task'?'catalog':kind==='document'?'archive':'bank'}/><span>{label}</span></button>)}</TabFrame><div className="entryFormBody">{edit.kind==="note"&&<h1 className="notePageReadTitle">{edit.name}</h1>}<label className="entryTitleField"><span>{t("عنوان","Title")}</span><input aria-label={t("عنوان","Title")} autoFocus required maxLength={120} placeholder={t("عنوان کوتاه…","Short title…")} value={edit.name} onChange={e=>setEdit({...edit,name:e.target.value})}/></label><div className="entryContent" key={edit.kind+":"+(edit.id||"new")}>{edit.kind==="note"?<NoteEditor pageMode={true} value={edit.body} onChange={body=>setEdit(v=>({...v,body}))}/>:<label className="entryTaskDescription">{t("توضیحات (اختیاری)","Description (optional)")}<textarea rows={2} placeholder={t("توضیح کوتاه...","A brief description...")} value={edit.body} onChange={e=>setEdit(v=>({...v,body:e.target.value}))}/></label>}</div><div className={edit.kind==="note"?"noteMetadata":"entryMetadata"} hidden={edit.kind==="note"&&!noteOptions||undefined}>{edit.kind==="note"&&<><div className="noteMetadataHeader"><span>{t("تنظیمات یادداشت","Note settings")}</span><button type="button" onClick={()=>setNoteOptions(false)} aria-label={t("بستن","Close")}>×</button></div><div className="noteKindToggle"><button type="button" aria-pressed={!edit.document} onClick={()=>setEdit(v=>({...v,document:false}))}>{t("یادداشت","Note")}</button><button type="button" aria-pressed={!!edit.document} onClick={()=>setEdit(v=>({...v,document:true}))}>{t("سند جامع","Document")}</button></div></>}<div className="entryMetaRow"><div className="fields entryMetaFields"><label>{edit.scheduledDays?.length>1&&(!edit.repeat||edit.repeat==="none")?t("اولین تاریخ","First date"):t("تاریخ","Date")} <small>{title(edit.day)}</small><input type="date" required disabled={edit.scheduledDays?.length>1&&(!edit.repeat||edit.repeat==="none")||isCarryForward(edit)&&!!data.done[occurrenceKey(edit.id,edit.day)]} value={edit.day} onChange={e=>e.target.value&&setEdit({...edit,day:e.target.value})}/></label><label>{t("ساعت","Time")}<input type="time" value={edit.time} onChange={e=>setEdit({...edit,time:e.target.value})}/></label></div><div className="categoryFields"><label>{t("دسته‌بندی","Category")}<DeskSelect aria-label={t("دسته‌بندی","Category")} value={edit.cat||''} actionLabel={t("＋ افزودن دسته‌بندی","＋ Add category")} onAction={()=>{setCustom(true);setTimeout(()=>document.querySelector(".entryCategoryCreate input")?.focus(),0)}} onChange={e=>setEdit({...edit,cat:e.target.value})}><option value="">{t("بدون دسته‌بندی","Uncategorized")}</option>{categories.map(c=><option key={c[0]} value={c[0]} data-tone={c[2]}>{c[1]}</option>)}</DeskSelect></label></div></div>{custom&&<div className="categoryFields entryCategoryCreate"><label>{t("نام دسته","Category name")}<input maxLength={24} value={catDraft} onChange={e=>setCatDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();addCategory()}}}/></label><label>{t("رنگ","Color")}<input type="color" value={catColor} onChange={e=>setCatColor(e.target.value)}/></label><button type="button" onClick={()=>setCustom(false)}>{t("لغو","Cancel")}</button><button type="button" className="primary" onClick={addCategory} disabled={!catDraft.trim()}>{t("افزودن","Add")}</button></div>}{edit.kind==="task"&&(isCarryForward(edit)||canEnableCarry(edit,data))&&<label className="carryOption"><input type="checkbox" checked={isCarryForward(edit)} disabled={isCarryForward(edit)&&!!data.done[occurrenceKey(edit.id,edit.day)]} onChange={e=>setEdit(v=>({...v,carryForward:e.target.checked?true:undefined}))}/><span><strong>{t('تا انجام شدن','Until completed')}</strong><small>{t('تا وقتی تیک نخورد به روز بعد منتقل می‌شود، بدون تکرار.','Carries into Today until checked, without creating duplicates.')}</small></span></label>}{edit.kind==="task"&&!isCarryForward(edit)&&<details className="entrySchedule" open={edit.repeat&&edit.repeat!=="none"?true:undefined}><summary><span>{t("زمان‌بندی و تکرار","Schedule and repeat")}</span><small>{edit.repeat&&edit.repeat!=="none"?t("فعال","Enabled"):t("بدون تکرار","Does not repeat")}</small></summary><RepeatEditor item={edit} setItem={setEdit}/></details>}{!isCarryForward(edit)&&<EntryDisplayDates key={"dates:"+(edit.id||"new")} item={edit} onChange={setEdit}/>}<EntryLinks key={"links:"+(edit.id||"new")} item={edit} items={data.items} onChange={links=>setEdit(v=>({...v,links}))} onOpen={openReader}/>{edit.kind==="note"&&edit.id&&<div className="noteMetaActions"><button type="button" onClick={()=>archive(edit,!edit.archived)}>{edit.archived?t("برگرداندن","Restore"):t("بایگانی","Archive")}</button>{edit.archived&&<button type="button" onClick={()=>{if(window.confirm(t("این مورد حذف شود؟","Delete this item?")))deleteArchived(edit)}}>{t("حذف","Delete")}</button>}</div>}</div></div><div className="controls entryActions"><button className="primary" type="submit">{t("ذخیره","Save")}</button>{edit.id&&<button onClick={()=>archive(edit,!edit.archived)} type="button">{edit.archived?t("برگرداندن","Restore"):t("بایگانی","Archive")}</button>}{edit.archived&&<button type="button" onClick={()=>{if(window.confirm(t("این مورد حذف شود؟ تا چند ثانیه امکان بازگشت وجود دارد.","Delete this item? Undo is available for a few seconds.")))deleteArchived(edit)}}>{t("حذف","Delete")}</button>}</div></form>}</dialog>{reader&&tab!=="bank"&&<EntryReader full={!!reader.document} item={reader} items={data.items} onOpen={openReader} onClose={()=>setReader(null)} onEdit={edit?undefined:item=>{setReader(null);openEdit(item)}}/>}
 {settingsOpen&&<DeskSettings data={data} categories={categories} explorerOpen={explorerOpen} explorerSide={explorerSide} onExplorerToggle={toggleExplorer} onPatch={patch=>save({...data,...patch})} onCategory={settingsCategory} onSwatch={settingsSwatch} onErase={eraseDesk} onRestore={restoreDesk} displayExtras={process.env.NEXT_PUBLIC_DESK_STATIC==='1'?null:<DeskReminders/>} dataExtras={<DeskCloudSync cloud={cloud}/>} initialTab={settingsTab} onDocs={openDocs} onClose={()=>setSettingsOpen(false)}/>} {docsOpen&&<DeskDocs onBack={backFromDocs} onLanguage={language=>save({...dataRef.current,language})}/>} {boardDraft&&<BoardNameDialog key={boardDraft.id||'new'} draft={boardDraft} onClose={()=>setBoardDraft(null)} onSave={name=>{if(boardDraft.id){if(!save(updateDeskBoard(data,boardDraft.id,{name})))return;}else{const id=crypto.randomUUID();let next=createDeskBoard(dataRef.current,name,id);if(boardDraft.vaultId&&boardDraft.vaultId!=="default")next=updateDeskBoard(next,id,{vaultId:boardDraft.vaultId});if(!save(boardDraft.folder&&!boardDraft.folder.startsWith("cat:")?moveExplorerItems(next,[{kind:"board",id}],boardDraft.folder):next))return;setBoardId(id);setTab('board');setActiveLauncherId(null);ensureFileTab({kind:"board",id},boardDraft.fromLauncher);}setBoardDraft(null);}}/>}
 <button type="button" className="deskFocusExit" onClick={()=>setFocusMode(false)}>{t("خروج از تمرکز","Exit focus mode")} ×</button>
 {canvasExit&&<CanvasExitDialog onSave={()=>resolveCanvasExit(true)} onDiscard={()=>resolveCanvasExit(false)} onCancel={()=>setCanvasExit(null)}/>}<UndoToast notice={undoNotice} onUndo={applyUndo} onDismiss={dismissUndo}/>
 </DayIconsProvider></DeskLocaleProvider>;
}