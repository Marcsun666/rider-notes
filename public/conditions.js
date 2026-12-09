import {PACE} from './city.js';
export {intersection} from './city.js';
import {CLOSE,NEXT_OPEN,MINUTES_PER_SECOND,weatherAt} from './calendar.js';
export {weatherAt} from './calendar.js';
export const ridePace=w=>w==='rain'?PACE*.8:PACE;
const lightCycle=3.2,halfCycle=lightCycle/2,greenTime=1.16,amberTime=.24;
export function signal(id,key,minute){
 const time=minute+(id*7%13)/10,cycle=Math.floor(time/lightCycle);
 const phase=time-cycle*lightCycle,offset=(key==='a'||key==='d')?0:halfCycle;
 const local=(phase-offset+lightCycle)%lightCycle,green=local<greenTime;
 const color=green?'green':local<greenTime+amberTime?'amber':'red';
 // A pedestrian crosses on the perpendicular green and waits at the other curb until the next cycle.
 const walk=Math.max(0,Math.min(1,(phase-halfCycle)/greenTime));
 return {color,green,wait:green?0:lightCycle-local+.001,walk,cycle};
}
export function tickStreet(s,seconds,working){
 if(!(seconds>0)||!Number.isFinite(seconds))return;
 s.trafficMinute=(s.trafficMinute??s.minute)+seconds/1.5;
 const minutes=seconds*MINUTES_PER_SECOND;
 if(s.mode==='end'){s.minute=Math.min(NEXT_OPEN,s.minute+minutes);return;}
 if(!working){
  // A rider parked off-order is resting. The city and delivery deadlines still advance.
  s.lastMeal+=Math.max(0,Math.min(minutes,CLOSE-s.minute));
 }
 spend(s,minutes,working);
}
export function crossingIncident(rain,random=Math.random){return random()<(rain?.23:.12);}
export function needs(s){
 const meal=Math.max(0,Math.floor(100-(s.minute-s.lastMeal)*100/330));
 const energy=Math.max(0,Math.floor(100-s.strain*100/490));
 return {meal:Math.min(100,meal),energy:Math.min(100,energy),fatigue:100-Math.min(100,energy)};
}
export function spend(s,minutes,work=true){
 if(!Number.isFinite(minutes)||minutes<=0)return;
 const elapsed=Math.max(0,Math.min(minutes,CLOSE-s.minute));
 if(work)s.strain+=elapsed*(weatherAt(s)==='rain'?1.13:1);
 s.minute+=elapsed;
}
