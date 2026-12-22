'use client';
import {useEffect,useRef,useState} from 'react';
import {useDeskLocale} from './locale';
import {dueDeskReminders,freshReminderReceipts} from './desk-reminders.mjs';

const settingsKey='desk-reminders-device-v1', receiptsKey='desk-reminders-delivered-v1';
const settingsSignal='desk-reminders-device-changed';
const supported=()=>typeof window!=='undefined'&&window.isSecureContext&&'Notification' in window&&'serviceWorker' in navigator;
function readDevice(){
 try{const x=JSON.parse(localStorage.getItem(settingsKey)||'{}');return {local:x?.local===true,remote:x?.remote===true}}catch{return {local:false,remote:false}}
}
function saveDevice(patch){
 const next={...readDevice(),...patch};
 localStorage.setItem(settingsKey,JSON.stringify(next));
 window.dispatchEvent(new Event(settingsSignal));
 return next;
}
function readReceipts(){try{return freshReminderReceipts(JSON.parse(localStorage.getItem(receiptsKey)||'{}'))}catch{return {}}}
async function worker(){
 return navigator.serviceWorker.register('/desk-reminders-sw.js',{scope:'/'});
}
function dueConfig(){
 return fetch('/api/desk-reminders',{credentials:'same-origin',cache:'no-store'}).then(async r=>r.ok?await r.json():null).catch(()=>null);
}
async function subscriptionRequest(method,subscription){
 const r=await fetch('/api/desk-reminders',{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},cache:'no-store',body:JSON.stringify(subscription)});
 if(!r.ok)throw new Error('registration failed');
}
function decodeKey(value){
 if(typeof value!=='string'||!/^[A-Za-z0-9_-]+$/.test(value))throw new Error('invalid key');
 const decoded=atob(value.replaceAll('-','+').replaceAll('_','/').padEnd(Math.ceil(value.length/4)*4,'='));
 return Uint8Array.from(decoded,c=>c.charCodeAt(0));
}

/** Mount once in the desk root; does not prompt for notification permission. */
export function useLocalReminders(data){
 const {lang}=useDeskLocale();
 const current=useRef({data,lang});current.current={data,lang};
 useEffect(()=>{
  if(!supported())return;
  let running=false,cancelled=false;
  async function send(){
   if(running||cancelled||document.visibilityState==='hidden')return;
   const device=readDevice();
   if(!device.local||device.remote||Notification.permission!=='granted')return;
   running=true;
   try{
    const registration=await navigator.serviceWorker.getRegistration('/');
    if(!registration?.active||cancelled||!readDevice().local||readDevice().remote)return;
    const run=async()=>{
     const {data:desk,lang:language}=current.current;
     const due=dueDeskReminders(desk);
     if(!due.length||cancelled)return;
     const receipts=readReceipts(),en=language==='en';
     for(const reminder of due){
      if(receipts[reminder.tag]||cancelled||!readDevice().local||readDevice().remote)continue;
      try{
       await registration.showNotification(en?'Personal Desk':'میز کار',{
        body:en?'A scheduled task is due.':'زمان یکی از کارها رسیده است.',
        tag:reminder.tag,renotify:false,data:{kind:'desk-reminder'}
       });
       receipts[reminder.tag]=Date.now();
       localStorage.setItem(receiptsKey,JSON.stringify(freshReminderReceipts(receipts)));
      }catch{break}
     }
    };
    if(navigator.locks?.request)await navigator.locks.request(settingsKey,{ifAvailable:true},lock=>lock?run():undefined);
    else await run();
   }catch{}finally{running=false}
  }
  let timer;
  function schedule(){
   clearInterval(timer);
   const device=readDevice();
   if(document.hidden||!device.local||device.remote||Notification.permission!=='granted')return;
   void send();timer=setInterval(send,15000);
  }
  document.addEventListener('visibilitychange',schedule);
  window.addEventListener(settingsSignal,schedule);
  const changed=e=>{if(e.key===settingsKey||e.key===null)schedule()};
  window.addEventListener('storage',changed);
  schedule();
  return()=>{cancelled=true;clearInterval(timer);document.removeEventListener('visibilitychange',schedule);window.removeEventListener(settingsSignal,schedule);window.removeEventListener('storage',changed)};

 },[]);
}

