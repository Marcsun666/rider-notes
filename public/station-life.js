import {stationId,byNode} from './city.js';
import {spend} from './conditions.js';
import {raceEntry} from './duel.js';

export const grades=['骑手','组长','副站长','站长'];
const thresholds=[{orders:3,shifts:1,duties:0},{orders:7,shifts:2,duties:1},{orders:12,shifts:3,duties:2}];
const blankRecord=()=>({grade:0,duties:0,lastDuty:0});
export function newStationLife(){
 return {stations:{},coverUntil:0,incidents:[],lastInviteDay:0,lastInviteStep:-12,lastDuelDay:0,roadEvent:null,races:0,bestSeconds:null};
}
function ownDesk(s){return s.mode==='city'&&s.p.to===null&&s.p.at===stationId(s.theme)&&!s.crossing&&!s.orders.length;}
export function stationProgress(s){
 const record=s.life.stations[s.theme]||blankRecord();
 const receipts=s.receipts.filter(r=>r.theme===s.theme&&r.id!=null&&r.late!=null);
 const days=new Set(receipts.map(r=>r.day??0)); // Earlier saves carry no per-receipt date; credit them as one shift.
 const next=thresholds[record.grade];
 return {...record,orders:receipts.length,shifts:days.size,next,atDesk:ownDesk(s),
  eligible:!!next&&receipts.length>=next.orders&&days.size>=next.shifts&&record.duties>=next.duties};
}
export function promote(s){
 const p=stationProgress(s);if(!p.atDesk||!p.eligible)return null;
 const record=s.life.stations[s.theme]??=blankRecord();record.grade++;
 return '站里把你的名字写进了班表。新岗位是'+grades[record.grade]+'。';
}
export function dutyOptions(grade){
 if(grade===1)return [['gate','陪新人走一遍西门',6,'陪新人从西门走到门房。他把入口记在了自己的地图上。'],['note','把门牌和地标画给新人',3,'新人拿着你画的门牌图，自己找到了门房。']];
 if(grade===2)return [['delay','陪骑手核对慢出餐记录',6,'店员补上出餐时间。你把这张等候记录交给站点复核。'],['relay','替同事找一位接力骑手',4,'接力骑手在站门口接过了餐，原来的骑手留下处理故障。']];
 if(grade===3)return [['reserve','给午峰留一名接力骑手',8,'午峰临时有单需要接手，你预留的同事顶了上去。'],['rest','轮换一名骑手去吃饭',5,'同事去吃饭了。你在站里接了五分钟的调度电话。']];
 return [];
}
export function doDuty(s,id){
 const p=stationProgress(s),task=dutyOptions(p.grade).find(o=>o[0]===id);
 if(!task||!p.atDesk||p.lastDuty===s.day)return null;
 const record=s.life.stations[s.theme];record.duties++;record.lastDuty=s.day;spend(s,task[2]);return task[3];
}
export function joinCover(s,balance){
 if(s.mode!=='city'||s.p.to!==null||s.crossing||balance<3||s.life.coverUntil>=s.day)return null;
 s.life.coverUntil=s.day+2;
 const note='加入站内修车互助，有效到第 '+s.life.coverUntil+' 天';s.receipts.push({fee:-3,note});return note+'。';
}
export function recordCollision(s){
 const orders=s.orders.map(o=>o.id),covered=s.life.coverUntil>=s.day;
 const entry={id:s.life.incidents.length+1,day:s.day,at:s.minute,where:s.p.at,orders,covered,paid:false,filed:false,
  channel:orders.length?(s.theme==='red'&&s.job==='全职'?'用工单位工伤材料':'平台职业伤害材料'):null};
 s.life.incidents.push(entry);s.receipts.push({fee:-12,note:'路口碰撞，先付修车费'});return entry;
}
export function resolveIncident(s,id,action){
 const entry=s.life.incidents.find(e=>e.id===id);if(!entry)return null;
 if(action==='file'&&entry.channel&&!entry.filed){entry.filed=true;return '已留存事发地点、时间和订单号，交站点跟进。';}
 if(action!=='repair'||!entry.covered||entry.paid)return null;
 entry.paid=true;s.receipts.push({fee:8,note:'站内修车互助报销 · 第 '+entry.day+' 天'});return '修车互助到账 8 元。';
}
export function roadInvitation(s,weather,random=Math.random){
 const life=s.life,place=byNode.get(s.p.at),hour=s.minute%1440;
 if(s.p.to!==null||s.step<5||life.lastInviteDay===s.day||s.step-life.lastInviteStep<12||s.crossing||s.offer)return null;
 if(s.orders.some(o=>o.due-s.minute<10)||random()>=.18)return null;
 const nearbyCourt=place&&['garage','course','street','station'].includes(place.kind);
 const pool=['gate'];if(weather==='rain'&&place&&['garage','shop','station','office'].includes(place.kind))pool.push('shelter');
 if(nearbyCourt&&raceEntry(s).available&&hour>=390&&hour<1170)pool.push('duel','duel');
 const type=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
 life.lastInviteDay=s.day;life.lastInviteStep=s.step;
 return life.roadEvent={type,at:s.p.at};
}
