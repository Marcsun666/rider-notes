import test from 'node:test';
import assert from 'node:assert/strict';
import {OPEN,CLOSE,NEXT_OPEN,weatherAt} from '../public/calendar.js';
import {fresh,closeDay,startDay,offerAt,accept,receipt,readSave,cash,STORE} from '../public/session.js';
import {tickStreet,needs,spend} from '../public/conditions.js';
import {COLS,ROWS,RIVER,bank,idAt,neighbor,parked,stationId,sites,navigation} from '../public/city.js';
import {plotFor} from '../public/parcels.js';
import {plan} from '../public/buildings.js';
import {edgeCell,heightAt} from '../public/outskirts.js';

test('fifty active seconds advance twenty minutes, with an hour from opening to the next opening',()=>{
 const s=fresh('yellow');assert.equal(s.minute,OPEN);
 s.offer=offerAt(s);const o=accept(s);o.picked=true;s.p=parked(o.to);
 tickStreet(s,50,true);assert.equal(s.minute,OPEN+20);
 tickStreet(s,2200,false);assert.equal(s.minute,CLOSE);assert.equal(receipt(s,o),null);
 assert.deepEqual(closeDay(s),[o.id]);assert.deepEqual(closeDay(s),[]);
 assert.equal(cash(s),0);assert.equal(s.p.at,stationId('yellow'));
 assert.equal(offerAt(s),null);assert.equal(accept(s),null);
 tickStreet(s,1350,false);assert.equal(s.minute,NEXT_OPEN);
 startDay(s);assert.equal(s.minute,OPEN);assert.equal(s.day,2);assert.equal(needs(s).energy,100);
});

test('the last offer must fit before closing and an expired offer cannot be accepted',()=>{
 const s=fresh();s.minute=CLOSE-1;assert.equal(offerAt(s),null);assert.equal(s.serial,0);
 s.minute=OPEN;s.offer=offerAt(s);s.minute=s.offer.due;assert.equal(accept(s),null);
 assert.equal(s.offer,null);assert.equal(s.orders.length,0);
 s.minute=CLOSE-1;spend(s,20);assert.equal(s.minute,CLOSE);
});

test('forecasts are stable across saves and wrap overnight, with predominately clear skies across seeds',()=>{
 const s=fresh();let clear=0,count=0;
 for(let seed=0;seed<200;seed++){
  s.weatherSeed=seed;
  for(let minute=OPEN;minute<NEXT_OPEN;minute+=31){s.minute=minute;count++;clear+=Number(weatherAt(s)==='clear');}
  s.minute=NEXT_OPEN;assert.equal(weatherAt(s),weatherAt({...s,day:s.day+1,minute:OPEN}));
 }
 assert.ok(clear/count>.76&&clear/count<.84);
 const restored=readSave({getItem:k=>k===STORE?JSON.stringify({...s,mode:'end'}):null});
 assert.equal(restored.weatherSeed,s.weatherSeed);assert.equal(weatherAt(restored),weatherAt(s));
});

test('a legacy night career retains its meal, cash, door visit, time left and racing card',()=>{
 const s=fresh('red');s.offer=offerAt(s);const o=accept(s);
 s.version=2;s.shift='night';s.startWeather='rain';s.minute=1425;s.lastMeal=1415;o.due=1438;o.readyAt=1427;o.offeredAt=1420;
 s.initialCash=47;s.life.duelEntries=2;s.mode='meet';s.p=parked(o.from);s.encounter={id:o.id,shop:true,stage:0};
 const read=x=>readSave({getItem:k=>k===STORE+'.career'?JSON.stringify(x):null},'career');
 const v=read(s);assert.equal(v.minute,OPEN);assert.equal(v.orders[0].due,OPEN+13);assert.equal(v.orders[0].readyAt,OPEN+2);
 assert.equal(v.lastMeal,OPEN-10);assert.equal(v.mode,'meet');assert.equal(cash(v),47);assert.equal(v.life.duelEntries,2);
 assert.equal(v.version,3);assert.ok(!('startWeather' in v));assert.deepEqual(read(v),v);
});

test('the school has one distinct plot and an entrance accessible from every station',()=>{
 const found=sites.filter(p=>p.name==='世外中学');
 assert.equal(found.length,1);const campus=found[0],plot=plotFor(campus.id);
 assert.equal(plot.site,campus);assert.equal(plan(plot).k,'school');
 for(const theme of ['yellow','red','orange']){
  const nav=navigation(parked(stationId(theme)),campus.id);
  assert.equal(nav.path.at(-1),campus.id);assert.ok(nav.meters>0);
 }
});

test('forest and relief surround all four boundaries, with an open channel continuing at both ends',()=>{
 for(const [x,y] of [[-1,2],[COLS-1,2],[3,-1],[3,ROWS-1],[-3,-3],[COLS+4,ROWS+3]]){
  const cell=edgeCell(x,y);assert.ok(cell&&cell.faces.length===2);assert.ok(cell.bounds.every(Number.isFinite));
  assert.equal(cell,edgeCell(x,y));
 }
 assert.equal(edgeCell(4,3),null);assert.equal(edgeCell(-4,RIVER),null);
 assert.ok(heightAt(-5,-4)>25);assert.equal(heightAt(-1,RIVER+.5),0);
 for(const x of [-10,-4,0,COLS-1,COLS+8])assert.ok(bank(x,true).y-bank(x,false).y>1);
 assert.equal(neighbor(idAt(0,5),'a'),null);assert.equal(neighbor(idAt(COLS-1,6),'d'),null);
});
