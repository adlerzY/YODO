const standard='#00dc64';
const pattern=/^#[0-9a-f]{6}$/i;
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));}
function hex(rgb){return '#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join('');}
function luminance(value){return rgb(value).map(v=>{const s=v/255;return s<=.04045?s/12.92:((s+.055)/1.055)**2.4;}).reduce((a,c,i)=>a+c*[.2126,.7152,.0722][i],0);}
export function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
export function deskTheme(value){
 const raw=typeof value==='string'&&pattern.test(value)?value.toLowerCase():standard;
 let accent=raw;
 // Preserve the requested color exactly where readable. Lift only very dark swatches.
 const original=rgb(raw);
 for(let mix=.02;contrast(accent,'#242424')<4.7&&mix<=1.001;mix+=.02)accent=hex(original.map(c=>c+(255-c)*Math.min(1,mix)));
 const ink=contrast(accent,'#121212')>=4.5?'#121212':'#ffffff';
 return {raw,accent,ink,custom:raw!==standard};
}
