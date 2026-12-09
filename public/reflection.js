import {byNode,clock} from './city.js';
import {cash,completed} from './session.js';
import {scenePlate} from './scene-paint.js';

export const articleLine='又有两分钟从系统里消失了。';
export const articleEdition='https://www.peopleapp.com/rmharticle/30019329152';
export const endings={
 60:{title:'消失的两分钟',section:'收到',quote:articleLine,
  report:'朱大鹤在北京送外卖。同样是两公里，他原先见过的最短时限是 32 分钟。有一天，手机上写着 30 分钟。',
  thought:'点餐的人看见预计送达时间，店员看着锅里的火候，骑手同时看着两样。改掉屏幕上的数字很容易，下一锅面却还得煮那么久。',
  prompt:'如果可以替这单多留两分钟，你会留在哪儿？'},
 90:{title:'七楼见',section:'电梯',
  report:'阿飞接到一单，顾客住十四楼，电梯要刷卡。两个人商量好，各走七层，在楼梯间碰面。',
  thought:'从点餐人的窗户望下去，骑手已经到了。站在骑手这边看，前面还有一道门、十四层楼。那天顾客往下走的七层，在配送地图上连一个像素都没有。',
  prompt:'下次定位显示「骑手已到楼下」，你愿意先问他一句什么？'},
 120:{title:'明天的送达时间',section:'无限游戏',
  report:'研究者孙萍在采访中谈到，每一单用时都会留下数据。骑手为了少超时越跑越快，这些更短的记录，又会成为系统下一次估时的依据。',
  thought:'一单提前送到，或许只是那天电梯刚好停在一楼。要是明天派单时拿这趟当标准，同一路口、同一栋楼，后来的人还得再赶一次。',
  prompt:'如果明天由你来派单，你会请今天跑过这条路的人补记什么？'}
};

export function memoryPicture(site,shop){
 if(!site)return {src:'/art/riverside.png',caption:'苏河岸边 · 游戏街景'};
 return {src:'/art/handoffs/'+(shop?'shop-':'hall-')+scenePlate(site,shop)+'.webp',caption:site.name+(shop?' · 取餐处':' · 收餐处')};
}

export function reflectionEntry(s){
 const delivered=s.receipts.filter(r=>r.id!=null&&r.late!=null);
 const waited=delivered.filter(r=>r.counterMinutes>0).sort((a,b)=>b.counterMinutes-a.counterMinutes)[0];
 const delayed=delivered.find(r=>r.late>0);
 const quiet=delivered.find(r=>r.notice&&r.door==='quiet');
 const latest=delivered.at(-1);
 const prize=s.receipts.at(-1)?.note==='双骑计时 · 场地赛头名奖金';
 let memory,question,picture;
 if(waited){
  const site=byNode.get(waited.from);picture=memoryPicture(site,true);
  memory='在'+(site?.name||'取餐处')+'，你等了 '+waited.counterMinutes+' 分钟才拿到餐。那几分钟，你和店员都在工作。';
  question='如果下一单的时限也少两分钟，灶上的那锅汤能提早两分钟好吗？排这张单的人，该把这段等候算在哪里？';
 }else if(delayed){
  const site=byNode.get(delayed.to);picture=memoryPicture(site,false);
  memory='送到'+(site?.name||'门口')+'时是 '+clock(delayed.at)+'。顾客的订单上，约定时间是 '+clock(delayed.due)+'。';
  question='如果顾客只看得见晚到的这几分钟，他还需要知道路上哪一件事，才能判断这单发生了什么？';
 }else if(quiet){
  const site=byNode.get(quiet.to);picture=memoryPicture(site,false);
  memory='你到'+(site?.name||'门口')+'时，把餐放在门边，用手机告诉顾客。隔着这扇门，你们没有见面。';
  question='顾客看见的是门边的一份餐。回想你跑过的路，有哪一段等候，是那张订单看不见的？';
 }else{
  const site=byNode.get(latest?.to);picture=memoryPicture(site,false);
  memory=latest?'在'+(site?.name||'门口')+'按下「确认送达」，这笔配送费才进了账。':'手记里保留着这一路的收支。';
  question='如果送达时限也少两分钟，你会想起刚才哪一个路口？谁能给等红灯的骑手留出这段时间？';
 }
 if(prize)memory='攒够 '+(s.goal||60)+' 元的最后一笔，是场地赛的 3 元奖金。'+(latest?memory:'');
 return {goal:s.goal||60,day:s.day,minute:s.minute,balance:cash(s),count:completed(s),memory,question,picture,note:''};
}
