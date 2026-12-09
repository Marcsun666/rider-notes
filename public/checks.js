import {MINUTES_PER_SECOND} from './calendar.js';

export const photoSeconds=30, photoDeduction=3;
export function beginCheck(s,kind){
 if(s.mode!=='city'||s.check||s.p.to!==null)return false;
 if(kind==='photo')s.flags.photoDay=s.day;
 s.check={kind,stage:0,orderId:s.activeId??null};
 if(kind==='photo')s.check.until=s.minute+photoSeconds*MINUTES_PER_SECOND;
 s.crossing=null;s.passKey=null;s.mode='check';
 return true;
}
export const secondsLeft=s=>Math.max(0,Math.ceil((s.check.until-s.minute)/MINUTES_PER_SECOND-1e-8));
export function dueForPhoto(s,random=Math.random){
 return s.theme==='yellow'&&s.orders.length>0&&s.step>=3&&s.flags.photoDay!==s.day&&random()<.09;
}
export function finishCheck(s,outcome){
 const entry=s.check;if(s.mode!=='check'||!entry)return null;
 let note;
 if(entry.kind==='photo'){
  const onTime=secondsLeft(s)>0;
  if(onTime&&(outcome!=='submit'||entry.stage!==2))return null;
  if(onTime)note='微笑行动：已提交，核验通过。';
  else{
   note='微笑行动超时，模拟扣款 '+photoDeduction+' 元。';
   s.receipts.push({day:s.day,fee:-photoDeduction,note:'微笑行动 · 未按时提交'});
  }
 }else if(entry.kind==='officer'&&entry.stage===1){
  const o=s.orders.find(o=>o.id===entry.orderId);
  if(outcome==='relay'&&o){
   s.orders=s.orders.filter(v=>v.id!==o.id);s.activeId=s.orders[0]?.id??null;s.waypoint=null;
   note='已配合路口处理，站点接走 #'+String(o.id).padStart(3,'0')+'，这单没有配送费。';
  }else if(outcome==='continue'){
   note='在路口说明经过，处理完毕，重新等本方向绿灯。';
  }else return null;
 }else return null;
 s.check=null;s.mode='city';return note;
}
