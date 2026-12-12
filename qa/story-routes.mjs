import {fileURLToPath} from 'node:url';
import {episodes,starts} from '../public/campaign/network.js';
import {freshStory,view,choose,moving,rideTick,loadStory,STORE} from '../public/campaign/state.js';
import {scenes} from '../public/campaign/cast.js';
import {roadside,nights} from '../public/campaign/days.js';
import {thresholds,endings} from '../public/campaign/endings.js';
export const routes=[];
function descend(path,id){const next=[...path,id];if(episodes[id].next.length)for(const to of episodes[id].next)descend(next,to);else routes.push(next);}
for(const id of starts)descend([],id);
export function play(path,goal=1,seed=0){
 const s=freshStory(),rule=thresholds[path.at(-1)],closing=path.at(-1);let seconds=0,chars=0,actions=0,checkpoints=0,roads=0;
 const wanted=mark=>goal===0?rule.past.includes(mark):!rule.past.includes(mark);
 function select(options,pred){const found=options.map((o,i)=>pred(o)?i:-1).filter(i=>i>=0);return found.length?found[seed%found.length]:seed%options.length;}
 for(let i=0;i<50000;i++){
  if(moving(s)){
   const old=s.phase;let ticks=0;while(s.phase===old&&ticks++<3000){rideTick(s,.25,{guided:true});seconds+=.25;}
   if(s.phase===old)throw Error('骑行没有到达 '+s.episode+' '+old+' '+JSON.stringify(s.ride));
   roads++;continue;
  }
  const v=view(s);chars+=v.lines.reduce((n,l)=>n+l.text.length,0);
  if(s.phase==='ending')return {s,seconds,chars,actions,roads,checkpoints,minutes:(seconds+chars/300*60+actions*1.35)/60};
  if(!v.options.length)throw Error('empty '+s.phase);
  let id=v.options[0].id;
  if(id!=='turn'){
   if(v.options.length>1)chars+=v.options.reduce((n,o)=>n+o.label.length,0);
   switch(s.phase){
   case 'fork':id=path[s.day-1];break;
   case 'work':{
    const ids=v.options.map(o=>o.id);id=ids.find(i=>['finish','next-stop','ready'].includes(i))??ids[0];break;}
   case 'at':case 'roadTalk':{
    const list=s.phase==='at'?scenes[s.episode].branches:roadside[s.day-1].branches;
    const check=s.day===5&&s.phase==='at'?m=>goal===2?rule.last.includes(m):!rule.last.includes(m):wanted;
    id=String(select(list,b=>b.replies.some(r=>check(r.mark))));break;}
   case 'exchange':case 'roadExchange':{
    const main=s.phase==='exchange',list=main?scenes[s.episode].branches[s.branch].replies:roadside[s.day-1].branches[s.sideBranch].replies;
    const check=s.day===5&&main?m=>goal===2?rule.last.includes(m):!rule.last.includes(m):wanted;
    id=String(select(list,r=>check(r.mark)));break;}
   case 'night':id=String(select(nights[s.day-1].options,o=>wanted(o.mark)));break;
   case 'echo':id=String(seed%2);break;
   }
  }
  const snap=JSON.stringify(s);if(!loadStory({getItem:k=>k===STORE?snap:null}))throw Error('断档 '+s.phase);
  if(!choose(s,id))throw Error('无效动作 '+s.phase+' '+id+' '+closing);
  checkpoints++;actions++;
 }
 throw Error('回路');
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const results=routes.map((path,i)=>play(path,1,i)),drives=results.map(r=>r.minutes).sort((a,b)=>a-b);
 const reach=new Set();for(const path of routes)for(let g=0;g<3;g++){const r=play(path,g,g);reach.add(endings[r.s.episode][r.s.ending].title);}
 console.log(JSON.stringify({routes:routes.length,endings:reach.size,minutesMin:+drives[0].toFixed(1),median:+((drives[23]+drives[24])/2).toFixed(1),minutesMax:+drives.at(-1).toFixed(1),avgRide:Math.round(results.reduce((a,r)=>a+r.seconds/60,0)/48),meanCharacters:Math.round(results.reduce((a,r)=>a+r.chars,0)/48),endNames:[...reach]},null,1));
}
