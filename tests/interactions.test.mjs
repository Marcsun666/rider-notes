import test from 'node:test';
import assert from 'node:assert/strict';
import {contactPhase,customerPresent} from '../public/contact.js';
import {counterWait,handoffs} from '../public/handoffs.js';
import {fresh,offerAt,accept,receipt,cash,completed,readSave,STORE} from '../public/session.js';
import {mealOptions,takeBreak} from '../public/meals.js';
import {makeTraffic,advanceCar} from '../public/traffic.js';
import {needs,spend,signal} from '../public/conditions.js';
import {parked,intersection} from '../public/city.js';

test('contact is available en route, then follows who is present at every kind of door',()=>{
 for(const door of Object.keys(handoffs)){
  const s=fresh();s.offer=offerAt(s,()=>.37);const o=accept(s);o.door=door;
  assert.equal(contactPhase(s,o.id),'route');
  s.p=parked(o.from);s.mode='meet';s.encounter={id:o.id,shop:true,stage:0};
  assert.equal(contactPhase(s,o.id),null);
  s.p=parked(o.to);o.picked=true;s.encounter.shop=false;
  for(const stage of [0,1]){
   s.encounter.stage=stage;
   const expected=['quiet','meeting','desk'].includes(door)||(door==='bell'&&!stage);
   assert.equal(contactPhase(s,o.id),expected?'remote':null,door+' '+stage);
   if(customerPresent(door,stage))assert.equal(contactPhase(s,o.id),null);
  }
  receipt(s,o);s.mode='city';assert.equal(contactPhase(s,o.id),null);
 }
});

test('a counter order already on the shelf is ready and an accepted order keeps its quoted deadline',()=>{
 const s=fresh('orange');s.offer=offerAt(s,()=>.39);const due=s.offer.due;
 spend(s,2);const o=accept(s);assert.equal(o.due,due);
 for(const pickup of ['counter','shelf'])assert.deepEqual(counterWait({...o,pickup},s.minute),{minutes:0,extra:0});
 assert.deepEqual(counterWait({...o,pickup:'stove'},o.readyAt+2),{minutes:4,extra:4});
});

test('packed noodles enter the bag and ledger once; only eating restores satiety',()=>{
 const s=fresh('yellow','career');spend(s,100);assert.ok(!mealOptions(s,true).some(v=>v.id==='table'));
 assert.equal(takeBreak(s,'table',true),null);
 s.initialCash=15;const before=s.lastMeal,t0=s.minute;
 assert.ok(takeBreak(s,'pack',true));assert.equal(cash(s),7);assert.equal(s.lastMeal,before);
 assert.equal(s.minute,t0+4);assert.equal(takeBreak(s,'pack',true),null);assert.equal(completed(s),0);
 assert.ok(takeBreak(s,'packed',false));assert.equal(needs(s).meal,100);assert.equal(cash(s),7);assert.equal(takeBreak(s,'packed',false),null);
 assert.ok(takeBreak(s,'box',false));assert.equal(takeBreak(s,'box',false),null);
 spend(s,60);const energy=needs(s).energy;takeBreak(s,'rest',false);assert.ok(needs(s).energy>energy);assert.ok(needs(s).meal<100);
});

test('traffic completes continuous laps, waits for a permissive phase and survives a shift change',()=>{
 const fleet=makeTraffic();assert.ok(fleet.length>20);
 for(const car of fleet.slice(0,12)){
  let previous=null;
  for(let i=0;i<550;i++){const point=advanceCar(car,690+i/50);
   if(previous)assert.ok(Math.hypot(point.x-previous.x,point.y-previous.y)<.09);
   if(intersection(car.a))assert.ok(signal(car.a,car.approach,car.depart).green);
   previous=point;
  }
  const next=advanceCar(car,385);assert.ok(Number.isFinite(next.x+next.y));
 }
});

test('sandbox and the legacy 60-yuan career use independent progress',()=>{
 const sand=fresh(),career=fresh('red');sand.initialCash=12;career.initialCash=29;
 const map=new Map([[STORE,JSON.stringify(sand)],[STORE+'.career',JSON.stringify(career)]]),storage={getItem:k=>map.get(k)};
 assert.equal(cash(readSave(storage)),12);assert.equal(cash(readSave(storage,'career')),29);
 assert.equal(readSave({getItem:()=>null},'career'),null);
});
