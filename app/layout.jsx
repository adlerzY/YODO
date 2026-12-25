import './style.css';
export const viewport={themeColor:'#1e1e1e',viewportFit:'cover',interactiveWidget:'resizes-content'};
export const metadata={
 title:'YODO',description:'Tasks, notes and calendars · میز کار شخصی',
 manifest:'/icons/manifest.webmanifest',
 icons:{
  icon:[{url:'/icons/desk-16.png',sizes:'16x16'},{url:'/icons/desk-32.png',sizes:'32x32'}],
  apple:[{url:'/icons/desk-180.png',sizes:'180x180'}]
 }
};
export default function Layout({children}){return <html lang="fa" dir="rtl"><head><link rel="preload" href="/fonts/Vazirmatn-Medium.woff2" as="font" type="font/woff2" crossOrigin="anonymous"/></head><body>{children}</body></html>}