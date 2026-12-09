export const chatLimits=Object.freeze({daily:50,chars:30});
const glyphs=new Intl.Segmenter('zh',{granularity:'grapheme'});
export const letters=text=>Array.from(glyphs.segment(text),part=>part.segment);
export const shortText=text=>letters(text).slice(0,chatLimits.chars).join('');
export const chatDay=now=>new Date(now+8*3600000).toISOString().slice(0,10);
export function factCheck(input){
 if(/站规|扣款|奖惩|五险|补贴|算法|派单规则|申诉|配送费|服务分|骑手评分|平台规则|补几分钟|多少钱一单/.test(input.text))return '站规看手机「站务」，配送费在「账本」里核对。';
 if(/原文|出处|作者|哪一节|引用/.test(input.text))return '手机「GPT」里可以按场景查原文、作者和章节。';
 if(/放哪|放哪里|要不要敲门|怎么交接|能敲门吗/.test(input.text))return input.note+'。';
 return null;
}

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
