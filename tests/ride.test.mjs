import test from "node:test";
import assert from "node:assert/strict";
import { createRide } from "../public/ride.js";

const frames = (ride, seconds, keys, hz = 60) => {
  for (let i = 0; i < Math.round(seconds * hz); i++) ride.tick(1 / hz, keys);
  return ride.getState();
};

test("a street handoff needs deliberate parking after travelling the route", () => {
  const events = [];
  const ride = createRide({ onArrive: s => events.push(s) });
  frames(ride, 1.5, { s:true });
  assert.equal(ride.getState().phase, "riding");
  const parking = frames(ride, 22, { w:true });
  assert.equal(parking.phase, "parking");
  const resting = frames(ride, 7, {});
  assert.equal(resting.phase, "parking"); assert.equal(resting.speed, 0);
  ride.tick(1/60,{s:true}); ride.tick(1/60,{s:true}); ride.cancel();
  assert.equal(events.length, 1); assert.equal(events[0].speed, 0);
  assert.ok(!("score" in events[0])); assert.ok(!("trace" in events[0]));
  assert.ok(resting.sceneInfo.inParkingZone);
});

test("ordinary and course rides meet their separate duration budgets; pointer FPS changes no result", () => {
  for (const [race,low,high] of [[false,15,30],[true,35,60]]) {
    const totals = [];
    for (const hz of [30,60,120]) {
      const ride = createRide({ race });
      for (let i=0; i<hz*70 && ride.getState().phase !== "arrived"; i++) {
        ride.tick(1/hz, ride.getState().phase === "parking" ? {s:true} : {w:true});
      }
      const final = ride.getState();
      assert.equal(final.phase,"arrived"); assert.ok(final.seconds>=low && final.seconds<=high);
      totals.push(final.seconds);
    }
    assert.ok(Math.max(...totals)-Math.min(...totals)<.1);
  }
});

test("street and closed practice both work entirely through discrete controls", () => {
  for (const race of [false,true]) {
    const ride=createRide({race,district:"hospital",view:"first"});
    ride.step("approach");
    const before=ride.getState().lane;
    ride.step("left"); assert.ok(ride.getState().lane<before);
    ride.step("right");
    for(let i=0;i<100 && ride.getState().phase==="riding";i++)ride.step("approach");
    assert.equal(ride.getState().phase,"parking");
    const end=ride.step("stop");
    assert.equal(end.phase,"arrived"); assert.equal(end.district,"hospital");assert.equal(end.view,"first");
    if(race) {
      assert.ok(end.trace.length>20); assert.ok(end.referenceTrace.length>3);
      assert.ok(end.penalties>0); assert.ok(end.score<100); assert.equal(end.lastMark.id,"bay");
    }
  }
});

test("course direction changes the result of a cone; each marker is evaluated once", () => {
  const ride=createRide({race:true});
  while(ride.getState().progress<.112)ride.tick(1/60,{w:true});
  frames(ride,1.4,{w:true,a:true});
  const at=ride.getState();
  assert.equal(at.lastMark.id,"c1"); assert.ok(at.lastMark.passed);
  const count=at.successes+at.penalties;
  ride.step("stop");ride.step("stop");
  assert.equal(ride.getState().successes+ride.getState().penalties,count);
  assert.ok(ride.getState().sceneInfo.nextObstacle.progress>at.progress);
});

test("invalid deltas and background-tab jumps pause; leaving cancels once without arriving", () => {
  let cancels=0,arrivals=0;
  const ride=createRide({race:true,onCancel:()=>cancels++,onArrive:()=>arrivals++});
  for(const dt of [-.1,NaN,Infinity,30])ride.tick(dt,{w:true});
  assert.equal(ride.getState().seconds,0);
  const copy=ride.getState();copy.trace.push({lane:1});
  assert.equal(ride.getState().trace.length,1);
  ride.setView("first");assert.equal(ride.getState().view,"first");
  ride.cancel();ride.cancel();frames(ride,2,{w:true});ride.step("approach");
  assert.equal(ride.getState().phase,"cancelled");assert.equal(cancels,1);assert.equal(arrivals,0);
});

test("step mode lets a player ease through the marked bend and park without a timer race", () => {
  const ride = createRide({ race:true });
  let s=ride.getState();
  for (let tries=0; tries<55 && s.sceneInfo.nextObstacle?.id!=="turn"; tries++) s=ride.step("approach");
  while(s.progress<.526) s=ride.step("approach");
  s=ride.step("slow");
  assert.equal(s.lastMark.id,"turn"); assert.ok(s.lastMark.passed);
  while(s.phase==="riding") s=ride.step("approach");
  s=ride.step("stop");
  assert.ok(s.parkingAccuracy>=0 && s.parkingAccuracy<=1); assert.ok(s.referenceTrace.every(v=>Number.isFinite(v.lane)));
});
