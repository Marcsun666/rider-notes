import {COLS,ROWS,RIVER,idAt,node,neighbor,vertex,direction,meters} from './city.js';
import {intersection,signal} from './conditions.js';

export function makeTraffic() {
 const fleet=[];
 for(let y=0;y<ROWS-1;y+=2)for(let x=0;x<COLS-1;x+=2){
  if(y===RIVER)continue;
  const loop=[idAt(x,y),idAt(x+1,y),idAt(x+1,y+1),idAt(x,y+1)];
  if(!loop.every((a,i)=>neighbor(a,direction(a,loop[(i+1)%4]))===loop[(i+1)%4]))continue;
  fleet.push({id:loop[0],loop:((x+y)%4?loop.reverse():loop),index:0,start:null});
 }
 return fleet;
}

export function advanceCar(car,minute) {
 function plan(index,arrival) {
  car.index=index;
  car.a=car.loop[index];car.b=car.loop[(index+1)%car.loop.length];
  car.key=direction(car.a,car.b);car.start=arrival;
  car.depart=arrival+(intersection(car.a)?signal(car.a,car.key,arrival).wait:0);
  car.end=car.depart+meters(car.a,car.b)/205;
 }
 if(car.start===null||minute<car.start||minute-car.start>20)plan(car.id%4,minute-(car.id%15)*.27);
 while(minute>=car.end)plan((car.index+1)%car.loop.length,car.end);
 const a=node(car.a),b=node(car.b),u=vertex(a.x,a.y),v=vertex(b.x,b.y);
 const f=Math.max(0,(minute-car.depart)/(car.end-car.depart));
 const t=f*f*(3-2*f);
 return {x:u.x+(v.x-u.x)*t,y:u.y+(v.y-u.y)*t,key:car.key};
}
