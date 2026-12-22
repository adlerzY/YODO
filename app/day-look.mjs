export const dayColors={gold:['طلایی','#F5CB65'],green:['سبز','#00DC64'],blue:['آبی','#6EBDF6'],purple:['بنفش','#AE98FF'],pink:['صورتی','#F68AB6'],orange:['نارنجی','#F9A567']};
export function normalizeSwatch(swatch){
 const name=typeof swatch?.name==='string'?swatch.name.trim().slice(0,32):'';
 const hex=typeof swatch?.hex==='string'?'#'+swatch.hex.trim().replace(/^#/,'').toLowerCase():'';
 return name&&/^#[0-9a-f]{6}$/.test(hex)?{name,hex}:null;
}
function colorFor(look){
 if(!look||!['border','fill'].includes(look.mode))return null;
 const builtin=Object.hasOwn(dayColors,look.color)?dayColors[look.color]:null;
 return builtin?{name:builtin[0],hex:builtin[1]}:normalizeSwatch(look.swatch);
}
export const dayStyle=look=>{const color=colorFor(look);return color?{'--day-mark':color.hex}:undefined;};
export const dayCaption=look=>{const color=colorFor(look);return color?(typeof look.label==='string'&&look.label.trim()?look.label.trim():'روز '+color.name):'';};