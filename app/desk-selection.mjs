import {taskProgress} from './activity-metrics.mjs';
import {today} from './dates.mjs';
import {canCheckTask,setTaskCompletion} from './carry-forward.mjs';

export function rectBetween(x1,y1,x2,y2){
 const left=Math.min(x1,x2),right=Math.max(x1,x2),top=Math.min(y1,y2),bottom=Math.max(y1,y2);
 return {left,right,top,bottom,width:right-left,height:bottom-top};
}
export function collectSelection(targets,bounds,baseDays=[],baseTasks=[]){
 const days=new Set(baseDays),tasks=new Set(baseTasks);
 for(const {day,task,rect:r} of targets){
  if(r.right<=bounds.left||r.left>=bounds.right||r.bottom<=bounds.top||r.top>=bounds.bottom)continue;
  if(day)days.add(day);
  if(task)tasks.add(task);
 }
 return {days:[...days],tasks:[...tasks]};
}
export function sameSelection(a,b){
 if(a.length!==b.length)return false;
 const s=new Set(a);
 return b.every(k=>s.has(k));
}
export function selectedTaskRows(data,keys,now=today()){
 const wanted=new Set(keys),dates=[...new Set(keys.map(k=>k.slice(-10)))];
 return dates.flatMap(day=>taskProgress(data.items,data.done,data.passes,day,now).rows.filter(r=>wanted.has(r.key)));
}
export function completeSelected(data,keys,now=today()){
 const targets=selectedTaskRows(data,keys,now).filter(r=>r.status!=='done'&&canCheckTask(r.item,r.day,data.done,now));
 if(!targets.length)return data;
 const ordinary=targets.filter(r=>r.item.carryForward!==true),carried=targets.filter(r=>r.item.carryForward===true);
 let next=data;
 if(ordinary.length){
  const done={...data.done},passes={...data.passes};
  for(const r of ordinary){done[r.key]=true;delete passes[r.key];}
  next={...data,done,passes};
 }
 for(const r of carried)next=setTaskCompletion(next,r.item.id,r.day,true,now);
 return next;
}