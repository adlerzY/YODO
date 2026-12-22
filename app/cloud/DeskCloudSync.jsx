'use client';
import {useState} from 'react';
import {useDeskLocale} from '../locale';
import {serializeDeskBackup} from '../desk-settings.mjs';
import {cloudRequest} from './desk-cloud-client.mjs';
import './desk-cloud.css';

export default function DeskCloudSync({cloud}){
 const {t,lang}=useDeskLocale(),[confirm,setConfirm]=useState(''),[backups,setBackups]=useState(null),[busy,setBusy]=useState(false),[backupError,setBackupError]=useState(false);
 if(!cloud)return null;
 const blocked=busy||['syncing','connecting'].includes(cloud.status);
 const showLink=cloud.signedIn&&(!cloud.linked||cloud.status==='conflict');
 const labels={
  ready:t('متصل','Connected'),synced:t('همگام شد','Synced'),syncing:t('در حال همگام‌سازی…','Syncing…'),
  pending:t('در انتظار ذخیره','Pending sync'),expired:t('دوباره وارد شو','Sign in again'),
  conflict:t('تغییر هم‌زمان در دستگاه دیگر؛ هیچ نسخه‌ای جایگزین نشد.','Another device changed the workspace; neither copy was overwritten.'),
  idle:t('اتصال فعال نیست','Not linked'),error:t('همگام‌سازی انجام نشد','Sync failed'),
 };
 async function signIn(e){
  e.preventDefault();const form=e.currentTarget,fields=new FormData(form);
  await cloud.signIn(fields.get('email'),fields.get('password'));
  form.reset();
 }
 async function viewBackups(){
  setBusy(true);setBackupError(false);
  try{setBackups((await cloudRequest({mode:'backups'})).backups)}catch{setBackupError(true)}
  finally{setBusy(false)}
 }
 async function downloadBackup(revision){
  setBusy(true);setBackupError(false);
  try{
   const b=await cloudRequest({mode:'backups',revision});
   const url=URL.createObjectURL(new Blob([serializeDeskBackup(b.snapshot)],{type:'application/json'}));
   const link=document.createElement('a');link.href=url;link.download=`desk-cloud-${revision}.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  }catch{setBackupError(true)}
  finally{setBusy(false)}
 }
 return <section className="deskCloudSync" aria-label={t('فضای ابری خصوصی','Private cloud sync')}>
  <div className="deskCloudHeading"><strong>{t('فضای ابری خصوصی','Private cloud sync')}</strong><span aria-live="polite">
   {cloud.configured?labels[cloud.status]:t('پیکربندی نشده','Not configured')}
  </span></div>
  {!cloud.configured&&<p>{t('همه‌چیز روی همین دستگاه ذخیره می‌شود. اتصال ابری هنوز راه‌اندازی نشده.','Everything stays on this device. Cloud sync hasn’t been set up.')}</p>}
  {cloud.configured&&!cloud.signedIn&&<form className="deskCloudLoginInline" onSubmit={signIn}>
   <label>{t('ایمیل','Email')}<input type="email" name="email" autoComplete="username" required/></label>
   <label>{t('رمز حساب','Account password')}<input type="password" name="password" autoComplete="current-password" required/></label>
   <button type="submit" disabled={blocked}>{t('ورود','Sign in')}</button>
  </form>}
  {cloud.signedIn&&<div className="deskCloudActions">
   {cloud.linked&&cloud.status!=='conflict'&&<button type="button" disabled={blocked} onClick={cloud.sync}>{t('همگام‌سازی الآن','Sync now')}</button>}
   {cloud.linked&&<button type="button" disabled={blocked} onClick={cloud.unlink}>{t('قطع همگام‌سازی این دستگاه','Unlink this device')}</button>}
   <button type="button" disabled={blocked} onClick={()=>{setBackups(null);cloud.signOut();}}>{t('خروج','Sign out')}</button>
  </div>}
  {showLink&&<div className="deskCloudLink">
   <p>{t('اتصال اختیاری است. نسخهٔ میز کار این دستگاه و نسخهٔ ابری ادغام نمی‌شوند؛ مشخص کن کدام نسخه حفظ شود. قبل از جایگزینی، پشتیبان JSON بگیر.','Linking is optional. Device and cloud copies won’t be merged; choose which to keep. Export a JSON backup before replacing anything.')}</p>
   {cloud.remote&&<small>{cloud.remote.revision?
    t(`نسخهٔ ابری: ${cloud.remote.snapshot?.items?.length??0} مورد · شمارهٔ ${cloud.remote.revision}`,`Cloud: ${cloud.remote.snapshot?.items?.length??0} entries · revision ${cloud.remote.revision}`):
    t('فضای ابری خالی است.','The cloud workspace is empty.')}</small>}
   {cloud.remote?<div className="deskCloudActions">
    <button type="button" disabled={blocked} onClick={()=>setConfirm('local')}>{t('نسخهٔ این دستگاه','Keep this device copy')}</button>
    {!!cloud.remote.revision&&<button type="button" disabled={blocked} onClick={()=>setConfirm('cloud')}>{t('نسخهٔ ابری','Keep the cloud copy')}</button>}
    </div>:<button type="button" disabled={blocked} onClick={cloud.reloadRemote}>{t('بررسی نسخهٔ ابری','Check cloud copy')}</button>}
   {confirm&&cloud.remote&&<div className="deskCloudConfirm">
    <p>{confirm==='cloud'?t('نسخهٔ ابری جایگزین داده‌های فعلی این دستگاه می‌شود.','Replace the current device data with the cloud copy?'):
     t('نسخهٔ این دستگاه به فضای ابری فرستاده می‌شود و مبنای همگام‌سازی خواهد بود.','Upload this device copy and use it as the sync baseline?')}</p>
    <div className="deskCloudActions"><button type="button" onClick={()=>setConfirm('')} disabled={blocked}>{t('انصراف','Cancel')}</button>
     <button type="button" className="primary" disabled={blocked} onClick={()=>{const way=confirm;setConfirm('');cloud.linkDevice(way)}}>{t('تأیید اتصال','Confirm linking')}</button></div>
   </div>}
  </div>}
  {cloud.signedIn&&<>
   {cloud.lastSync&&<p>{t('آخرین همگام‌سازی:','Last synced:')} {new Date(cloud.lastSync).toLocaleString(lang==='fa'?'fa-IR':'en')}</p>}
   <button type="button" disabled={blocked} onClick={viewBackups}>{t('پشتیبان‌های ابری','Cloud backups')}</button>
   {backups&&(!backups.length?<p>{t('هنوز نسخهٔ قبلی ذخیره نشده.','No earlier snapshots yet.')}</p>:<ul className="deskCloudBackups">
    {backups.map(b=><li key={b.revision}><span>{new Date(b.updatedAt).toLocaleString(lang==='fa'?'fa-IR':'en')}</span><button type="button" disabled={blocked} onClick={()=>downloadBackup(b.revision)}>{t('دریافت JSON','Download JSON')}</button></li>)}
   </ul>)}
  </>}
  {(backupError||(cloud.error&&cloud.status!=='conflict'))&&<p role="status">{cloud.error==='credentials'?t('ایمیل یا رمز پذیرفته نشد.','Email or password was not accepted.'):
    cloud.error==='session'?t('نشست منقضی شد؛ دادهٔ محلی دست‌نخورده است.','Your session expired; local data is unchanged.'):
    t('این مرحله انجام نشد. نسخهٔ محلی حفظ شده.','This step didn’t complete. Your local copy was kept.')}</p>}
 </section>;
}
