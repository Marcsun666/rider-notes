import {COLS,ROWS,RIVER,idAt,node,neighbor,vertex,direction,meters} from './city.js';
import {intersection,signal} from './conditions.js';

const laneOffset=.037,stopDistance=.115;
const point=id=>{const p=node(id);return vertex(p.x,p.y);};
function tangent(a,b){
 const dx=b.x-a.x,dy=b.y-a.y,length=Math.hypot(dx,dy);
 return {x:dx/length,y:dy/length};
}

export function makeTraffic() {
 const fleet=[];
 for(let y=0;y<ROWS-1;y++)for(let x=0;x<COLS-1;x++){
  if(y===RIVER)continue;
  // Additional staggered blocks run in the opposite lane, with a clear block between parallel loops.
  if(y%2===0?x%2!==0:(y%4!==1||x%2!==1))continue;
  let loop=[idAt(x,y),idAt(x+1,y),idAt(x+1,y+1),idAt(x,y+1)];
  if(!loop.every((a,i)=>neighbor(a,direction(a,loop[(i+1)%4]))===loop[(i+1)%4]))continue;
  const id=loop[0];if(y%2===0&&(x+y)%4)loop.reverse();
  const corners=loop.map((at,i)=>{
   const prev=point(loop[(i+3)%4]),center=point(at),next=point(loop[(i+1)%4]);
   const incoming=tangent(prev,center),outgoing=tangent(center,next);
   const stop={x:center.x-incoming.x*stopDistance-incoming.y*laneOffset,y:center.y-incoming.y*stopDistance+incoming.x*laneOffset};
   const exit={x:center.x+outgoing.x*stopDistance-outgoing.y*laneOffset,y:center.y+outgoing.y*stopDistance+outgoing.x*laneOffset};
   return {stop,exit,center};
  });
  fleet.push({id,loop,corners,index:0,start:null});
 }
 return fleet;
}

export function advanceCar(car,minute) {
 function plan(index,arrival) {
  car.index=index;car.a=car.loop[index];car.b=car.loop[(index+1)%car.loop.length];
  car.key=direction(car.a,car.b);car.start=arrival;
  // The signal belongs to the lane the driver is waiting in, including when turning.
  car.approach=direction(car.loop[(index+3)%4],car.a);
  car.depart=arrival+(intersection(car.a)?signal(car.a,car.approach,arrival).wait:0);
  car.end=car.depart+meters(car.a,car.b)/205;
 }
 if(car.start===null||minute<car.start||minute-car.start>20)plan(car.id%4,minute-(car.id%15)*.27);
 while(minute>=car.end)plan((car.index+1)%car.loop.length,car.end);
 const f=Math.max(0,(minute-car.depart)/(car.end-car.depart));
 const progress=f*f*(3-2*f),turn=.22;
 const {stop,exit,center}=car.corners[car.index];
 if(progress<turn){
  const t=progress/turn,u=1-t;
  return {x:u*u*stop.x+2*u*t*center.x+t*t*exit.x,y:u*u*stop.y+2*u*t*center.y+t*t*exit.y,key:t<.5?car.approach:car.key};
 }
 const t=(progress-turn)/(1-turn),end=car.corners[(car.index+1)%4].stop;
 return {x:exit.x+(end.x-exit.x)*t,y:exit.y+(end.y-exit.y)*t,key:car.key};
}
