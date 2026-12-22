export function dayBandOutline(width,titleWidth){
 if(!Number.isFinite(width)||width<4)return '';
 const half=width/2,x=.5,r=Math.min(1.65,width/4),armTop=8-r,armBottom=8+r;
 const labelHalf=Math.min(Math.max(0,Number.isFinite(titleWidth)?titleWidth/2:0),Math.max(0,half-x-r-1));
 const l=half-labelHalf, b=Math.max(x+r,l-Math.min(11,(l-x-r)*.75));
 const mid=(l+b)/2;
 const mirror=v=>width-v;
 return `M ${b} ${armTop} C ${mid} ${armTop} ${mid} .5 ${l} .5 H ${mirror(l)} C ${mirror(mid)} .5 ${mirror(mid)} ${armTop} ${mirror(b)} ${armTop} H ${mirror(x+r)} A ${r} ${r} 0 0 1 ${mirror(x+r)} ${armBottom} H ${mirror(b)} C ${mirror(mid)} ${armBottom} ${mirror(mid)} 15.5 ${mirror(l)} 15.5 H ${l} C ${mid} 15.5 ${mid} ${armBottom} ${b} ${armBottom} H ${x+r} A ${r} ${r} 0 0 1 ${x+r} ${armTop} Z`;
}
