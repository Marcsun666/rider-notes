import {byNode,nodes,neighbor,parked,stationId,themes,dispatch,remainingOrderMinutes} from './city.js';
import {weatherAt} from './conditions.js';
import {terms,accounting,tally} from './rules.js';
import {handoffs} from './handoffs.js';
import {newStationLife} from './station-life.js';
import {newStory,recordStoryDelivery} from './dispatch-story.js';
import {validPace} from './street-ride.js';
import {OPEN,CLOSE,DAY_MINUTES,NEXT_OPEN,weatherSeed,workingHours} from './calendar.js';
export const STORE='rider-notes.beta2';
export const goals=[60,90,120];
export const saveSlots=[{mode:'sandbox',goal:60},...goals.map(goal=>({mode:'career',goal}))];
export const saveKey=(mode,goal=60)=>mode==='career'?STORE+'.career'+(goal===60?'':'.'+goal):STORE;
export function lastSlot(storage){
 const [mode,value]=String(storage?.getItem(STORE+'.last-mode')||'sandbox').split(':');
 return {mode:mode==='career'?'career':'sandbox',goal:goals.includes(Number(value))?Number(value):60};
}
export function latestSave(storage){
 if(!storage)return null;
 const recent=lastSlot(storage),current=readSave(storage,recent.mode,recent.goal);
 if(current)return current;
 for(const {mode,goal} of saveSlots){const next=readSave(storage,mode,goal);if(next)return next;}
 return null;
}
export function deleteSave(storage,mode,goal=60){
 if(!saveSlots.some(s=>s.mode===mode&&s.goal===goal))return false;
 const key=saveKey(mode,goal),recent=lastSlot(storage);
 if(mode==='sandbox')storage.removeItem('rider-notes.beta1');
 storage.removeItem(key);
 if(key===saveKey(recent.mode,recent.goal)){
  const next=latestSave(storage);
  if(next)storage.setItem(STORE+'.last-mode',next.playMode==='career'?'career:'+next.goal:'sandbox');
  else storage.removeItem(STORE+'.last-mode');
 }
 return true;
}
export function fresh(theme='yellow',playMode='sandbox',goal=60){
 return {version:3,theme,playMode,goal:goals.includes(goal)?goal:60,weatherSeed:weatherSeed(),lastMeal:OPEN,strain:0,crossing:null,job:theme==='red'?'全职':'众包',minute:OPEN,trafficMinute:OPEN,day:1,p:parked(stationId(theme)),scoreBase:5,initialCash:0,initialCount:0,
 serial:0,orders:[],offer:null,activeId:null,waypoint:null,receipts:[],diary:[],visited:[],flags:{},mealBox:'home',shiftIndex:0,shiftStart:0,mode:'city',encounter:null,side:null,
 lottery:Math.floor(Math.random()*1024),step:0,holdAt:null,best:null,life:newStationLife(),
 pace:'normal',story:{...newStory(playMode==='career'),station:stationId(theme)},conversation:null};
}
export const unresolvedComplaint=s=>s.receipts.find(r=>r.complaint&&!r.calledBack);
export function offerAt(s,rng=Math.random){
 if(s.mode!=='city'||!workingHours(s.minute)||s.orders.length>=2||s.orders.length&&unresolvedComplaint(s))return null;
 const first=s.orders[0],weather=weatherAt(s);
 const queueMinutes=first?remainingOrderMinutes(s.p,first,s.minute,weather):0;
 const base=dispatch(first?parked(first.to):s.p,s.minute,s.serial+1,rng,s.orders,weather);
 base.queueMinutes=queueMinutes;base.afterId=first?.id??null;
 const trial=s.story.enabled&&s.story.chapter>=3;
 const o=terms(base,s.theme,s.minute,trial?s.story.cut:0);o.trialOrder=trial;
 if(o.due>CLOSE)return null;
 s.serial=o.id;
 o.job=s.job;
 return o;
}
export function accept(s){
 if(!s.offer||s.mode!=='city'||!workingHours(s.minute)||s.orders.length>=2)return null;
 if(s.minute>=s.offer.due){s.offer=null;return null;}
 if(s.orders.length&&unresolvedComplaint(s)){s.offer=null;return null;}
 const o=s.offer;o.readyAt??=(o.offeredAt??o.due-o.budget)+o.prep;
 const first=s.orders[0];s.orders.push(o);s.activeId=first?.id??o.id;s.offer=null;s.waypoint=null;s.holdAt=null;return o;
}
export function receipt(s,o){
 if(s.mode==='end'||!workingHours(s.minute)||!o.picked||s.p.to!==null||s.p.at!==o.to||!s.orders.some(v=>v.id===o.id))return null;
 const r={...accounting(o,s.minute),day:s.day,counterMinutes:o.counterMinutes??null,door:o.door,notice:o.notice,trialCut:o.trialCut||0};s.receipts.push(r);s.orders=s.orders.filter(v=>v.id!==o.id);
 recordStoryDelivery(s,o,r);
 s.activeId=s.orders[0]?.id??null;s.waypoint=null;return r;
}
export const cash=s=>Math.round((s.initialCash+s.receipts.reduce((a,b)=>a+(b.fee||0),0))*10)/10;
export const shiftCash=s=>Math.round(s.receipts.slice(s.shiftIndex).reduce((a,b)=>a+(b.fee||0),0)*10)/10;
export const ratings=s=>tally(s.receipts,s.scoreBase);
export const completed=s=>s.initialCount+s.receipts.filter(r=>r.id!=null&&r.late!=null).length;

