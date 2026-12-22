import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dueDeskReminders,reminderWallTime,freshReminderReceipts} from './app/desk-reminders.mjs';

const day='2026-12-22', now=new Date('2026-12-22T03:30:30Z');
const task={id:'t1',kind:'task',day,time:'07:00',name:'Practice',repeat:'none'};
test('time uses Tehran wall clock, independent of the runtime timezone',()=>{
 assert.deepEqual(reminderWallTime(now),{date:day,minute:420});
 assert.equal(dueDeskReminders({items:[task]},now)[0].key,'t1@'+day);
 assert.equal(dueDeskReminders({items:[{...task,time:'07:01'}]},now).length,0);
 assert.equal(dueDeskReminders({items:[{...task,time:'06:50'}]},now).length,0);
});
test('recently elapsed reminders cross midnight correctly',()=>{
 const result=dueDeskReminders({items:[{...task,day:'2026-12-21',time:'23:59'}]},new Date('2026-12-21T20:31:30Z'));
 assert.equal(result[0].date,'2026-12-21');
});
test('only unresolved, unarchived task occurrences are reminders',()=>{
 const daily={...task,day:'2026-12-20',repeat:'daily'};
 assert.equal(dueDeskReminders({items:[daily]},now).length,1);
 for(const data of [
  {items:[{...daily,archived:true}]},{items:[{...daily,kind:'note'}]},
  {items:[{...daily,skippedDays:[day]}]},{items:[{...daily,repeatUntil:'2026-12-21'}]},
  {items:[daily],done:{['t1@'+day]:true}},{items:[daily],passes:{['t1@'+day]:{reason:'skip'}}},
 ])assert.equal(dueDeskReminders(data,now).length,0);
});
test('device receipt pruning rejects stale and invalid keys',()=>{
 const now=1000000000;
 assert.deepEqual(freshReminderReceipts({'desk-reminder:a':now-20,'desk-reminder:b':now-5e8,wrong:now,'desk-reminder:c':'bad'},now),{'desk-reminder:a':now-20});
});

const {safePushEndpoint,readPushSubscription}=await import('./app/desk-push-config.mjs');
const {dispatchDeskReminders}=await import('./app/desk-push-dispatch.mjs');
const pushPublic=Buffer.concat([Buffer.from([4]),Buffer.alloc(64,2)]).toString('base64url');
const pushAuth=Buffer.alloc(16,3).toString('base64url');
const endpoint='https://fcm.googleapis.com/fcm/send/test-only';
const fakeRow={id:'sub1',endpoint,p256dh:pushPublic,auth:pushAuth};

test('remote subscriptions are restricted to recognized HTTPS browser push hosts and safe key sizes',()=>{
 assert.ok(readPushSubscription({endpoint,keys:{p256dh:pushPublic,auth:pushAuth}}));
 assert.equal(readPushSubscription({endpoint,keys:{p256dh:pushPublic,auth:'x'}}),null);
 for(const x of ['http://fcm.googleapis.com/fcm/x','https://fcm.googleapis.com.evil.test/fcm/x','https://a@fcm.googleapis.com/fcm/x','https://127.0.0.1/x','https://fcm.googleapis.com:9999/fcm/x','https://fcm.googleapis.com/fcm/x#a'])assert.equal(safePushEndpoint(x),null);
});
test('remote dispatch claims once, omits titles, and dry run never sends',async()=>{
 const seen=new Set(),messages=[];
 const dependencies={
  snapshot:{items:[task],language:'en'},subscriptions:[fakeRow],now,
  claim:async(id,tag)=>{if(seen.has(id+tag))return false;seen.add(id+tag);return true},
  send:async(_,content)=>{messages.push(content)},remove:async()=>{},
 };
 assert.equal((await dispatchDeskReminders({...dependencies,dryRun:true})).accepted,0);
 assert.equal(seen.size,0);
 assert.equal((await dispatchDeskReminders(dependencies)).accepted,1);
 assert.equal((await dispatchDeskReminders(dependencies)).skipped,1);
 assert.deepEqual(messages,[{kind:'desk-reminder',tag:'desk-reminder:t1@2026-12-22@07:00',language:'en'}]);
});
test('expired remote subscriptions are removed without sending subsequent tasks',async()=>{
 const removed=[];
 const result=await dispatchDeskReminders({snapshot:{items:[task,{...task,id:'t2'}]},subscriptions:[fakeRow],now,
  claim:async()=>true,remove:async id=>{removed.push(id)},send:async()=>{throw Object.assign(new Error('expired'),{statusCode:410})}
 });
 assert.deepEqual(removed,['sub1']);
 assert.equal(result.expired,1);
});
