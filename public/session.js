import {byNode,nodes,neighbor,parked,stationId,themes,dispatch} from './city.js';
import {ridePace,weatherAt} from "./conditions.js";
import {terms,accounting,tally} from './rules.js';
import {pickups,handoffs,selectDoor} from './handoffs.js';
import {newStationLife} from './station-life.js';
import {OPEN,CLOSE,DAY_MINUTES,NEXT_OPEN,weatherSeed,workingHours} from './calendar.js';
export const STORE='rider-notes.beta2';
export function fresh(theme='yellow'){
 return {version:3,theme,weatherSeed:weatherSeed(),lastMeal:OPEN,strain:0,crossing:null,job:theme==='red'?'全职':'众包',minute:OPEN,trafficMinute:OPEN,day:1,p:parked(stationId(theme)),scoreBase:5,initialCash:0,initialCount:0,
 serial:0,orders:[],offer:null,activeId:null,waypoint:null,receipts:[],diary:[],visited:[],flags:{},mealBox:'home',shiftIndex:0,shiftStart:0,mode:'city',encounter:null,side:null,
 lottery:Math.floor(Math.random()*1024),step:0,holdAt:null,best:null,life:newStationLife()};
}
export function offerAt(s,rng=Math.random){
 if(s.mode!=='city'||!workingHours(s.minute)||s.orders.length>=2)return null;
 const base=dispatch(s.p,s.minute,s.serial+1,rng,s.orders);base.weather=weatherAt(s);base.travel=Math.ceil((base.leg1+base.leg2)/ridePace(base.weather))+base.signalMinutes;
 const o=terms(base,s.theme,s.minute);
 if(o.due>CLOSE)return null;
 s.serial=o.id;
 o.pickup=pickups[Math.floor(rng()*pickups.length)].key;o.door=selectDoor(byNode.get(o.to).kind,rng);o.job=s.job;
 return o;
}
export function accept(s){
 if(!s.offer||s.mode!=='city'||!workingHours(s.minute)||s.orders.length>=2)return null;
 if(s.minute>=s.offer.due){s.offer=null;return null;}
 const o=s.offer;o.readyAt=o.readyAt??(o.due-o.budget+o.prep);s.orders.push(o);s.activeId=o.id;s.offer=null;s.waypoint=null;s.holdAt=null;return o;
}
export function receipt(s,o){
 if(s.mode==='end'||!workingHours(s.minute)||!o.picked||s.p.to!==null||s.p.at!==o.to||!s.orders.some(v=>v.id===o.id))return null;
 const r={...accounting(o,s.minute),day:s.day,counterMinutes:o.counterMinutes??null,door:o.door,notice:o.notice};s.receipts.push(r);s.orders=s.orders.filter(v=>v.id!==o.id);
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
 s.crossing=null;s.passKey=null;s.holdAt=null;s.life.roadEvent=null;
 s.p=parked(stationId(s.theme));
 return handedOver;
}
export function startDay(s,days=1){
 s.day+=days;s.minute=OPEN;s.trafficMinute=OPEN;s.lastMeal=OPEN;s.strain=0;
 s.mealBox='home';s.packedMeal=false;s.flags.keptDinner=false;
 if(s.flags.nextJob){s.theme=s.flags.nextStation||s.theme;s.job=s.flags.nextJob;}
 delete s.flags.nextJob;delete s.flags.nextStation;
 s.p=parked(stationId(s.theme));s.shiftIndex=s.receipts.length;s.shiftStart=s.diary.length;
 s.crossing=null;s.holdAt=null;s.passKey=null;s.flags.justLeft=null;s.life.roadEvent=null;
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
export function readSave(storage,mode="sandbox"){
 try{
  const saved=JSON.parse(storage.getItem(mode==="career"?STORE+".career":STORE));
  if([2,3].includes(saved?.version)&&themes[saved.theme]&&nodes.includes(saved.p?.at)&&Array.isArray(saved.orders)&&Array.isArray(saved.receipts)){
   const s={...fresh(saved.theme),...saved,version:3};
   restoreClock(s,saved);
   s.life={...newStationLife(),...saved.life};
   s.playMode=mode==='career'?'career':'sandbox';
   s.trafficMinute=Number.isFinite(saved.trafficMinute)?saved.trafficMinute:s.minute;
   if(s.crossing&&(s.p.to!==null||!['w','a','s','d'].includes(s.crossing.key)||neighbor(s.p.at,s.crossing.key)==null))s.crossing=null;
   s.passKey=null;
   if(s.p.to!==null&&!nodes.includes(s.p.to))s.p=parked(s.p.at);
   s.orders=s.orders.filter(o=>byNode.has(o.from)&&byNode.has(o.to)&&handoffs[o.door]);
   if(s.encounter&&!s.orders.some(o=>o.id===s.encounter.id)){s.encounter=null;s.mode='city';}
   if(s.mode==='race')s.mode='city';return s;
  }
  return mode==='career'?null:migrate(JSON.parse(storage.getItem('rider-notes.beta1')));
 }catch{return null;}
}
