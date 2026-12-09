export const chatLimits=Object.freeze({daily:50,chars:30});
const glyphs=new Intl.Segmenter('zh',{granularity:'grapheme'});
export const letters=text=>Array.from(glyphs.segment(text),part=>part.segment);
export const shortText=text=>letters(text).slice(0,chatLimits.chars).join('');
export const chatDay=now=>new Date(now+8*3600000).toISOString().slice(0,10);

const key='rider-notes.chat-day';
let memory={day:'',count:0};
export function dailyChatCount(storage,day){
 let count=memory.day===day?memory.count:0;
 try{const v=JSON.parse(storage?.getItem(key)||'null');if(v?.day===day&&Number.isSafeInteger(v.count))count=Math.max(count,v.count);}catch{}
 return count;
}
export async function reserveChat(storage){
 function take(){
  const day=chatDay(Date.now()),count=dailyChatCount(storage,day);
  if(count>=chatLimits.daily)return false;
  memory={day,count:count+1};try{storage?.setItem(key,JSON.stringify(memory));}catch{}return true;
 }
 if(globalThis.navigator?.locks)return navigator.locks.request(key,take);
 return take();
}
