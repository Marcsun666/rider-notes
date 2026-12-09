// Distances and speeds are normalized for the fictional street. Time is in seconds.
const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const TIME_STEP = 1 / 60;
const PARKING_START = 0.92;
const EASE_SPEED = 0.54;

const course = Object.freeze([
  { id: "c1", type: "cone", progress: 0.14, lane: 0.03, passSide: "left" },
  { id: "c2", type: "cone", progress: 0.28, lane: -0.06, passSide: "right" },
  { id: "c3", type: "cone", progress: 0.41, lane: 0.06, passSide: "left" },
  { id: "turn", type: "ease", progress: 0.55, lane: -0.75 },
  { id: "c4", type: "cone", progress: 0.69, lane: -0.04, passSide: "right" },
  { id: "c5", type: "cone", progress: 0.81, lane: 0.03, passSide: "left" },
  { id: "bay", type: "stop", progress: 0.96, lane: 0 },
].map(Object.freeze));

const instructions = Object.freeze({
  travel: "向目的地前进。到了入口，松开前进并减速停车。",
  practice: "封闭练习场。看下一只锥桶的绕行方向，稳稳骑过即可。",
  parking: "已到停车区，按住减速或选择「停车」后交接。",
  practiceParking: "停车区到了，减速停稳后可以并看两条轨迹。",
});

function curveAt(progress) {
  return 0.68 * Math.sin(progress * Math.PI * 3) + 0.15 * Math.sin(progress * Math.PI * 8);
}

// A second rider's illustrative line on the same course. It never depends on the player's score or pace.
function referenceLine() {
  const points = [{ progress: 0, lane: 0 }];
  for (const marker of course) {
    const lane = marker.passSide === "left" ? -0.43 : marker.passSide === "right" ? 0.45 : 0;
    points.push({ progress: marker.progress, lane });
  }
  return points.concat({ progress: 1, lane: 0 }).map(Object.freeze);
}
const reference = Object.freeze(referenceLine());
const noMarkers = Object.freeze([]);
const emptyKeys = Object.freeze({});

