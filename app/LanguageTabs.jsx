'use client';
import TabFrame from './TabFrame';
import {useDeskLocale} from './locale';
import './desk-settings.css';
function LanguageFlag({code}){
 return code==='fa'?<svg className="settingsFlag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="5.33" fill="#239f40"/><rect y="5.33" width="24" height="5.34" fill="#fff"/><rect y="10.67" width="24" height="5.33" fill="#da292f"/><g transform="translate(7.1 5.4) scale(.18)" fill="#b78122" stroke="#a16b17" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a9 9 0 0 1 18 0Z" fill="#e0b547" strokeWidth="1"/><path d="M30 2V0m-6 4-2-3m14 3 2-3m-17 8-4-2m22 2 4-2" fill="none" strokeWidth="1.5"/><path d="M15 13c4-3 7-2 12 0l11-1c4 0 7 3 6 6l-3 5 4 3h4v2h-7l-4-4-4-5-7 2-3 6-7 1h-5v-2l6-1 2-7-4-1-5 5H5v-2l5-2 2-6" strokeWidth=".8"/><path d="M15 15c-5 3-9-1-7-5l-3-1 1-3h4l2-2 4 1 2 4-1 4Z" strokeWidth=".8"/><path d="M43 16c10 0 12-10 5-12-3-1-4 3-1 4" fill="none" strokeWidth="2"/><path d="M10 19 5 4 7 0 8 5 13 18M5 18l9-2" fill="none" strokeWidth="1.6"/><path d="M6 28h44" fill="none" strokeWidth=".8"/></g></svg>:
 <svg className="settingsFlag" viewBox="0 0 24 16" aria-hidden="true"><rect width="24" height="16" fill="#23467b"/><path d="M0 0l24 16M24 0 0 16" stroke="#fff" strokeWidth="3.3"/><path d="M0 0l24 16M24 0 0 16" stroke="#d93440" strokeWidth="1.25"/><path d="M12 0v16M0 8h24" stroke="#fff" strokeWidth="5.2"/><path d="M12 0v16M0 8h24" stroke="#d93440" strokeWidth="2.8"/></svg>;
}
export default function LanguageTabs({lang,onChange}){const {t}=useDeskLocale();return <TabFrame className="settingsLanguageTabs" active={lang} role="group" aria-label={t('زبان رابط کاربری','Interface language')}>
   <button type="button" aria-pressed={lang==='fa'} onClick={()=>lang!=='fa'&&onChange('fa')}><LanguageFlag code="fa"/><span>{t("فارسی","Persian")}</span></button>
   <button type="button" aria-pressed={lang==='en'} onClick={()=>lang!=='en'&&onChange('en')}><LanguageFlag code="en"/><span>English</span></button>
  </TabFrame>;}