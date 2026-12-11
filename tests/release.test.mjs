import test from 'node:test';
import assert from 'node:assert/strict';
import {fresh,readSave,lastSlot,saveKey,latestSave,deleteSave,goals,cash,closeDay,startDay,offerAt,accept,receipt,STORE} from '../public/session.js';
import {needs,spend,tickStreet} from '../public/conditions.js';
import {beginCheck,dueForPhoto,secondsLeft,finishCheck} from '../public/checks.js';
import {daylight} from '../public/daylight.js';
import {createDuel,enterDuel} from '../public/duel.js';
import {createRide} from '../public/ride.js';
import {reflectionEntry,endings} from '../public/reflection.js';
import {byNode} from '../public/city.js';
import {existsSync} from 'node:fs';
const memory=map=>({getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)});
test('all four slots keep independent balances and the legacy career opens at 60',()=>{
 const map=new Map(),storage=memory(map);
 for(const g of goals){const s=fresh('red','career',g);s.initialCash=g-3;map.set(saveKey('career',g),JSON.stringify(s));assert.equal(reflectionEntry(s).goal,g);}
 const sand=fresh();sand.initialCash=5;map.set(saveKey('sandbox'),JSON.stringify(sand));
 assert.equal(cash(readSave(storage)),5);
 for(const g of goals)assert.equal(cash(readSave(storage,'career',g)),g-3);
 map.set(STORE+'.last-mode','career:120');assert.deepEqual(lastSlot(storage),{mode:'career',goal:120});
 map.set(STORE+'.last-mode','career');assert.equal(lastSlot(storage).goal,60);
 assert.equal(saveKey('career',60),STORE+'.career');assert.equal(new Set([...map.keys()]).size,5);
});
test('sandbox never gets hungry or fatigued, including old saves with exhausted stats',()=>{
 const sand=fresh(),career=fresh('yellow','career');sand.strain=800;sand.lastMeal=0;
 for(const s of [sand,career]){spend(s,100);tickStreet(s,350,true);}
 assert.deepEqual(needs(sand),{meal:100,energy:100,fatigue:0});assert.equal(sand.strain,0);
 assert.ok(needs(career).meal<50&&needs(career).fatigue>40);assert.equal(sand.minute,career.minute);
 const restored=readSave(memory(new Map([[STORE,JSON.stringify({...sand,strain:900,lastMeal:5})]])));assert.equal(restored.lastMeal,restored.minute);assert.equal(restored.strain,0);
});
test('delete affects only the selected save, clears its legacy copy and keeps local preferences',()=>{
 const map=new Map([[STORE+'.last-mode','career:90'],['rider-notes.beta1',JSON.stringify({version:1,theme:'yellow',carrying:[],log:[],income:22})],['music','off'],['chat-budget','18']]);
 const storage=memory(map);
 for(const g of goals)map.set(saveKey('career',g),JSON.stringify(fresh('yellow','career',g)));
 assert.equal(cash(readSave(storage)),22);assert.ok(deleteSave(storage,'career',90));assert.equal(readSave(storage,'career',90),null);
 assert.equal(latestSave(storage).playMode,'sandbox');assert.ok(deleteSave(storage,'sandbox'));assert.equal(readSave(storage),null);
 assert.equal(latestSave(storage).goal,60);assert.ok(!deleteSave(storage,'career',17));
 for(const g of [60,120])assert.ok(deleteSave(storage,'career',g));
 assert.equal(latestSave(storage),null);assert.deepEqual([...map.entries()],[['music','off'],['chat-budget','18']]);
});
test('each ending links an original chapter and retains the picture and receipt from the moment the goal was met',()=>{
 assert.deepEqual(goals.map(g=>endings[g].section),['收到','电梯','无限游戏']);
 for(const goal of goals){
  const s=fresh('yellow','career',goal);s.initialCash=goal-1;s.offer=offerAt(s);const order=accept(s);
  order.picked=true;order.counterMinutes=goal===60?5:0;s.p.at=order.to;receipt(s,order);
  const story=reflectionEntry(s),location=byNode.get(goal===60?order.from:order.to);
  assert.ok(story.picture.caption.includes(location.name));assert.ok(existsSync(new URL('../public'+story.picture.src,import.meta.url)));
  const snapshot=structuredClone(story);s.day++;s.minute+=15;s.receipts.push({fee:-5});assert.deepEqual(story,snapshot);
 }
});
test('photo verification uses 30 active seconds and charges exactly once across save and resume',()=>{
 const s=fresh('yellow','career');s.step=3;s.offer=offerAt(s);accept(s);
 assert.ok(dueForPhoto(s,()=>0));assert.ok(beginCheck(s,'photo'));assert.equal(secondsLeft(s),30);
 assert.equal(finishCheck(s,'submit'),null);s.check.stage=2;tickStreet(s,29.2,true);
 const copy=readSave(memory(new Map([[saveKey('career'),JSON.stringify(s)]])),'career');
 assert.equal(secondsLeft(copy),1);assert.match(finishCheck(s,'submit'),/通过/);assert.equal(cash(s),0);
 tickStreet(copy,.81,true);assert.match(finishCheck(copy,'submit'),/3 元/);assert.equal(finishCheck(copy,'timeout'),null);assert.equal(cash(copy),-3);
 assert.equal(dueForPhoto(copy,()=>0),false);assert.equal(copy.orders.length,1);closeDay(copy);startDay(copy);assert.equal(copy.check,null);assert.equal(copy.flags.photoDay,1);
});
test('accepting help transfers only the cited order, preserving the other deadline and wallet',()=>{
 const s=fresh();s.offer=offerAt(s);const first=accept(s);s.offer=offerAt(s);const second=accept(s);
 assert.ok(beginCheck(s,'officer'));assert.equal(finishCheck(s,'relay'),null);s.check.stage=1;
 assert.match(finishCheck(s,'relay'),/接走/);assert.equal(s.activeId,second.id);assert.deepEqual(s.orders,[second]);assert.equal(receipt(s,first),null);assert.equal(cash(s),0);
});
test('restored practice and duel advance exactly like the original simulation',()=>{
 for(const make of [saved=>createDuel({rain:true,saved}),saved=>createRide({race:true,view:'first',saved})]){
  const a=make();for(let i=0;i<100;i++)a.tick(.09,{w:true,a:i%7<2});
  const b=make(JSON.parse(JSON.stringify(a.snapshot())));
  assert.deepEqual(a.getState(),b.getState());for(let i=0;i<17;i++){a.tick(.04,{w:true});b.tick(.04,{w:true});}assert.deepEqual(a.getState(),b.getState());
 }
 const s=fresh('yellow','career',90);assert.ok(enterDuel(s));s.mode='race';s.raceSave={kind:'duel',physics:createDuel().snapshot()};
 const r=readSave(memory(new Map([[saveKey('career',90),JSON.stringify(s)]])),'career',90);
 assert.equal(r.mode,'race');assert.equal(r.life.duelEntries,1);
});
test('morning and evening shadows fall in different directions and rain reduces direct light',()=>{
 const dawn=daylight(420),sunset=daylight(1050),noon=daylight(720),night=daylight(1330);
 assert.ok(dawn.dx<0&&sunset.dx>0);assert.ok(Math.abs(dawn.dx)>Math.abs(noon.dx));assert.ok(noon.altitude>dawn.altitude);
 assert.ok(dawn.dusk>noon.dusk&&night.lamps===1&&night.direct===0);assert.ok(daylight(720,'rain').direct<noon.direct*.3);
 assert.deepEqual(daylight(0),daylight(1440));
});