export function closeDay(s){
 if(s.mode==='end')return [];
 const handedOver=s.orders.map(o=>o.id);
 s.mode='end';s.orders=[];s.offer=null;s.activeId=null;s.waypoint=null;s.encounter=null;s.side=null;
 s.crossing=null;s.passKey=null;s.holdAt=null;s.raceSave=null;s.check=null;s.life.roadEvent=null;
 s.p=parked(stationId(s.theme));
 return handedOver;
}
export function startDay(s,days=1){
 s.day+=days;s.minute=OPEN;s.trafficMinute=OPEN;s.lastMeal=OPEN;s.strain=0;
 s.mealBox='home';s.packedMeal=false;s.flags.keptDinner=false;
 if(s.flags.nextJob){s.theme=s.flags.nextStation||s.theme;s.job=s.flags.nextJob;}
 delete s.flags.nextJob;delete s.flags.nextStation;
 s.p=parked(stationId(s.theme));s.story.station=s.p.at;s.shiftIndex=s.receipts.length;s.shiftStart=s.diary.length;
 s.crossing=null;s.holdAt=null;s.passKey=null;s.street='';s.flags.justLeft=null;s.life.roadEvent=null;
 if(days>1)s.flags.tookBreak=true;
 s.mode='city';
}

function restoreClock(s,previous){
 const old=Number.isFinite(previous.minute)?previous.minute:OPEN;
 // An old late shift can have food on the bike. Move that whole appointment to opening,
 // preserving remaining time on the order and time since the rider last ate.
 if(s.mode==='end'){
  s.minute=previous.version===3?Math.max(OPEN,Math.min(NEXT_OPEN,old)):Math.max(OPEN,Math.min(NEXT_OPEN,old<OPEN?old+DAY_MINUTES:old));
 }else if(previous.version!==3){
  const hour=((old%DAY_MINUTES)+DAY_MINUTES)%DAY_MINUTES;
  s.minute=workingHours(hour)?hour:OPEN;
  const delta=s.minute-old;
  s.lastMeal=(Number.isFinite(previous.lastMeal)?previous.lastMeal:old)+delta;
  for(const order of [...s.orders,...(s.offer?[s.offer]:[])]){
   for(const key of ['due','offeredAt','readyAt'])if(Number.isFinite(order[key]))order[key]+=delta;
  }
 }
 delete s.shift;delete s.startWeather;delete s.weatherStart;
}
const oldPlace={shop:'桥头面馆',estate:'春和里',hospital:'仁济门诊楼',crossing:'澄江路口',garage:'老周修车铺',street:'北岸轮渡',home:'石库门弄堂'};
const legacyNode=(name,theme)=>[...byNode.values()].find(p=>p.name===oldPlace[name])?.id??stationId(theme);
function migrate(v){
 if(v?.version!==1||!themes[v.theme]||!Array.isArray(v.carrying)||!Array.isArray(v.log))return null;
 const s=fresh(v.theme);s.p=parked(legacyNode(v.place,v.theme));s.initialCash=Number(v.income)||0;s.initialCount=Number(v.delivered)||0;
 s.day=Number(v.day)||1;s.serial=Number(v.accepted)||0;s.job=v.job||s.job;s.visited=v.visited||[];s.flags=v.flags||{};
 s.diary=v.log.slice(-90).map(l=>({at:l.at||'',text:l.text||''}));
 for(const old of v.carrying.slice(0,2)){
  const o=offerAt(s);o.id=old.id;o.from=legacyNode('shop',v.theme);o.to=legacyNode(old.to,v.theme);o.due=old.due;o.offeredAt=v.minute;o.readyAt=v.minute;o.picked=!!old.picked;o.fee=old.fee;o.door='door';o.pickup='counter';s.orders.push(o);
 }
 s.mode=v.mode==='journal'?'end':'city';restoreClock(s,v);s.trafficMinute=s.minute;
 s.activeId=s.orders[0]?.id??null;s.diary.push({at:'',text:'换了新地图，旧手记、已挣的钱和在途单都带了过来。'});return s;
}
export function readSave(storage,mode='sandbox',goal=60){
 try{
  const saved=JSON.parse(storage.getItem(saveKey(mode,goal)));
  if([2,3].includes(saved?.version)&&themes[saved.theme]&&nodes.includes(saved.p?.at)&&Array.isArray(saved.orders)&&Array.isArray(saved.receipts)){
   const s={...fresh(saved.theme),...saved,version:3};
   restoreClock(s,saved);
   s.life={...newStationLife(),...saved.life};
   s.playMode=mode==='career'?'career':'sandbox';
   s.pace=validPace(saved.pace);
   s.story={...newStory(s.playMode==='career'),station:stationId(saved.theme),...saved.story};
   if(!Array.isArray(s.story.choices)||!Number.isInteger(s.story.chapter)||s.story.chapter<0||s.story.chapter>5){s.story={...newStory(s.playMode==='career'),station:stationId(saved.theme)};s.conversation=null;}
   s.goal=goal;
   if(s.playMode==='sandbox'){s.lastMeal=s.minute;s.strain=0;}
   s.trafficMinute=Number.isFinite(saved.trafficMinute)?saved.trafficMinute:s.minute;
   if(s.crossing&&(s.p.to!==null||!['w','a','s','d'].includes(s.crossing.key)||neighbor(s.p.at,s.crossing.key)==null))s.crossing=null;
   s.passKey=null;
   if(s.p.to!==null&&!nodes.includes(s.p.to))s.p=parked(s.p.at);
   s.orders=s.orders.filter(o=>byNode.has(o.from)&&byNode.has(o.to)&&handoffs[o.door]);
   if(s.encounter&&!s.orders.some(o=>o.id===s.encounter.id)){s.encounter=null;s.mode='city';}
   if(s.mode==='race'&&!['practice','duel'].includes(s.raceSave?.kind))s.mode='city';
   if(s.mode==='check'&&(!['photo','officer'].includes(s.check?.kind)||(s.check.kind==='photo'&&!Number.isFinite(s.check.until)))){s.mode='city';s.check=null;}
   return s;
  }
  return mode==='career'?null:migrate(JSON.parse(storage.getItem('rider-notes.beta1')));
 }catch{return null;}
}
