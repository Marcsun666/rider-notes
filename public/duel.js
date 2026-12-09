// Two timed lanes in a closed yard. World units are metres, seconds and metres per second.
const length=176,step=1/120,laneWidth=1.75;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const bendAt=m=>.041*Math.sin(m/15)-.019*Math.sin(m/7.5);
const bike=x=>({x,v:0,sideSpeed:0,steer:0,m:0,finished:null});
export const duelPrize=3;
export function raceEntry(s){
 const life=s.life,career=s.playMode==='career',last=life.lastDuelDay||0;
 // Older saves recorded finishes and the most recent entry, including an unfinished one.
 const exits=s.diary.filter(l=>l.text==='提前离开赛道，回到原路。').length;
 const recent=last&&life.settledDuelDay!==last?1:0;
 const attempts=life.duelEntries??(life.races||0)+Math.max(exits,recent);
 const next=last?last+(career?3:1):1,full=career&&attempts>=3;
 return {attempts,next,full,available:!full&&s.day>=next};
}
export function enterDuel(s){
 const entry=raceEntry(s);
 if(!entry.available||s.mode!=='city'||s.p.to!==null||s.crossing)return false;
 s.life.duelEntries=entry.attempts+1;s.life.lastDuelDay=s.day;return true;
}
export function raceSchedule(s){
 const {attempts,next,full,available}=raceEntry(s);
 if(full)return '职业生涯已参加 3 / 3 场，双骑赛已结束。';
 const count='职业生涯已参加 '+attempts+' / 3 场。';
 return count+(available?'现在可参赛，进场就计一次。':'下次可在第 '+next+' 天进场。');
}
export function duelGap(state){
 const difference=Math.round(state.meters-state.peerMeters);
 return difference===0?'并排':difference>0?'领先 '+difference+' 米':'落后 '+(-difference)+' 米';
}
export function settleDuel(s,result){
 if(s.life.lastDuelDay!==s.day||s.life.settledDuelDay===s.day||!['先到','后到'].includes(result.result)||!(result.seconds>0))return null;
 s.life.settledDuelDay=s.day;s.life.races++;
 s.life.bestSeconds=Math.min(s.life.bestSeconds??Infinity,result.seconds);
 const prize=result.result==='先到'?duelPrize:0;
 if(prize)s.receipts.push({day:s.day,fee:prize,note:'双骑计时 · 场地赛头名奖金'});
 return prize;
}
export function createDuel({rain=false,saved,onArrive}={}){
 const player=bike(-.50),peer=bike(.5),grip=rain?2.35:3.5,top=6.94;
 let elapsed=-3,remainder=0,ended=false;
 if(saved?.player&&saved.peer&&Number.isFinite(saved.elapsed)){
  Object.assign(player,saved.player);Object.assign(peer,saved.peer);elapsed=saved.elapsed;remainder=saved.remainder||0;
 }
 const snapshot=()=>({player:{...player},peer:{...peer},elapsed,remainder});
 function travel(b,dt,gas,brake,turn,left,right){
  if(b.finished!==null)return;
  b.steer+=(turn-b.steer)*(1-Math.exp(-dt*5));
  const curve=bendAt(b.m),edge=Math.max(0,Math.abs(b.x-(left+right)/2)-.32);
  const drive=gas*2.05*Math.max(0,1-(b.v/top)**2);
  const drag=.105+.0065*b.v*b.v+edge*5.6;
  const corner=b.v*b.v*curve,available=Math.sqrt(Math.max(.36,grip*grip-Math.min(grip,Math.abs(corner))**2));
  b.v=clamp(b.v+(drive-drag-brake*available)*dt,0,top);
  b.sideSpeed+=(clamp(b.steer*b.v*.68,-grip,grip)-corner-b.sideSpeed*2.3)*dt;
  b.x=clamp(b.x+b.sideSpeed*dt/laneWidth,left,right);
  if((b.x===left&&b.sideSpeed<0)||(b.x===right&&b.sideSpeed>0)){b.sideSpeed=0;b.v=Math.max(0,b.v-.85*dt);}
  if(b.m+b.v*dt>=length){b.finished=elapsed-dt+(length-b.m)/Math.max(.01,b.v);b.m=length;}
  else b.m+=b.v*dt;
 }
 function frame(){
  elapsed+=step;if(elapsed<=0)return;
  const aim=.53+.09*Math.sin(peer.m/12),turn=clamp((aim-peer.x)*4-peer.sideSpeed*.8+bendAt(peer.m)*peer.v/.68,-1,1);
  const pace=(rain?4.95:5.35)+.42*Math.cos(peer.m/11);
  travel(peer,step,peer.v<pace?1:.16,peer.v>pace+.22?.32:0,turn,.08,.96);
  travel(player,step,controls.w?1:0,controls.s?1:0,Number(!!controls.d)-Number(!!controls.a),-.96,-.08);
 }
 let controls={};
 function state(){
  return {duel:true,view:'first',progress:player.m/length,speed:player.v/top,kmh:Math.round(player.v*3.6),
   lane:player.x,steer:player.steer,seconds:Math.max(0,elapsed),countdown:Math.max(0,Math.ceil(-elapsed)),
   meters:Math.round(player.m),length,rain,peerMeters:Math.round(peer.m),peerProgress:peer.m/length,peerLane:peer.x,
   peerDone:peer.finished!==null,result:player.finished===null?null:(peer.finished===null||player.finished<=peer.finished?'先到':'后到'),
   sceneInfo:{curve:bendAt(player.m+9)*14,obstacles:[{type:'finish',progress:1,lane:0}]}};
 }
 return {getState:state,snapshot,cancel(){ended=true;},tick(dt,keys={}){
  if(ended||!(dt>0&&dt<=1))return state();
  controls=keys;remainder+=dt;
  while(remainder+1e-10>=step&&!ended){
   remainder-=step;frame();
   if(player.finished!==null){ended=true;onArrive?.({...state(),seconds:player.finished});}
  }
  return state();
 }};
}
