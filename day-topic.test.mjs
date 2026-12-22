import test from 'node:test';
import assert from 'node:assert/strict';
import {dayTopicDates,editDayTopic} from './app/day-topic.mjs';
const a='2026-12-22',b='2026-12-23',c='2026-12-24',d='2026-12-25';
const look={color:'gold',mode:'fill',label:'روزهای طلایی',icon:'gift'};
test('topics use their own identity even when their other settings match',()=>{
 const data={dayLooks:{[a]:{...look,topicId:'one'},[b]:{...look,topicId:'one'},[c]:{...look,topicId:'two'}}};
 assert.deepEqual(dayTopicDates(data,a),[a,b]);
 const updated=editDayTopic(data,a,{color:'purple',label:'تمرکز',mode:'fill',icon:'mark-star'},{});
 assert.equal(updated.dayLooks[b].label,'تمرکز');assert.equal(updated.dayLooks[b].icon,'mark-star');assert.deepEqual(updated.dayLooks[c],data.dayLooks[c]);
});
test('editing one day detaches it; legacy titles link only on exact visual match',()=>{
 const data={dayLooks:{[a]:look,[b]:{...look},[c]:{...look,label:'یک روز طلایی'},[d]:{...look,icon:'mark-star'}}};
 assert.deepEqual(dayTopicDates(data,a),[a,b]);
 const next=editDayTopic(data,a,{color:'pink',label:'روز ویژه',mode:'border',icon:''},{scope:'day'});
 assert.equal(next.dayLooks[a].icon,undefined);
 assert.deepEqual(next.dayLooks[b],data.dayLooks[b]);
});