/** Settings surface. Notifications are opt-in per browser, not imported with backups. */
export default function DeskReminders(){
 const {t}=useDeskLocale();
 const [canUse,setCanUse]=useState(false),[device,setDevice]=useState({local:false,remote:false}),[config,setConfig]=useState(null),[busy,setBusy]=useState(''),[status,setStatus]=useState('');
 useEffect(()=>{
  let ignore=false;
  setCanUse(supported());setDevice(readDevice());
  if(supported()&&'PushManager' in window)dueConfig().then(x=>{if(!ignore)setConfig(x)});
  return()=>{ignore=true};
 },[]);
 async function toggleLocal(){
  if(!canUse||busy)return;
  setStatus('');setBusy('local');
  try{
   if(device.local){setDevice(saveDevice({local:false}));return;}
   // Browser permission is asked only in this explicit user action.
   const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
   if(permission!=='granted'){setStatus('permission');return;}
   await worker();
   setDevice(saveDevice({local:true}));
  }catch{setStatus('failed')}finally{setBusy('')}
 }
 async function toggleRemote(){
  if(!canUse||busy||(!device.remote&&!config?.enabled))return;
  setStatus('');setBusy('remote');
  try{
   if(device.remote){
    const reg=await navigator.serviceWorker.getRegistration('/');
    const sub=await reg?.pushManager.getSubscription();
    if(sub){
     // Unsubscribe first, so this browser stops even if server-side cleanup fails.
     const endpoint=sub.endpoint;
     if(!await sub.unsubscribe())throw new Error('unsubscribe failed');
     try{await subscriptionRequest('DELETE',{endpoint})}catch{}
    }
    setDevice(saveDevice({remote:false}));return;
   }
   const permission=Notification.permission==='granted'?'granted':await Notification.requestPermission();
   if(permission!=='granted'){setStatus('permission');return;}
   await worker();const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(new Error('worker not ready')),8000))]);
   const existing=await reg.pushManager.getSubscription();
   const sub=existing||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:decodeKey(config.publicKey)});
   try{await subscriptionRequest('POST',sub.toJSON());setDevice(saveDevice({remote:true}));}
   catch(err){if(!existing)await sub.unsubscribe().catch(()=>{});throw err}
  }catch{setStatus('failed')}finally{setBusy('')}
 }
 return <section className="settingsReminders" aria-label={t('یادآورها','Reminders')}>
  <h3>{t('یادآورها','Reminders')}</h3>
  <div className="settingsActionRow"><div><strong>{t('وقتی میز کار باز است','While the desk is open')}</strong><small>{t('برای کارهای زمان‌دارِ انجام‌نشده، به وقت تهران.','For unfinished scheduled tasks, in Tehran time.')}</small></div><button type="button" disabled={!canUse||!!busy} aria-pressed={device.local} onClick={toggleLocal}>{device.local?t('خاموش کردن','Turn off'):t('فعال کردن','Enable')}</button></div>
  <div className="settingsActionRow"><div><strong>{t('وقتی میز کار بسته است','While the desk is closed')}</strong><small>{config?.enabled?t('این مرورگر برای دریافت یادآورهای سرور ثبت می‌شود.','Register this browser to receive reminders from the server.'):t('تا راه‌اندازی ارسال سرور و زمان‌بند در دسترس نیست.','Unavailable until server push and the scheduler are configured.')}</small></div><button type="button" disabled={!canUse||!!busy||(!device.remote&&!config?.enabled)} aria-pressed={device.remote} onClick={toggleRemote}>{device.remote?t('خاموش کردن','Turn off'):t('فعال کردن','Enable')}</button></div>
  {!canUse&&<p className="settingsHint">{t('اعلان در این مرورگر در دسترس نیست یا سایت باید از HTTPS باز شود.','Notifications are unavailable in this browser, or the site requires HTTPS.')}</p>}
  {status&&<p className="settingsError" role="status">{status==='permission'?t('اجازهٔ اعلان داده نشده؛ می‌توانی آن را در تنظیمات مرورگر تغییر بدهی.','Notification permission was not granted. You can change it in your browser settings.'):t('تنظیم یادآور ذخیره نشد. دوباره امتحان کن.','The reminder setting could not be saved. Try again.')}</p>}
 </section>;
}

