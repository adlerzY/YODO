export function safeNoteUrl(raw){
 const value=raw.trim();
 if(!/^(https?:\/\/|mailto:)/i.test(value)||/[\u0000-\u0020\u007f\\]/.test(value))return null;
 try{const parsed=new URL(value);return ['http:','https:','mailto:'].includes(parsed.protocol)?parsed.href:null;}catch{return null;}
}

export function noteInline(source,depth=0){
 if(depth>4)return [{type:'text',text:source}];
 const out=[];
 const pattern=/(\\[\\*_\x60\[\]])|(\x60([^\x60\n]+)\x60)|(\[((?:\\.|[^\]\\\n])+)\]\(([^)\n]+)\))|(\*\*([^*\n]+)\*\*)|(__([^_\n]+)__)|(\*([^*\n]+)\*)|(_([^_\n]+)_)/g;
 let at=0;
 for(const m of source.matchAll(pattern)){
  if(m.index>at)out.push({type:'text',text:source.slice(at,m.index)});
  if(m[1])out.push({type:'text',text:m[1].slice(1)});
  else if(m[2])out.push({type:'code',text:m[3]});
  else if(m[4]){
   const href=safeNoteUrl(m[6]);out.push(href?{type:'link',href,children:noteInline(m[5],depth+1)}:{type:'text',text:m[4]});
  }else if(m[7]||m[9])out.push({type:'bold',children:noteInline(m[8]||m[10],depth+1)});
  else out.push({type:'italic',children:noteInline(m[12]||m[14],depth+1)});
  at=m.index+m[0].length;
 }
 if(at<source.length)out.push({type:'text',text:source.slice(at)});
 return out;
}

const listPattern=/^\s*(?:([-+*])|(\d+)[.)])\s+(?:\[([ xX])\]\s+)?(.*)$/;
const headingPattern=/^(#{1,6})\s+(.+)$/;
const quotePattern=/^>\s?(.*)$/;
const fencePattern=/^\s*(\x60{3,}|~{3,})([\w+-]*)\s*$/;
const rulePattern=/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/;
export function parseNoteMarkdown(value){
 const lines=String(value??'').split(/\r?\n/),out=[];
 for(let i=0;i<lines.length;){
  const line=lines[i],fence=line.match(fencePattern),heading=line.match(headingPattern),first=line.match(listPattern);
  if(!line.trim()){i++;continue;}
  if(fence){
   const code=[];i++;
   while(i<lines.length){
    const end=lines[i].match(fencePattern);
    if(end&&!end[2]&&end[1][0]===fence[1][0]&&end[1].length>=fence[1].length){i++;break;}
    code.push(lines[i++]);
   }
   out.push({type:'code',language:fence[2],text:code.join('\n')});continue;
  }
  if(heading){out.push({type:'heading',level:heading[1].length,text:heading[2]});i++;continue;}
  if(rulePattern.test(line)){out.push({type:'rule'});i++;continue;}
  if(first){
   const ordered=first[2]!==undefined,items=[];
   while(i<lines.length){
    const item=lines[i].match(listPattern);
    if(!item||(item[2]!==undefined)!==ordered)break;
    items.push({text:item[4],checked:item[3]===undefined?undefined:item[3].toLowerCase()==='x'});i++;
   }
   out.push({type:'list',ordered,start:ordered?Number(first[2]):undefined,items});continue;
  }
  if(quotePattern.test(line)){
   const content=[];while(i<lines.length&&quotePattern.test(lines[i]))content.push(lines[i++].match(quotePattern)[1]);
   out.push({type:'quote',lines:content});continue;
  }
  const paragraph=[line];i++;
  while(i<lines.length&&lines[i].trim()&&![fencePattern,headingPattern,rulePattern,listPattern,quotePattern].some(re=>re.test(lines[i])))paragraph.push(lines[i++]);
  out.push({type:'paragraph',lines:paragraph});
 }
 return out;
}

const MARK=String.fromCharCode(96);
export function applyNoteCommand(value,start,end,kind,sample=''){
 const piece=value.slice(start,end);
 const replace=(from,to,text,a=0,b=text.length)=>({value:value.slice(0,from)+text+value.slice(to),start:from+a,end:from+b});
 const mark={bold:'**',italic:'*',inline:MARK}[kind];
 if(mark){
  const before=start-mark.length,after=end+mark.length;
  if(piece&&before>=0&&value.slice(before,start)===mark&&value.slice(end,after)===mark)return replace(before,after,piece);
  const text=piece||sample;
  return replace(start,end,mark+text+mark,mark.length,mark.length+text.length);
 }
 if(kind==='link'){
  const text=(piece||sample).replace(/[\[\]]/g,'\\$&');
  const label='['+text+'](',url='https://';
  return replace(start,end,label+url+')',label.length,label.length+url.length);
 }
 const from=start===0?0:value.lastIndexOf('\n',start-1)+1;
 const last=end>start&&value[end-1]==='\n'?end-1:end;
 const nextBreak=value.indexOf('\n',last),to=nextBreak<0?value.length:nextBreak;
 const text=value.slice(from,to);
 if(kind==='code'){
  const longest=Math.max(2,...Array.from(text.matchAll(/\x60+/g),m=>m[0].length));
  const fence=MARK.repeat(longest+1)+'\n';
  const content=text||sample;
  return replace(from,to,fence+content+'\n'+fence.trimEnd(),fence.length,fence.length+content.length);
 }
 const prefix={h1:'# ',h2:'## ',h3:'### ',bullet:'- ',ordered:'1. ',task:'- [ ] ',quote:'> '}[kind];
 if(!prefix)return {value,start,end};
 const old={h1:/^#{1,6}\s+/,h2:/^#{1,6}\s+/,h3:/^#{1,6}\s+/,bullet:/^\s*[-+*]\s+(?:\[[ xX]\]\s+)?/,ordered:/^\s*\d+[.)]\s+/,task:/^\s*[-+*]\s+(?:\[[ xX]\]\s+)?/,quote:/^>\s?/}[kind];
 const lines=text.split('\n'),strip=lines.every(l=>l.startsWith(prefix)),formatted=lines.map((l,i)=>strip?l.slice(prefix.length):(kind==='ordered'?i+1+'. ':prefix)+(l.replace(old,'')||(!text?sample:''))).join('\n');
 return text.length?replace(from,to,formatted):replace(from,to,formatted,prefix.length,formatted.length);
}
