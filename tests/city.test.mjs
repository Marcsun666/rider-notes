import test from 'node:test';
import assert from 'node:assert/strict';
import {COLS,ROWS,RIVER,BRIDGES,TUNNEL,sites,nodes,neighbor,direction,intersection,node,idAt,vertex,byNode,parked,route,move,meters,position,navigation,stationId} from '../public/city.js';
import {terms,verifyDelay,appeal,tally,policy} from '../public/rules.js';
import {fresh,offerAt,accept,receipt,readSave} from '../public/session.js';
import {daylight} from '../public/daylight.js';
import {events} from '../public/event-catalog.js';
import {eventEvidence} from '../public/evidence.js';
test('the whole city is reachable, site names and entrances are unique, and the river has three bridges and one tunnel',()=>{
 assert.equal(nodes.length,504);assert.equal(new Set(sites.map(s=>s.name)).size,sites.length);assert.equal(byNode.size,sites.length);
 const seen=new Set([0]),queue=[0];for(const id of queue)for(const k of ['w','a','s','d']){const n=neighbor(id,k);if(n!=null&&!seen.has(n)){seen.add(n);queue.push(n);}}
 assert.equal(seen.size,COLS*ROWS);
 for(let x=0;x<COLS;x++)assert.equal(neighbor(idAt(x,RIVER),'s')!==null,BRIDGES.has(x)||x===TUNNEL);
 assert.equal(BRIDGES.size,3);assert.notEqual(vertex(2,2).y,vertex(3,2).y);
 assert.ok(Object.keys(events).every(id=>eventEvidence[id]));
});
test('navigation follows the shortest actual connected roads and can reverse mid-block',()=>{
 const start=stationId('yellow'),goal=sites.find(p=>p.kind==='twins').id,p=parked(start),plan=route(start,goal);
 assert.equal(plan.meters,route(goal,start).meters);
 for(let i=1;i<plan.path.length;i++){const a=p.at,b=plan.path[i],k=direction(a,b);assert.equal(neighbor(a,k),b);
  const len=meters(a,b);move(p,k,len*.3);assert.equal(p.at,a);assert.equal(p.to,b);
  assert.ok(Math.abs(navigation(p,a).meters-len*.3)<.001);
  move(p,direction(b,a),len*.1);assert.equal(p.to,a);move(p,k,len);assert.equal(p.at,b);}
 assert.equal(p.to,null);assert.equal(navigation(p,goal).meters,0);const n=node(goal);assert.deepEqual(position(p),vertex(n.x,n.y));
});
test('dispatch, pickup, compensation, late review, and wallet use the same rules for each station',()=>{
 for(const theme of Object.keys(policy)){const s=fresh(theme);s.offer=offerAt(s,()=>.43);const o=accept(s);
  assert.equal(o.due,Math.ceil(s.minute)+o.travel+o.prepWait+o.handoffEstimate+policy[theme].buffer+(o.weather==='rain'?2:0));
  assert.ok(o.prepWait>=0&&o.prepWait<=o.prep+6);
  s.offer=offerAt(s,()=>.12);const second=accept(s);assert.notEqual(o.from,second.from);assert.notEqual(o.to,second.to);
  assert.equal(offerAt(s),null);assert.equal(receipt(s,o),null);
  s.p=parked(o.to);assert.equal(receipt(s,o),null);o.picked=true;o.reported=true;o.overwait=5;
  const extra=verifyDelay(o);assert.equal(extra,theme==='orange'?3:0);assert.equal(verifyDelay(o),0);
  s.minute=o.due+1;const r=receipt(s,o);assert.equal(r.fee,o.fee);assert.equal(r.late,1);assert.equal(receipt(s,o),null);assert.equal(s.orders[0].id,second.id);
  assert.equal(tally(s.receipts).score,4.92);assert.equal(appeal(r),true);assert.equal(appeal(r),false);assert.equal(tally(s.receipts).score,5);
  assert.equal(o.fee,Math.round((3.8+2.5*o.leg2/1000)*10)/10);
 }
});
test('legacy saves retain accumulated income, old due times and in-hand meals',()=>{
 const v={version:1,theme:'orange',place:'hospital',income:81,delivered:12,day:3,accepted:15,minute:800,log:[],carrying:[{id:15,picked:true,to:'estate',due:810,fee:7}]};
 const s=readSave({getItem:k=>k.endsWith('beta1')?JSON.stringify(v):null});assert.equal(s.orders[0].due,810);assert.equal(s.initialCash,81);assert.equal(s.orders[0].picked,true);assert.equal(byNode.get(s.orders[0].to).name,'春和里');
});
test('solar cycle wraps midnight and varies continuously at sunset',()=>{
 assert.equal(daylight(720).night,0);assert.equal(daylight(1439).night,1);assert.deepEqual(daylight(0),daylight(1440));
 assert.ok(daylight(1080).night>daylight(1040).night);
});
import {parcels,CURB_SETBACK,onPlot,plotFor} from '../public/parcels.js';
import {plan} from '../public/buildings.js';
import {scenePlate} from '../public/scene-paint.js';
import {signal,expectedLightWaitSeconds,crossingIncident,weatherAt,needs,spend,rideMetresPerSecond} from '../public/conditions.js';
import {MINUTES_PER_SECOND} from '../public/calendar.js';
import {visibility} from '../public/illumination.js';
test('all 432 parcels and every building footprint clear all four road edges, with unique entrance assignment',()=>{
 assert.equal(parcels.length,432);assert.equal(new Set(sites.map(s=>plotFor(s.id))).size,107);
 for(const q of parcels){const pts=[...q.boundary,...plan(q).shape.map(([u,v])=>onPlot(q,u,v))];
  for(let i=0;i<4;i++){const a=q.corners[i],b=q.corners[(i+1)%4],dx=b[0]-a[0],dy=b[1]-a[1];for(const p of pts)assert.ok((dx*(p[1]-a[1])-dy*(p[0]-a[0]))/Math.hypot(dx,dy)>=CURB_SETBACK-1e-6);}}
});
test('both sets of 17 scenes can actually be assigned to a delivery',()=>{
 for(const shop of [false,true]){const pool=sites.filter(s=>shop?s.kind==='shop':['estate','hospital','office'].includes(s.kind));assert.equal(new Set(pool.map(s=>scenePlate(s,shop))).size,17);}
});
test('orthogonal lights never give conflicting greens, rain changes the ride estimate, fatigue and hunger recover independently',()=>{
 for(const id of [1,86,244])for(let m=700;m<707;m+=.035){
  const a=signal(id,'w',m),b=signal(id,'d',m);assert.ok(!(a.green&&b.green));
  if(!a.green)assert.equal(signal(id,'w',m+a.wait).green,true);
 }
 assert.equal(crossingIncident(false,()=>.18),false);assert.equal(crossingIncident(true,()=>.18),false);
 const s=fresh('orange','career');s.weatherSeed=0;while(weatherAt(s)!=='rain')s.weatherSeed++;
 const o=offerAt(s),legs=[route(s.p.at,o.from),route(o.from,o.to)];
 const expected=legs.reduce((v,l)=>v+l.meters/rideMetresPerSecond('rain')+l.path.slice(0,-1).filter(intersection).length*expectedLightWaitSeconds+(l.path.length-1)*.78,0);assert.equal(o.travel,Math.ceil(expected*MINUTES_PER_SECOND));
 spend(s,106);assert.ok(needs(s).fatigue>=21);spend(s,230);assert.equal(needs(s).meal,0);
 s.lastMeal=s.minute;assert.equal(needs(s).meal,100);assert.ok(needs(s).fatigue>30);
 assert.equal(readSave({getItem:k=>k.endsWith('.career')?null:JSON.stringify(s)},'career'),null);
});
test('night lighting is clipped at an intervening wall',()=>{
 const rays=visibility([0,0],50,[[[12,-20],[12,20]]]);assert.ok(rays.some(([x,y])=>Math.abs(y)<.1&&Math.abs(x-12)<.1));
});
