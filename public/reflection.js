import {byNode,clock} from './city.js';
import {cash,completed} from './session.js';

export const articleLine='又有两分钟从系统里消失了。';
export const articleEdition='https://truestoryfestival.org/story/181';

export function reflectionEntry(s){
 const delivered=s.receipts.filter(r=>r.id!=null&&r.late!=null);
 const waited=delivered.filter(r=>r.counterMinutes>0).sort((a,b)=>b.counterMinutes-a.counterMinutes)[0];
 const delayed=delivered.find(r=>r.late>0);
 const quiet=delivered.find(r=>r.notice&&r.door==='quiet');
 const latest=delivered.at(-1);
 const prize=s.receipts.at(-1)?.note==='双骑计时 · 场地赛头名奖金';
 let memory,question;
 if(waited){
  memory='在'+byNode.get(waited.from).name+'，你等了 '+waited.counterMinutes+' 分钟才拿到餐。那几分钟，你和店员都在工作。';
  question='如果下一单的时限也少两分钟，灶上的那锅汤能提早两分钟好吗？排这张单的人，该把这段等候算在哪里？';
 }else if(delayed){
  memory='送到'+byNode.get(delayed.to).name+'时是 '+clock(delayed.at)+'。顾客的订单上，约定时间是 '+clock(delayed.due)+'。';
  question='如果顾客只看得见晚到的这几分钟，他还需要知道路上哪一件事，才能判断这单发生了什么？';
 }else if(quiet){
  memory='你到'+byNode.get(quiet.to).name+'时，把餐放在门边，用手机告诉顾客。隔着这扇门，你们没有见面。';
  question='顾客看见的是门边的一份餐。回想你跑过的路，有哪一段等候，是那张订单看不见的？';
 }else{
  memory=latest?'在'+byNode.get(latest.to).name+'按下「确认送达」，这笔配送费才进了账。':'手记里保留着这一路的收支。';
  question='如果送达时限也少两分钟，你会想起刚才哪一个路口？谁能给等红灯的骑手留出这段时间？';
 }
 if(prize)memory='跨过六十元的最后一笔，是场地赛的 3 元奖金。'+(latest?memory:'');
 return {day:s.day,balance:cash(s),count:completed(s),memory,question,note:''};
}
