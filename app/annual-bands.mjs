import {dayCaption,dayStyle} from './day-look.mjs';
import {validDayIcon} from './day-icons.mjs';

function labelBands(rows,cols,at,looks,now){
 const bands=[],covered=new Set();
 for(let row=0;row<rows;row++){
  let run=null;
  function end(){
   if(run?.days.length>1){
    const {start,days,label,tone,past,icon}=run;
    bands.push({start,span:days.length,row:row+1,key:days[0],label,tone,past,...(icon?{icon}:{})});
    for(const day of days)covered.add(day);
   }
   run=null;
  }
  for(let col=0;col<cols;col++){
   const k=at(row,col),look=k&&looks?.[k];
   const tone=dayStyle(look)?.['--day-mark'];
   if(!tone){end();continue;}
   const label=dayCaption(look),past=k<now,icon=validDayIcon(look.icon),topicId=look.topicId||'';
   if(!run||run.label!==label||run.tone!==tone||run.past!==past||run.icon!==icon||run.topicId!==topicId){end();run={start:col+1,days:[],label,tone,past,icon,topicId};}
   run.days.push(k);
  }
  end();
 }
 return {bands,covered};
}

// Annual columns are weeks; calendar rows are weeks. Only bridge horizontally adjacent cells.
export function annualBands(chart,looks,now){return labelBands(7,Math.floor(chart.length/7),(row,col)=>chart[col*7+row],looks,now);}
export function calendarBands(chart,looks,now){return labelBands(Math.floor(chart.length/7),7,(row,col)=>chart[row*7+col],looks,now);}