import {dueDeskReminders} from './desk-reminders.mjs';
import {readPushSubscription} from './desk-push-config.mjs';

/** Server-side dispatcher is dependency injected so tests do not send real pushes. */
export async function dispatchDeskReminders({snapshot,subscriptions,claim,remove,send,now=new Date(),dryRun=false}){
 const due=dueDeskReminders(snapshot,now,{lookbackMinutes:3,limit:20});
 const result={due:due.length,devices:subscriptions.length,accepted:0,skipped:0,expired:0,failed:0};
 if(dryRun)return result;
 const language=snapshot?.language==='en'?'en':'fa';
 for(const row of subscriptions){
  let subscription=readPushSubscription({endpoint:row.endpoint,keys:{p256dh:row.p256dh,auth:row.auth}});
  if(!subscription){result.failed++;continue}
  for(const item of due){
   if(!await claim(row.id,item.tag)){result.skipped++;continue}
   try{
    await send(subscription,{kind:'desk-reminder',tag:item.tag,language});
    result.accepted++;
   }catch(error){
    if(error?.statusCode===404||error?.statusCode===410){await remove(row.id);result.expired++;break}
    // Don't automatically retry an ambiguous send; avoid duplicate notifications.
    result.failed++;
   }
  }
 }
 return result;
}
