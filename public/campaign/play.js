import {STORE,freshStory,loadStory,view,choose,moving,rideTick,rideNav,navTarget,episodeOf,currentEnding,personalNote} from './state.js';
import {weekdays,sources,articleURL} from './network.js';
import {person,roles} from './people.js';
import {clock,distanceLabel,direction,roadName,node,horizontal,intersection,neighbor} from '../city.js';
import {signal} from '../conditions.js';
import {createStreet} from '../streets.js';
import {drawMap,makeMap} from '../atlas.js';
import {setupMusic} from '../music.js';
import {button,el,link} from '../ui.js';
const $=id=>document.getElementById(id);
let storage=null;try{storage=localStorage;}catch{}
let s=loadStory(storage)??freshStory(),version=0,auto=false,last=0,painted=-1,charted=-1,savedAt=0,art=-1,navDirty=true;
const held=[],stage=$('story-stage'),canvas=$('road-frame'),map=makeMap(),street=createStreet(canvas);
$('map').append(map);
const book=$('book'),body=$('book-body'),quiet=setupMusic($('music-toggle'),$('soundtrack'),storage);
const sceneNames=['沿河站车棚','桥头面馆后厨','弄堂铁门','门诊货梯','值班室窗台','雨中的桥下','调度桌','家里的餐桌'];
const weather=()=>s.day===2||s.day===4||s.episode==='river'?'rain':'clear';
function save(){try{if(!storage)throw Error();storage.setItem(STORE,JSON.stringify(s));}catch{$('save-error').hidden=false;}}
function stop(){auto=false;held.length=0;if(s.ride)s.ride.speed=0;}
function go(id){
 if(book.open)return;if(id==='notebook'){notebook();return;}
 if(choose(s,id)){stop();save();render();}
}
function setArt(index){
 if(art===index)return;art=index;const img=$('plate');img.src='/art/campaign/'+art+'.webp';img.alt=sceneNames[art];$('picture').dataset.art=art;
}
function row(line){const p=el('p','utterance');p.dataset.role=line.role;p.append(el('b','',person(line.role)),el('span','',line.text));return p;}
function opts(options){
 const rev=version;return options.map(o=>{const b=button(o.label,()=>{if(rev===version)go(o.id);},'');b.dataset.id=o.id;return b;});
}
function rideControls(){
 const bar=$('actions'),follow=button(auto?'靠边停车':'跟随导航',()=>{held.length=0;auto=!auto;if(!auto)s.ride.speed=0;rideControls();},'');
 follow.dataset.id='follow';follow.setAttribute('aria-pressed',String(auto));bar.replaceChildren(follow);
}
function updateRoadInfo(){
 const n=rideNav(s),r=s.ride,p=r.p,key=n.path.length>1?direction(n.path[0],n.path[1]):null;
 $('nav-clock').textContent=clock(s.minute);$('nav-to').textContent=r.to;$('date').textContent=weekdays[s.day-1]+'　'+clock(s.minute);
 $('location').textContent=p.to!==null?roadName(p.at,p.to):horizontal[node(p.at).y];
 const red=key&&p.to===null&&intersection(p.at)&&neighbor(p.at,key)!=null&&!signal(p.at,key,s.traffic).green;
 const status=red?'等灯 · ':auto?'导航中 · ':'';
 $('nav-info').textContent=status+distanceLabel(n.meters);$('due-list').textContent=s.tickets.map(t=>t.to+' '+clock(t.due)).join(' ／ ');
 drawMap(map,p,n,navTarget(s),false);
}
function render(){
 version++;navDirty=true;const v=view(s),road=v.kind==='ride',end=v.kind==='ending',work=v.kind==='work';
 stage.className=road?'road':end?'finished':work?'work':'reading';stage.dataset.phase=s.phase;
 $('navigator').hidden=canvas.hidden=!road;$('picture').hidden=road;$('end-paper').hidden=!end;$('worktable').hidden=!work;
 $('scene-title').textContent=v.title;$('date').textContent=weekdays[s.day-1]+'　'+clock(s.minute);$('location').textContent=v.place;
 const copy=$('copy'),buttons=$('actions');copy.replaceChildren();buttons.replaceChildren();
 if(road){
  copy.append(el('p','guidance','骑到'+s.ride.to+'。可用 WASD 转向，也可以跟随导航，遇灯自动停。'));
  rideControls();street.resize();painted=-1;updateRoadInfo();return;
 }
 setArt(v.art);
 if(end){
  const x=currentEnding(s),out=$('end-paper');out.replaceChildren(el('span','','五天以后　／　'+person(x.role)+'的手记'),el('h2','',x.title),el('p','',v.lines[0].text),el('p','reflection',x.question),...personalNote(s).filter(Boolean).map(t=>el('p','',t)));
  const actions=el('div','book-actions');actions.append(button('翻看这五天',notebook,''),link('回到模式选择','/?modes'));out.append(actions);return;
 }
 if(work){
  $('worktable').replaceChildren(...v.model.objects.map(([label,text])=>{const o=el('div');o.append(el('b','',label),el('p','',text));return o;}));
  copy.append(el('p','guidance',s.work.note||v.model.instruction));
 }else copy.append(...v.lines.map(row));
 buttons.append(...opts(v.options));document.querySelector('.lower').scrollTop=0;
}
function openBook(title){
 stop();save();last=0;quiet(true);$('book-title').textContent=title;body.replaceChildren();if(!book.open)book.showModal();
 if(moving(s))rideControls();
}
function pause(){
 if(book.open||document.hidden)return;openBook('游戏已暂停');
 const actions=el('div','book-actions');actions.append(button('继续',()=>book.close(),''),button('五天手记',notebook,''),link('保存并退出','/?modes'));body.append(actions);
}
function entry(title,paragraphs){
 const f=el('section','book-entry');f.append(el('h3','',title),...paragraphs.map(t=>el('p','',t)));return f;
}
function notebook(){
 openBook('周立衡的手记');
 if(!s.path.length&&!s.receipts.length)body.append(el('p','','第一页只写了两个数。七点接单，七点三十二前送到。'));
 for(let d=1;d<=s.day;d++){
  const id=s.path[d-1],e=id&&episodeOf({episode:id}),rows=s.history.filter(h=>h.day===d),tickets=s.receipts.filter(t=>t.day===d);
  if(!e&&!rows.length&&!tickets.length)continue;
  const text=[...rows.map(h=>clock(h.at)+'　'+h.place+' · '+h.label+(h.minutes?'（'+h.minutes+' 分钟）':'')),...tickets.map(t=>t.from+' → '+t.to+'　约 '+clock(t.due)+'，交餐 '+clock(t.delivered)+'，¥'+t.fee.toFixed(1))];
  const group=entry(weekdays[d-1]+(e?'　'+e.title:''),text);if(e)group.append(el('p','','取材于〈'+e.source+'〉。'+sources[e.source]));body.append(group);
 }
 body.append(el('p','','周立衡等七人为游戏原创角色。人物的相遇、班签、派单数字和结局属于本作演绎。'),link('赖祐萱《外卖骑手，困在系统里》',articleURL));
 const a=el('div','book-actions');a.append(button('合上手记',()=>book.close(),''),link('回到模式选择','/?modes'));body.append(a);
}
$('journal').onclick=notebook;$('hold').onclick=pause;$('close-book').onclick=()=>book.close();
book.addEventListener('close',()=>{last=0;quiet(false);});
window.addEventListener('resize',()=>{if(moving(s)){street.resize();painted=-1;}});
window.addEventListener('pagehide',()=>{stop();save();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){stop();last=0;save();if(moving(s))rideControls();}});
const keys={w:'w',a:'a',s:'s',d:'d',arrowup:'w',arrowleft:'a',arrowdown:'s',arrowright:'d'};
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(k==='p'&&!e.repeat){e.preventDefault();if(book.open)book.close();else pause();return;}
 if(book.open)return;
 if(moving(s)&&keys[k]){e.preventDefault();if(!held.includes(keys[k]))held.push(keys[k]);if(auto){auto=false;rideControls();}return;}
 if(moving(s)&&k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();stop();rideControls();}
});
window.addEventListener('keyup',e=>{const i=held.indexOf(keys[e.key.toLowerCase()]);if(i>=0)held.splice(i,1);});
window.addEventListener('blur',()=>{held.length=0;});
function frame(ms){
 const dt=last?Math.min(.15,(ms-last)/1000):0;last=ms;
 if(!book.open&&!document.hidden&&moving(s)){
  if(rideTick(s,dt,{guided:auto,key:held.at(-1)})){stop();save();render();}
  if(moving(s)){
   if(ms-painted>48||painted<0){painted=ms;street.draw({p:s.ride.p,theme:'yellow',route:rideNav(s),focus:navTarget(s),minute:s.minute,weather:weather(),trafficMinute:s.traffic},ms/1000);}
   if(navDirty||ms-charted>350){navDirty=false;charted=ms;updateRoadInfo();}
   if(ms-savedAt>2200){save();savedAt=ms;}
  }
 }
 requestAnimationFrame(frame);
}
render();save();requestAnimationFrame(frame);
