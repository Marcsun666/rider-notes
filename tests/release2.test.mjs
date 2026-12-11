import test from 'node:test';
import assert from 'node:assert/strict';
import {paceModes,roadKmh,rideMetresPerSecond,roadStep,redOutcome,collisionChance} from '../public/street-ride.js';
import {fresh,offerAt,accept,receipt,readSave,saveKey,closeDay,startDay,unresolvedComplaint,ratings} from '../public/session.js';
import {readyChapter,chapterScene,chooseChapter,recordStoryBlock,recordStoryInjury,buddyMinutes,lateScene,answerLate} from '../public/dispatch-story.js';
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
test('five chapters work without speeding or getting injured and change only subsequent offers',()=>{
 const s=fresh('orange','career');assert.equal(readyChapter(s),0);assert.ok(chooseChapter(s,0,'notes'));assert.equal(chooseChapter(s,0,'screen'),null);
 const a=get(s);s.mode='meet';s.p=parked(a.from);s.encounter={shop:true,id:a.id};assert.equal(readyChapter(s),1);assert.ok(chooseChapter(s,1,'stamp'));a.counterMinutes=4;
 deliver(s,a);assert.deepEqual(s.story.stamp,{id:a.id,wait:4});assert.equal(readyChapter(s),2);
 const pending=get(s),old=pending.due;assert.match(chapterScene(s,2).lines[0],/小周/);chooseChapter(s,2,'context');assert.equal(s.story.cut,1);assert.equal(pending.due,old);
 const trial=get(s);assert.equal(s.activeId,pending.id);assert.equal(trial.trialCut,1);assert.ok(trial.trialOrder);assert.ok(trial.queueMinutes>0);
 deliver(s,pending);assert.equal(readyChapter(s),null);deliver(s,trial);assert.equal(readyChapter(s),3);assert.ok(chooseChapter(s,3,'partner'));assert.equal(buddyMinutes(s,{door:'ward'}),1);assert.equal(buddyMinutes(s,{door:'door'}),0);
 const last=get(s);deliver(s,last);assert.equal(readyChapter(s),4);chooseChapter(s,4,'review');assert.equal(s.story.cut,0);assert.equal(readyChapter(s),null);assert.equal(get(s).trialCut,0);assert.deepEqual(restore(s).story,s.story);
});
test('a real fast road sample survives an unfinished injury handoff but never becomes a delivery',()=>{
 const s=fresh('red','career');chooseChapter(s,0,'screen');const o=get(s);s.mode='meet';s.encounter={id:o.id,shop:true};chooseChapter(s,1,'bag');s.mode='city';
 recordStoryBlock(s,195,2,140);assert.equal(s.story.quickBlocks,0);recordStoryBlock(s,195,1.1,140);assert.equal(s.story.quickBlocks,1);recordStoryInjury(s);closeDay(s);
 assert.equal(s.story.injury.id,o.id);assert.equal(s.story.injury.quick,1);assert.equal(s.story.deliveries,0);assert.equal(s.receipts.length,0);assert.equal(readyChapter(s),2);assert.match(chapterScene(s,2).lines[0],/你第 1 天/);
 chooseChapter(s,2,'ack');assert.equal(s.story.cut,3);startDay(s);const b=get(s);recordStoryBlock(s,295,1.8,140);recordStoryInjury(s);closeDay(s);assert.equal(readyChapter(s),3);assert.match(chapterScene(s,3).lines[1],/我每天都得跑到的数/);chooseChapter(s,3,'alone');assert.equal(buddyMinutes(s,{door:'gate'}),0);assert.equal(readyChapter(s),4);chooseChapter(s,4,'keep');assert.equal(s.story.cut,3);assert.equal(s.story.deliveries,0);assert.ok(b.trialOrder);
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
test('sandbox stays free, and old local saves keep deadlines, money and schema keys',()=>{
 const s=fresh('yellow','sandbox'),o=get(s);recordStoryBlock(s,200,1,140);recordStoryInjury(s);assert.equal(s.story.quickBlocks,0);assert.equal(s.story.injury,null);assert.equal(readyChapter(s),null);
 s.playMode='career';delete s.story;delete s.pace;delete s.conversation;s.initialCash=24.5;const copy=restore(s);assert.equal(copy.pace,'normal');assert.equal(copy.story.enabled,true);assert.equal(copy.story.chapter,0);assert.equal(copy.orders[0].due,o.due);assert.equal(copy.initialCash,24.5);
});
test('a later fast trial can change the next quote once even if a rider was hurt; a stacked order does not inherit someone else’s sample',()=>{
 const s=fresh('orange','career');s.story.chapter=3;s.story.choices=['notes','bag','ack'];s.story.cut=2;s.story.trial={day:1,cut:2,hadQuick:false};
 const o=get(s),second=get(s),old=second.due;for(let x=0;x<2;x++)recordStoryBlock(s,200,1,140);
 assert.equal(o.quickBlocks,2);assert.equal(second.quickBlocks,undefined);
 recordStoryInjury(s);assert.equal(s.story.cut,3);assert.equal(s.story.trial.revised.id,o.id);assert.equal(second.due,old);assert.equal(s.story.deliveries,0);
 recordStoryInjury(s);assert.equal(s.story.cut,3);assert.equal(s.story.trial.revised.afterPeer,false);
});
