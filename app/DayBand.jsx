'use client';
import {useLayoutEffect,useRef,useState} from 'react';
import {dayBandOutline} from './day-band-outline.mjs';
import './day-band.css';
export default function DayBand({band,children}){
 const shell=useRef(null),title=useRef(null);
 const [dimensions,setDimensions]=useState([0,0]);
 useLayoutEffect(()=>{
  const a=shell.current,b=title.current;
  const measure=()=>{const w=a.getBoundingClientRect().width,t=b.getBoundingClientRect().width;setDimensions(prev=>prev[0]===w&&prev[1]===t?prev:[w,t]);};
  measure();
  if(typeof ResizeObserver==='undefined'){window.addEventListener('resize',measure);return ()=>window.removeEventListener('resize',measure);}
  const observer=new ResizeObserver(measure);observer.observe(a);observer.observe(b);return ()=>observer.disconnect();
 },[]);
 const [width,titleWidth]=dimensions;
 const path=dayBandOutline(width,titleWidth);
 return <div ref={shell} className="dayBand dayBandUnified" data-past={band.past||undefined} style={{gridColumn:band.start+' / span '+band.span,gridRow:band.row,'--band-tone':band.tone}}>
  {path&&<svg className="dayBandOutline" viewBox={`0 0 ${width} 16`} preserveAspectRatio="none" focusable="false" aria-hidden="true"><path d={path}/></svg>}
  <span ref={title} className="dayBandTitle">{children??band.label}</span>
 </div>;
}
