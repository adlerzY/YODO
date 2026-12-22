'use client';
import {useEffect,useState} from 'react';
import {cloudRequest} from '../cloud/desk-cloud-client.mjs';
import '../cloud/desk-cloud.css';

export default function CloudLogin(){
 const [en,setEnglish]=useState(false);
 const t=(fa,english)=>en?english:fa;
 const [configured,setConfigured]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState('');
 useEffect(()=>{
  let active=true,language;
  try{language=JSON.parse(localStorage.getItem('yodo-personal-desk-v1'))?.language}catch{}
  const english=language?language==='en':navigator.language.startsWith('en');
  setEnglish(english);
  document.documentElement.lang=english?'en':'fa';
  document.documentElement.dir=english?'ltr':'rtl';
  document.title=english?'Private workspace sign-in':'ورود به میز کار خصوصی';
  cloudRequest({mode:'session'}).then(s=>{
   if(!active)return;
   if(s.signedIn)location.replace('/');
   else setConfigured(Boolean(s.configured));
  }).catch(()=>{if(active)setError('upstream')});
  return()=>{active=false};
 },[]);
 async function submit(e){
  e.preventDefault();const form=e.currentTarget,fields=new FormData(form);
  setBusy(true);setError('');
  try{
   await cloudRequest({method:'POST',body:{action:'sign-in',email:fields.get('email'),password:fields.get('password')}});
   location.replace('/');
  }catch(e){setError(e.code||'upstream');setBusy(false);form.elements.password.value='';}
 }
 return <main className="deskCloudSignin" dir={en?"ltr":"rtl"}>
  <h1>{t('ورود به میز کار خصوصی','Private workspace sign-in')}</h1>
  {configured===false?<p>{t('اتصال ابری هنوز پیکربندی نشده.','Cloud sync is not configured.')}</p>:<form onSubmit={submit}>
   <label>{t('ایمیل','Email')}<input required type="email" name="email" dir="ltr" autoComplete="username"/></label>
   <label>{t('رمز','Password')}<input required type="password" dir="ltr" name="password" autoComplete="current-password"/></label>
   <button type="submit" className="primary" disabled={!configured||busy}>{busy?t('در حال ورود…','Signing in…'):t('ورود','Sign in')}</button>
  </form>}
  {error&&<p role="status">{error==='credentials'?t('ایمیل یا رمز پذیرفته نشد.','Credentials were not accepted.'):
   error==='rateLimit'?t('کمی صبر کن و دوباره وارد شو.','Try again later.'):t('سرویس ورود موقتاً در دسترس نیست.','Sign-in is temporarily unavailable.')}</p>}
 </main>;
}
