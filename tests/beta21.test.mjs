import test from 'node:test';
import assert from 'node:assert/strict';
import {BRIDGES,COLS,RIVER,TUNNEL,vertex,idAt,parked,stationId} from '../public/city.js';
import {onBridge} from '../public/bridges.js';
import {iso} from '../public/parcels.js';
import {tickStreet,signal} from '../public/conditions.js';
import {makeTraffic,advanceCar} from '../public/traffic.js';
import {fresh,STORE,readSave,cash} from '../public/session.js';
import {createDuel,settleDuel,raceEntry,enterDuel} from '../public/duel.js';
import {stationProgress,promote,doDuty,roadInvitation,joinCover,recordCollision,resolveIncident} from '../public/station-life.js';
import {reflectionEntry} from '../public/reflection.js';
import {sites} from '../public/city.js';

test('every bridge deck meets both banks and supports riding the same arch in either direction',()=>{
 for(const col of BRIDGES.keys()){
  const a=idAt(col,RIVER),b=a+COLS,from=vertex(col,RIVER),to=vertex(col,RIVER+1);
  const span=onBridge(a,b,0).span;
  assert.deepEqual(span.point(0,0),iso(from.x,from.y));assert.deepEqual(span.point(0,1),iso(to.x,to.y));
  for(const t of [.17,.5,.83]){
   assert.ok(Math.abs(onBridge(a,b,t).t-onBridge(b,a,1-t).t)<1e-12);
   assert.ok(span.point(0,t)[1]<iso(from.x*(1-t)+to.x*t,from.y*(1-t)+to.y*t)[1]);
  }
 }
 const tunnel=idAt(TUNNEL,RIVER);
 assert.equal(onBridge(tunnel,tunnel+COLS,.5),null);assert.equal(onBridge(tunnel,tunnel+1,0),null);
});
test('reading a dispatch advances the city clock and traffic even while the rider is parked',()=>{
 const s=fresh();const fleet=makeTraffic();const positions=()=>fleet.map(c=>advanceCar(c,s.trafficMinute));
 const minute=s.minute,position={...s.p},cars=positions();tickStreet(s,2,false);assert.notDeepEqual(cars,positions());assert.deepEqual(position,s.p);
 assert.ok(Math.abs(s.minute-minute-9.6)<1e-8);tickStreet(s,4,true);assert.ok(Math.abs(s.minute-minute-28.8)<1e-8);assert.ok(Math.abs(s.trafficMinute-minute-4)<1e-8);
 const phases=new Set();
 for(let n=0;n<321;n++){
  const a=signal(16,'w',n/100),b=signal(16,'d',n/100);
  assert.equal(a.color,signal(16,'s',n/100).color);assert.ok(!a.green||!b.green);phases.add(a.color+' '+b.color);
 }
 assert.ok(phases.has('amber red')&&phases.has('red amber')&&phases.has('red red'));
});
test('pre-2.1 saves start city traffic at the saved minute and keep existing income',()=>{
 const old=fresh();delete old.trafficMinute;delete old.life;old.initialCash=17;old.minute=1002;old.crossing={key:'nonsense'};
 const loaded=readSave({getItem:k=>k===STORE?JSON.stringify(old):null});
 assert.equal(loaded.trafficMinute,1002);assert.equal(cash(loaded),17);assert.equal(loaded.crossing,null);assert.equal(stationProgress(loaded).grade,0);
});
test('a rider advances through all grades by delivering on different shifts and doing actual duties',()=>{
 const s=fresh();for(let i=1;i<=12;i++)s.receipts.push({id:i,late:0,day:Math.ceil(i/4),theme:'yellow',fee:4});
 assert.ok(promote(s));assert.equal(promote(s),null);
 assert.ok(doDuty(s,'gate'));assert.equal(doDuty(s,'note'),null);
 assert.ok(promote(s));assert.equal(promote(s),null);s.day++;
 assert.ok(doDuty(s,'relay'));assert.ok(promote(s));assert.equal(stationProgress(s).grade,3);s.day++;
 assert.ok(doDuty(s,'rest'));assert.equal(promote(s),null);
 s.theme='red';assert.equal(stationProgress(s).grade,0);assert.equal(doDuty(s,'gate'),null);
 s.theme='yellow';s.p=parked(stationId('red'));assert.equal(stationProgress(s).atDesk,false);
});
test('repair cover is prospective, time limited and pays once; order filing does not credit wages',()=>{
 const s=fresh();s.initialCash=20;const first=recordCollision(s);assert.equal(first.channel,null);assert.ok(joinCover(s,cash(s)));
 assert.equal(joinCover(s,cash(s)),null);assert.equal(resolveIncident(s,first.id,'repair'),null);
 s.orders=[{id:44}];s.day=3;const covered=recordCollision(s);
 const before=cash(s);assert.ok(resolveIncident(s,covered.id,'file'));assert.equal(cash(s),before);
 assert.ok(resolveIncident(s,covered.id,'repair'));assert.equal(cash(s),before+8);assert.equal(resolveIncident(s,covered.id,'repair'),null);
 s.day=4;assert.equal(recordCollision(s).covered,false);
});
test('road invitations are limited by shift, distance and pending deadlines',()=>{
 const s=fresh();s.step=6;const pickRace=()=>{let calls=0;return ()=>calls++===0?.12:.99;};
 assert.equal(roadInvitation(s,'clear',pickRace()).type,'duel');assert.equal(roadInvitation(s,'clear',pickRace()),null);
 s.day++;s.step+=4;assert.equal(roadInvitation(s,'clear',pickRace()),null);s.step+=10;s.orders=[{due:s.minute+3}];
 assert.equal(roadInvitation(s,'rain',pickRace()),null);s.orders=[];s.life.lastDuelDay=s.day;
 assert.notEqual(roadInvitation(s,'rain',pickRace()).type,'duel');
});
test('the sixty-yuan journal uses actual receipts, distinguishes missing old wait data, and retains a snapshot',()=>{
 const s=fresh(),from=sites.find(p=>p.kind==='shop'),to=sites.find(p=>p.kind==='estate');
 s.initialCash=52;s.receipts=[{id:1,day:2,from:from.id,to:to.id,counterMinutes:6,fee:8,late:0,at:720,due:721}];s.day=2;
 const page=reflectionEntry(s);assert.equal(page.balance,60);assert.equal(page.count,1);assert.ok(page.memory.includes(from.name)&&page.memory.includes('6 分钟'));
 s.receipts[0].counterMinutes=null;s.receipts[0].late=3;s.initialCash=70;
 assert.ok(reflectionEntry(s).memory.includes(to.name));assert.equal(page.balance,60);assert.ok(page.memory.includes('6 分钟'));
 s.receipts[0].late=0;assert.ok(!reflectionEntry(s).memory.includes('等了'));
});
test('winning awards exactly three on the local ledger, second place and unfinished heats award zero',()=>{
 const s=fresh();s.initialCash=58;s.life.lastDuelDay=s.day;
 assert.equal(settleDuel(s,{result:null,seconds:8}),null);assert.equal(cash(s),58);
 assert.equal(settleDuel(s,{result:'先到',seconds:30}),3);assert.equal(cash(s),61);assert.equal(s.receipts[0].id,undefined);
 assert.match(reflectionEntry(s).memory,/3 元奖金/);
 assert.equal(settleDuel(s,{result:'先到',seconds:30}),null);assert.equal(s.receipts.length,1);
 s.day++;s.life.lastDuelDay=s.day;assert.equal(settleDuel(s,{result:'后到',seconds:39}),0);assert.equal(cash(s),61);assert.equal(s.life.races,2);
});
test('career entries on game days 1, 4 and 7 exhaust the lifetime card even after quitting, switching stations and reloading',()=>{
 let s=fresh();s.playMode='career';
 const restore=()=>{s=readSave({getItem:k=>k===STORE+'.career'?JSON.stringify(s):null},'career');};
 assert.ok(enterDuel(s));restore();assert.equal(raceEntry(s).attempts,1);
 for(const day of [1,2,3]){s.day=day;assert.equal(enterDuel(s),false);}
 s.theme='red';s.day=4;assert.ok(enterDuel(s));assert.equal(settleDuel(s,{result:'先到',seconds:31}),3);
 s.day=6;assert.equal(enterDuel(s),false);s.day=7;assert.ok(enterDuel(s));restore();s.day=30;
 assert.equal(raceEntry(s).full,true);assert.equal(enterDuel(s),false);assert.equal(raceEntry(s).attempts,3);
 const sand=fresh();for(let day=1;day<=5;day++){sand.day=day;assert.ok(enterDuel(sand));assert.equal(enterDuel(sand),false);}
});
test('older careers count finished heats and logged exits before accepting any new entry',()=>{
 const s=fresh();delete s.playMode;s.life.races=2;s.life.lastDuelDay=8;s.life.settledDuelDay=6;s.day=20;
 s.diary=[{at:'10:00',text:'提前离开赛道，回到原路。'}];
 const restored=readSave({getItem:()=>JSON.stringify(s)},'career');
 assert.equal(restored.playMode,'career');assert.ok(raceEntry(restored).full);assert.equal(enterDuel(restored),false);
});
test('the opponent can finish independently; acceleration, coasting, wet braking and steering respond at fixed timesteps',()=>{
 const dry=createDuel(),wet=createDuel({rain:true});let a,b;
 for(let i=0;i<530;i++){a=dry.tick(1/60,{w:true});b=wet.tick(1/60,{w:true});}
 assert.ok(a.kmh>12&&a.kmh<=25&&a.meters>0);
 const coast=dry.tick(.2,{});assert.ok(coast.speed<a.speed);
 const brake=dry.tick(.5,{s:true});const wetBrake=wet.tick(.7,{s:true});assert.ok(wetBrake.speed>brake.speed);
 const turn=dry.tick(.8,{w:true,d:true});assert.ok(turn.steer>.9);
 const idle=createDuel();for(let i=0;i<55;i++)a=idle.tick(1);assert.ok(a.peerDone);assert.equal(a.meters,0);
 let calls=0;const run=createDuel({onArrive:()=>calls++});for(let i=0;i<60;i++)b=run.tick(1,{w:true});
 assert.equal(b.meters,176);assert.equal(calls,1);
 const small=createDuel(),large=createDuel();for(let i=0;i<480;i++)a=small.tick(1/60,{w:true,d:true});for(let i=0;i<8;i++)b=large.tick(1,{w:true,d:true});
 assert.equal(a.meters,b.meters);assert.ok(Math.abs(a.speed-b.speed)<1e-8);
});
