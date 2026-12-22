import test from 'node:test';
import assert from 'node:assert/strict';
import {dayColors,dayStyle} from './app/day-look.mjs';
function luminance(rgb){return rgb.map(v=>v/255).map(v=>v<=0.04045?v/12.92:((v+0.055)/1.055)**2.4).reduce((a,v,i)=>a+v*[.2126,.7152,.0722][i],0)}
test('Every marked calendar fill and hover retains highly readable text',()=>{for(const [,hex] of Object.values(dayColors)){const c=hex.slice(1).match(/../g).map(x=>parseInt(x,16));for(const percent of [0.17,0.24]){const fill=c.map(v=>18*(1-percent)+v*percent);const l=luminance(fill);assert.ok((luminance([255,255,255])+0.05)/(l+0.05)>7);assert.ok((luminance([228,228,228])+0.05)/(l+0.05)>7);}}});
test('Date styles are allowlisted and gold is available',()=>{assert.equal(dayStyle({color:'gold',mode:'fill'})['--day-mark'],'#F5CB65');assert.equal(dayStyle({color:'toString',mode:'fill'}),undefined);assert.equal(dayStyle({color:'gold',mode:'bogus'}),undefined);});

test('untitled day uses its color name while custom labels override it',async()=>{const {dayCaption}=await import('./app/day-look.mjs');assert.equal(dayCaption({color:'gold',mode:'fill'}),'روز طلایی');assert.equal(dayCaption({color:'purple',mode:'border',label:' '}),'روز بنفش');assert.equal(dayCaption({color:'gold',mode:'border',label:' ارائه '}),'ارائه');assert.equal(dayCaption(null),'');});