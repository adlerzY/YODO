import assert from 'node:assert/strict';
import test from 'node:test';
import {link,removeCard,pathFor,nextPosition,CARD_H,CARD_W} from './app/canvas-model.mjs';
const a={id:'a',x:20,y:20},b={id:'b',x:400,y:220};
const base={nodes:[a,b],edges:[]};
test('directional connection checks endpoints, rejects duplicates, allows inverse',()=>{let edge={id:'e',from:'a',to:'b',label:'پیش‌نیاز'};const next=link(base,edge);assert.deepEqual(next.edges,[edge]);assert.equal(link(next,{...edge,id:'dup'}),next);assert.equal(link(next,{...edge,to:'missing'}),next);assert.equal(link(next,{...edge,to:'a'}),next);assert.equal(link(next,{id:'rev',from:'b',to:'a'}).edges.length,2);});
test('removing a card also removes its connections without editing source data',()=>{let next=removeCard(link(base,{id:'e',from:'a',to:'b'}),'a');assert.deepEqual(next,{nodes:[b],edges:[]});assert.equal(base.nodes.length,2);});
test('new cards do not cover existing cards and connection endpoints stay finite',()=>{const p=nextPosition([a],a.x,a.y);assert.ok(Math.abs(a.x-p.x)>=CARD_W||Math.abs(a.y-p.y)>=CARD_H);for(const [f,t] of [[a,b],[b,a],[a,{x:20,y:440}]]){const p=pathFor(f,t);assert.match(p.d,/^M [\d.,-]+ C /);assert.ok(Number.isFinite(p.x));assert.ok(Number.isFinite(p.y));}});

test('sized ports anchor explicit and preview connections',async()=>{
 const {nodeSize,nodePort,connectionPreview,MIN_CARD_W,MAX_CARD_H}=await import('./app/canvas-model.mjs');
 const a={x:20,y:80,width:320,height:140},b={x:680,y:80,width:200,height:100};
 assert.deepEqual(nodeSize({width:1,height:4000}),{width:MIN_CARD_W,height:MAX_CARD_H});
 assert.deepEqual(nodePort(a,'bottom'),{x:180,y:220});
 assert.match(pathFor(a,b,{fromSide:'bottom',toSide:'top'}).d,/^M 180,220 C .* 780,80$/);
 assert.match(connectionPreview(a,'left',{x:530,y:500}).d,/^M 20,150 C .* 530,500$/);
 const p=nextPosition([a],30,100);assert.ok(p.y>=234||p.x>=354);
});
