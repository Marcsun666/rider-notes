import {MINUTES_PER_SECOND} from './calendar.js';

// Convert map metres travelled per real second into speed on the accelerated game clock.
const metresPerSecondPerKmh=MINUTES_PER_SECOND*60/3.6;
export const paceModes={slow:{label:'慢行',limit:12},normal:{label:'正常',limit:21},fast:{label:'超速',limit:30}};
export const validPace=key=>Object.hasOwn(paceModes,key)?key:'normal';
export const roadKmh=speed=>Math.round(speed/metresPerSecondPerKmh);
export const rideMetresPerSecond=(weather,pace='normal')=>paceModes[validPace(pace)].limit*metresPerSecondPerKmh*(weather==='rain'?.8:1);
export function newMotion(){return {speed:0,heading:null,blockMetres:0,blockSeconds:0};}
export function stopMotion(motion){
 motion.speed=0;motion.heading=null;
}
export function roadStep(speed,target,seconds,braking=false,wet=false){
 const rate=(braking?36:target>speed?15:11)*metresPerSecondPerKmh*(wet?.81:1);
 const t=Math.min(seconds,Math.abs(target-speed)/rate);
 const next=speed+Math.sign(target-speed)*rate*t;
 return {speed:Math.max(0,next),metres:(speed+next)*t*.5+target*(seconds-t)};
}
export const collisionChance=.001;
export function redOutcome(random=Math.random){
 if(random()<collisionChance)return 'collision';
 return random()<.12?'officer':'passed';
}
