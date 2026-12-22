/* Desk worker: no caching, no external scripts, and no notification links off this origin. */
'use strict';
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('push',event=>{
 let msg;
 try{msg=event.data?.json()}catch{return}
 if(!msg||msg.kind!=='desk-reminder'||typeof msg.tag!=='string'||!msg.tag.startsWith('desk-reminder:')||msg.tag.length>240)return;
 const english=msg.language==='en';
 // Remote notifications deliberately omit task names and notes.
 event.waitUntil(self.registration.showNotification(english?'Personal Desk':'میز کار',{
  body:english?'A scheduled task is due.':'زمان یکی از کارها رسیده است.',
  tag:msg.tag,renotify:false,data:{kind:'desk-reminder'}
 }));
});
self.addEventListener('notificationclick',event=>{
 if(event.notification.data?.kind!=='desk-reminder')return;
 event.notification.close();
 event.waitUntil((async()=>{
  const desk=new URL('/',self.location.origin);
  const clients=await self.clients.matchAll({type:'window',includeUncontrolled:true});
  for(const client of clients){
   const url=new URL(client.url);
   if(url.origin===desk.origin&&url.pathname===desk.pathname&&'focus' in client)return client.focus();
  }
  return self.clients.openWindow(desk.href);
 })());
});