export function createRide({ district = "shop", race = false, view = "third", saved, onUpdate, onArrive, onCancel } = {}) {
  const practice = Boolean(race);
  const fullSpeedSeconds = practice ? 42 : 20;
  let progress = 0, speed = 0, lane = 0, steer = 0, seconds = 0, penalties = 0, successes = 0;
  let phase = "riding", camera = view === "first" ? "first" : "third";
  let feedback = practice ? instructions.practice : instructions.travel;
  let cursor = 0, nextSample = 0.02, brakingInBay = false;
  const trace = practice ? [Object.freeze({ progress: 0, lane: 0 })] : [];
  let lastMark = null, parkingAccuracy = null;
  let terminalNotified = false;
  if (saved && ["riding","parking"].includes(saved.phase) && Number.isFinite(saved.progress)) {
    ({progress,speed,lane,steer,seconds,penalties,successes,phase,feedback,cursor,nextSample,brakingInBay,lastMark,parkingAccuracy}=saved);
    if(Array.isArray(saved.trace)) trace.splice(0,trace.length,...saved.trace);
  }
  const snapshot=()=>({progress,speed,lane,steer,seconds,penalties,successes,phase,feedback,cursor,nextSample,brakingInBay,lastMark,parkingAccuracy,trace:trace.slice()});

  function getState() {
    const current = {
      district, race: practice, view: camera, phase, progress, speed, lane, steer, seconds, feedback,
      sceneInfo: {
        curve: curveAt(progress), obstacles: practice ? course : noMarkers,
        nextObstacle: practice ? course[cursor] ?? null : null,
        parkingStart: PARKING_START, inParkingZone: progress >= PARKING_START,
      },
    };
    if (practice) Object.assign(current, {
      penalties, successes, score: Math.max(0, 100 - penalties * 12),
      trace: trace.slice(), referenceTrace: reference, lastMark, parkingAccuracy,
    });
    return current;
  }

  function notify() {
    const state = getState();
    // Reserve the terminal event before notifying user code, which may replace or cancel this ride.
    const terminal = !terminalNotified && (phase === "arrived" || phase === "cancelled");
    if (terminal) terminalNotified = true;
    onUpdate?.(state);
    if (terminal) (state.phase === "arrived" ? onArrive : onCancel)?.(state);
    return state;
  }

  function record(marker, passed, detail) {
    if (passed) successes++;
    else penalties++;
    lastMark = Object.freeze({ id: marker.id, passed, feedback: detail, progress: marker.progress, lane });
    feedback = detail;
  }

  function checkCourse() {
    while (cursor < course.length && course[cursor].type !== "stop" && progress >= course[cursor].progress) {
      const mark = course[cursor++];
      if (mark.type === "ease") {
        const eased = speed <= EASE_SPEED;
        record(mark, eased, eased ? "这道弯转得稳，水面没有明显晃动。" : "刚才这道弯略急。下一段再试着提早收一点速度。");
      } else {
        const offset = lane - mark.lane;
        const clear = mark.passSide === "left" ? offset < -0.18 : offset > 0.18;
        const side = mark.passSide === "left" ? "左" : "右";
        record(mark, clear, clear ? "沿指示绕过了锥桶，继续下一段。" : "这一只要从" + side + "边绕，已记下这次路线，可以继续。");
      }
    }
    if (progress >= nextSample) {
      trace.push(Object.freeze({ progress, lane }));
      nextSample += 0.02;
    }
  }

  function advance(dt, keys) {
    if (phase !== "riding" && phase !== "parking") return;
    seconds += dt;
    const throttle = Boolean(keys.w);
    const brake = Boolean(keys.s);
    const turn = Number(Boolean(keys.d)) - Number(Boolean(keys.a));
    steer += (turn - steer) * Math.min(1, 8 * dt);
    const delta = brake ? -1.05 : throttle ? 0.50 : -0.18;
    speed = clamp(speed + delta * dt, 0, 1);
    if (progress >= PARKING_START) {
      // An arrival is deliberate: coasting to a halt alone doesn't complete the handoff.
      if (brake) brakingInBay = true;
      if (throttle && !brake) brakingInBay = false;
    }
    lane = clamp(lane + (1.3 * steer - 0.12 * curveAt(progress)) * speed * dt, -1, 1);
    progress = clamp(progress + speed * dt / fullSpeedSeconds, 0, 1);
    if (practice) checkCourse();
    if (phase === "riding" && progress >= PARKING_START) {
      phase = "parking";
      feedback = practice ? instructions.practiceParking : instructions.parking;
      brakingInBay = brake;
    }
    if (phase === "parking" && brakingInBay && speed < 0.025) {
      phase = "arrived";
      speed = 0;
      steer = 0;
      if (practice) {
        const bay = course[course.length - 1];
        parkingAccuracy = Math.max(0, 1 - Math.abs(lane - bay.lane));
        const centered = parkingAccuracy >= 0.60;
        record(bay, centered, centered ? "停在框里了。看看两条轨迹在哪些转角分开。" : "车停稳了，这次稍微偏出了停车框。两条路线都已记下。");
        trace.push(Object.freeze({ progress, lane }));
        cursor = course.length;
      } else feedback = "车已停稳，可以步行去交接了。";
      progress = 1;
    }
  }

  function runFor(duration, keys) {
    let left = duration;
    while (left > 1e-8 && (phase === "riding" || phase === "parking")) {
      const dt = Math.min(TIME_STEP, left);
      advance(dt, keys);
      left -= dt;
    }
    return notify();
  }

  function tick(dt, keys = emptyKeys) {
    if (phase === "arrived" || phase === "cancelled" || !Number.isFinite(dt) || dt <= 0) return getState();
    // Ignore long gaps from a background tab; callers can keep the scene paused between visible frames.
    if (dt > 1) return getState();
    return runFor(dt, keys ?? emptyKeys);
  }

  function step(verb) {
    if (phase === "arrived" || phase === "cancelled") return getState();
    if (verb === "approach" || verb === "forward") {
      // Stop an accessible stride before a maneuver so the player can choose direction and pace.
      const next = practice ? course[cursor] : null;
      let left = practice ? 4.1 : 2.6;
      const cue = next && next.type !== "stop" && progress < next.progress - 0.023 ? next.progress - 0.023 : 1;
      while (left > 0 && progress < cue && phase !== "arrived") { advance(TIME_STEP, { w: true }); left -= TIME_STEP; }
      return notify();
    }
    if (verb === "left" || verb === "right") return runFor(0.85, { w: true, a: verb === "left", d: verb === "right" });
    if (verb === "slow" && phase === "riding") {
      const next = practice ? course[cursor] : null;
      if (next?.type === "ease" && next.progress - progress < 0.065) {
        // The slow-turn control models easing off, then rolling through at a steady pace.
        while (progress < next.progress && phase === "riding") {
          advance(TIME_STEP, speed > 0.51 ? { s: true } : { w: true });
        }
        return notify();
      }
      return runFor(0.55, { s: true });
    }
    if (verb === "slow" || verb === "stop" || verb === "brake" || verb === "park") return runFor(1.15, { s: true });
    return getState();
  }

  function cancel() {
    if (phase === "cancelled" || phase === "arrived") return getState();
    phase = "cancelled"; speed = 0; steer = 0; feedback = "已停下并离开这段骑行。";
    return notify();
  }

  function setView(value) {
    if (value !== "first" && value !== "third") return getState();
    camera = value;
    return notify();
  }

  return { tick, getState, snapshot, step, cancel, setView };
}
