import {PACE,SEC_PER_MIN,neighbor} from './city.js';
export const ridePace=w=>w==='rain'?PACE*.8:PACE;
export function weatherAt(s){const blocks=Math.floor(Math.max(0,s.minute-(s.weatherStart??690))/105);return blocks%2===0?(s.startWeather||'clear'):(s.startWeather==='rain'?'clear':'rain');}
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
export function tickStreet(s,seconds,workClock){
 const minutes=seconds/SEC_PER_MIN;
 s.trafficMinute=(s.trafficMinute??s.minute)+minutes;
 if(workClock)spend(s,minutes);
}
export function intersection(id){return ['a','s','w','d'].filter(k=>neighbor(id,k)!=null).length>=3;}
export function crossingIncident(rain,random=Math.random){return random()<(rain?.23:.12);}
export function needs(s){
 const meal=Math.max(0,Math.floor(100-(s.minute-s.lastMeal)*100/330));
 const energy=Math.max(0,Math.floor(100-s.strain*100/490));
 return {meal:Math.min(100,meal),energy:Math.min(100,energy),fatigue:100-Math.min(100,energy)};
}
export function spend(s,minutes,work=true){
 if(!Number.isFinite(minutes)||minutes<=0)return;
 const hour=Math.floor(s.minute/60)%24;const load=hour<6||hour>=22?1.40:1;
 s.minute+=minutes;if(work)s.strain+=minutes*load*(weatherAt(s)==='rain'?1.13:1);
}
