import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {routes,play} from '../qa/story-routes.mjs';
import {episodes,starts,sources} from '../public/campaign/network.js';
import {scenes} from '../public/campaign/cast.js';
import {names,roles} from '../public/campaign/people.js';
import {endings} from '../public/campaign/endings.js';
import {freshStory,view,choose,loadStory,STORE,rideNav,rideTick} from '../public/campaign/state.js';
import {priorProof} from '../public/campaign/proof.js';
import {handleWork,newWork,workView} from '../public/campaign/work.js';
import {sites} from '../public/city.js';

test('the seven named people, 27 scenes, nested conversations and 48 distinct five-day jobs resolve',()=>{
 assert.deepEqual(Object.values(names),['周立衡','陆建平','许志远','沈文韬','顾明康','蒋维东','叶晓宁']);assert.equal(Object.keys(episodes).length,27);
 assert.equal(routes.length,48);assert.equal(new Set(routes.map(p=>p.join('/'))).size,48);
 for(const path of routes)assert.deepEqual(path.map(id=>episodes[id].day),[1,2,3,4,5]);
 for(const e of Object.values(episodes)){
  assert.ok(sources[e.source]);for(const name of [e.origin,e.via,...e.ends])assert.ok(sites.some(p=>p.name===name),name);
  assert.ok(existsSync(new URL('../public/art/campaign/'+e.art+'.webp',import.meta.url)));
  const c=scenes[e.id];assert.ok(c.open.length>=4&&c.at.length>=3);assert.equal(c.branches.length,2);
  for(const b of c.branches){assert.ok(b.turns.length>=3);assert.equal(b.replies.length,2);for(const r of b.replies){assert.ok(r.turns.length>=2&&r.mark);for(const t of [...c.open,...c.at,...b.turns,...r.turns,...c.leave])assert.ok(roles[t.role],t.role);}}
 }
});
test('navigate real streets and choose actual dialogue on every itinerary; all 18 playable endings reached',()=>{
 const seen=new Set(),allowances=new Set();
 for(const [i,path] of routes.entries())for(let goal=0;goal<3;goal++){
  const {s}=play(path,goal,(i+goal)%4);assert.deepEqual(s.path,path);assert.equal(s.phase,'ending');assert.equal(s.tickets.length,0);assert.equal(s.history.filter(h=>h.kind==='main').length,5);assert.equal(s.history.filter(h=>h.kind==='road').length,5);
  const x=endings[path.at(-1)][s.ending];assert.ok(x.acts[s.lastAct][1]);seen.add(x.title);allowances.add(s.allowance);
  assert.equal(Math.round(s.cash*10),Math.round(s.receipts.reduce((n,r)=>n+r.fee,0)*10));
  for(const r of s.receipts){assert.equal(r.accepted+r.budget,r.due);assert.ok(r.delivered>=r.accepted);}
  assert.equal(s.receipts[0].due,452);assert.equal(s.receipts[0].budget,32);
 }
 assert.equal(seen.size,18);assert.deepEqual([...allowances].sort(),[28,30]);
});
test('early consent opens a third reply and a private record stays private; save/reload each step',()=>{
 const s=freshStory();Object.assign(s,{episode:'pot',day:2,phase:'at',path:['window','pot'],history:[{day:1,mark:'slip',place:'桥头面馆',label:'留封袋联'}]});
 const doChoice=(s,id)=>{while(view(s).options[0]?.id==='turn')assert.ok(choose(s,'turn'));assert.ok(choose(s,id));};
 assert.match(priorProof(s).origin,/周一/);
 for(const method of ['share','keep']){
  const v=structuredClone(s);doChoice(v,'proof');doChoice(v,method);doChoice(v,'advance');doChoice(v,'0');
  while(view(v).options[0].id==='turn')choose(v,'turn');
  const restored=loadStory({getItem:()=>JSON.stringify(v)});assert.deepEqual(restored,v);
  assert.equal(view(v).options.length,method==='share'?3:2);
  assert.equal(choose(v,'2'),method==='share');if(method==='share'){assert.equal(v.history.at(-1).mark,'slip');assert.equal(view(v).title,episodes.pot.title);}
 }
 s.history=[];while(view(s).options[0].id==='turn')choose(s,'turn');assert.equal(choose(s,'proof'),false);
});
test('standing still, halfway saves and dual deadlines preserve physical and financial state',()=>{
 const s=freshStory();for(let i=0;s.phase==='intro'&&i<8;i++)choose(s,view(s).options[0].id);
 const before=rideNav(s).meters,traffic=s.traffic;rideTick(s,.1,{});assert.equal(rideNav(s).meters,before);assert.ok(s.traffic>traffic);
 for(let i=0;i<100;i++)rideTick(s,.2,{guided:true});
 const stored=loadStory({getItem:k=>k===STORE?JSON.stringify(s):null});assert.deepEqual(stored,s);assert.ok(rideNav(s).meters<before);
 const {s:end}=play(routes.find(p=>p.includes('pair')));const pair=end.receipts.filter(r=>r.day===2);assert.equal(pair.length,2);assert.equal(pair[0].accepted,pair[1].accepted);assert.deepEqual(pair.map(t=>t.budget).sort((a,b)=>a-b),[20,45]);
 for(const kind of ['pay','tickets','lift','sort','archive']){const work=newWork(),model=workView(kind,work,s);assert.ok(model.objects.length>0);assert.equal(handleWork(kind,work,s,'unknown'),false);}
 assert.equal(loadStory({getItem:()=>'{'}),null);
});
