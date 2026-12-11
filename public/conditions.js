import {CLOSE,NEXT_OPEN,MINUTES_PER_SECOND,weatherAt} from './calendar.js';
export {weatherAt} from './calendar.js';
import {collisionChance} from './street-ride.js';
export {rideMetresPerSecond} from './street-ride.js';
const lightCycle=3.2,halfCycle=lightCycle/2,greenTime=1.16,amberTime=.24,secondsPerLightUnit=1.5;
// A uniformly timed arrival waits through half the non-green interval on average if it has to stop.
export const expectedLightWaitSeconds=(lightCycle-greenTime)**2*secondsPerLightUnit/(2*lightCycle);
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
 s.trafficMinute=(s.trafficMinute??s.minute)+seconds/secondsPerLightUnit;
 const minutes=seconds*MINUTES_PER_SECOND;
 if(s.mode==='end'){s.minute=Math.min(NEXT_OPEN,s.minute+minutes);return;}
 if(!working){
  // A rider parked off-order is resting. The city and delivery deadlines still advance.
  s.lastMeal+=Math.max(0,Math.min(minutes,CLOSE-s.minute));
 }
 spend(s,minutes,working);
}
export function crossingIncident(_rain,random=Math.random){return random()<collisionChance;}
export function needs(s){
 if(s.playMode==='sandbox')return {meal:100,energy:100,fatigue:0};
 const meal=Math.max(0,Math.floor(100-(s.minute-s.lastMeal)*100/330));
 const energy=Math.max(0,Math.floor(100-s.strain*100/490));
 return {meal:Math.min(100,meal),energy:Math.min(100,energy),fatigue:100-Math.min(100,energy)};
}
export function spend(s,minutes,work=true){
 if(!Number.isFinite(minutes)||minutes<=0)return;
 const elapsed=Math.max(0,Math.min(minutes,CLOSE-s.minute));
 if(s.playMode==='career'&&work)s.strain+=elapsed*(weatherAt(s)==='rain'?1.13:1);
 s.minute+=elapsed;
 if(s.playMode==='sandbox'){s.strain=0;s.lastMeal=s.minute;}
}
