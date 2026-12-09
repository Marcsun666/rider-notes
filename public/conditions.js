import {PACE,neighbor} from './city.js';
export const ridePace=w=>w==='rain'?PACE*.8:PACE;
export function weatherAt(s){const blocks=Math.floor(Math.max(0,s.minute-(s.weatherStart??690))/105);return blocks%2===0?(s.startWeather||'clear'):(s.startWeather==='rain'?'clear':'rain');}
export function signal(id,key,minute){
 const horizontal=key==='a'||key==='d',phase=(minute+(id*7%13)/10)%2.6;
 const green=horizontal?phase<1.17:phase>=1.30&&phase<2.47;
 const wait=horizontal?2.6-phase:phase<1.30?1.30-phase:3.9-phase;
 return {green,wait:green?0:wait+.012};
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
