import test from 'node:test';
import assert from 'node:assert/strict';
import {paceModes,roadKmh,rideMetresPerSecond,roadStep,redOutcome,collisionChance} from '../public/street-ride.js';
import {fresh,offerAt,accept,receipt,readSave,saveKey,closeDay,startDay,unresolvedComplaint,ratings} from '../public/session.js';
import {lateScene,answerLate} from '../public/dispatch-story.js';
import {remainingOrderMinutes,parked} from '../public/city.js';
import {weatherAt} from '../public/calendar.js';
import {terms} from '../public/rules.js';
const restore=s=>readSave({getItem:k=>k===saveKey(s.playMode,s.goal)?JSON.stringify(s):null},s.playMode,s.goal);
const get=s=>{s.offer=offerAt(s,()=>.53);assert.ok(s.offer);return accept(s);};
function deliver(s,o,late=0){s.p=parked(o.to);s.minute=o.due+late;s.mode='meet';o.picked=true;const r=receipt(s,o);s.mode='city';s.encounter=null;return r;}
test('throttle, coasting and brake integrate identically at 20, 30, 60 and 120 Hz',()=>{
 const path=(hz,wet)=>{let speed=0,distance=0;for(const [goal,t,brake] of [[21,2,false],[30,1,false],[0,.5,false],[0,1,true],[12,2,false]]){
  for(let i=0;i<t*hz;i++){const x=roadStep(speed,rideMetresPerSecond(wet?'rain':'clear',Object.keys(paceModes).find(k=>paceModes[k].limit===goal))*(goal?1:0),1/hz,brake,wet);speed=x.speed;distance+=x.metres;assert.ok(speed>=0);}
 }return [distance,speed];};
 for(const wet of [true,false])for(const hz of [20,30,120])for(const [i,v] of path(hz,wet).entries())assert.ok(Math.abs(v-path(60,wet)[i])<1e-6);
 for(const [key,{limit}] of Object.entries(paceModes))assert.equal(roadKmh(rideMetresPerSecond('clear',key)),limit);
 const v=rideMetresPerSecond('clear');assert.ok(roadStep(0,v,.5).speed<roadStep(0,v,1).speed);assert.ok(roadStep(v,0,.25,true).speed<roadStep(v,0,.25).speed);assert.ok(roadStep(v,0,.25).metres>0);
});
test('one collision in a thousand evenly spaced red-light rolls, with a separate police draw',()=>{
 assert.equal(collisionChance,1/1000);let hits=0;
 for(let i=0;i<1000;i++){let n=0;const outcome=redOutcome(()=>++n===1?i/1000:.99);hits+=Number(outcome==='collision');assert.equal(n,outcome==='collision'?1:2);}assert.equal(hits,1);
 for(const [samples,expected] of [[[.001,.1199],'officer'],[[.001,.12],'passed'],[[.00099],'collision']])assert.equal(redOutcome(()=>samples.shift()),expected);
});
test('two-order quote includes the outstanding order and wet roads add two minutes of reserve',()=>{
 const s=fresh('red','career'),one=get(s);const two=offerAt(s,()=>.31);
 assert.equal(two.afterId,one.id);assert.equal(two.queueMinutes,remainingOrderMinutes(s.p,one,s.minute,weatherAt(s)));assert.ok(two.queueMinutes>0);
 assert.equal(two.due,Math.ceil(s.minute)+two.travel+two.prepWait+two.handoffEstimate+two.buffer+two.queueMinutes);
 const clear=terms({...two,weather:'clear'},'red',s.minute),rain=terms({...two,weather:'rain'},'red',s.minute);assert.equal(rain.buffer-clear.buffer,2);
});
test('late order reply is one-time; unresolved feedback restricts a second order but permits a first',()=>{
 const s=fresh('orange','career'),o=get(s),r=deliver(s,o,4);r.counterMinutes=6;assert.equal(r.late,4);assert.equal(ratings(s).points,69);assert.equal(ratings(s).score,4.92);
 assert.match(lateScene({...r,door:'quiet'}).speaker,/留言/);assert.match(lateScene({...r,door:'gate'}).speaker,/门口/);assert.match(answerLate(r,'leave'),/回访/);assert.equal(answerLate(r,'listen'),null);assert.equal(unresolvedComplaint(s),r);
 const next=get(s);assert.equal(offerAt(s),null);assert.equal(restore(s).orders[0].id,next.id);r.calledBack=true;assert.ok(offerAt(s));assert.equal(ratings(s).score,4.92);
 for(const action of ['listen','explain','leave']){const brief={late:1,door:'door',counterMinutes:5};assert.ok(answerLate(brief,action));assert.equal(brief.complaint,false);}
});
test('saved chapter retires while accepted deadlines, cash, previous choices and late replies survive',()=>{
 for(const mode of ['career','sandbox']){
  const s=fresh('yellow',mode),o=get(s);s.initialCash=24.5;s.story={enabled:true,chapter:3,choices:['notes','stamp','context'],cut:2};s.conversation={kind:'chapter',id:2};delete s.pace;
  const v=restore(s);assert.equal(v.conversation,null);assert.equal(v.pace,'normal');assert.equal(v.story.enabled,false);assert.deepEqual(v.story.choices,s.story.choices);assert.equal(v.orders[0].due,o.due);assert.equal(v.initialCash,24.5);
  v.conversation={kind:'late',id:12};assert.deepEqual(restore(v).conversation,v.conversation);assert.equal(get(v).trialCut,0);assert.equal(fresh('yellow',mode).story,undefined);
 }
});
