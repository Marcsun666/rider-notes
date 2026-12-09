import {drawScene} from './art.js';
import {events,openEvent} from './events.js';
import {createRide} from './ride.js';

const $=id=>document.getElementById(id);
const canvas=$('scene'), dock=$('dock'), dialog=$('modal'), world=$('world');
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
function btn(label,fn,cls='action'){const b=el('button',cls,label);b.type='button';b.onclick=fn;return b;}
const themes={
 yellow:['美困','这一单晚了，去看结算。','超时单可查看配送收入和服务记录。不同岗位的考核有差别。'],
 orange:['逃宝闪购','汤还没好，记下到店时间。','商家出餐慢可以报备。核实后，这一单才补时。'],
 red:['东京外卖','你准备跑哪一种班？','全职和兼职分别查看岗位和保障说明。实际能否理赔要看具体情况。']
};
const places={station:'沿河配送站',shop:'桥头面馆',hospital:'医院外科楼',estate:'春和里',crossing:'柳桥路口',garage:'老周修车铺',street:'河边老街',home:'家里'};
const links={station:['shop','garage','street'],shop:['hospital','crossing','estate'],hospital:['estate','street','shop'],estate:['shop','home','crossing'],crossing:['estate','shop','station'],garage:['station','street','shop'],street:['home','station','crossing'],home:['station','shop','street']};
const classroom=new URLSearchParams(location.search).get('demo')==='two-orders';
const STORE=classroom?'rider-notes.demo':'rider-notes.beta1',article='https://www.peopleapp.com/rmharticle/30019329152';
function blank(){
 const rnd=crypto.getRandomValues(new Uint32Array(1))[0];
 return {version:1,theme:'yellow',job:'众包',day:1,minute:690,place:'station',income:0,shiftIncome:0,delivered:0,accepted:0,carrying:[],history:[],flags:{},visits:{},visited:[],log:[],view:'third',relationship:0,roll:rnd%2048,sequence:rnd%1237,mode:'hub',active:null,local:null,finalLine:'',online:false};
}
function load(){
 try{const d=JSON.parse(localStorage.getItem(STORE));if(!d||d.version!==1||!places[d.place]||!themes[d.theme]||!Array.isArray(d.log)||!Array.isArray(d.carrying))return null;
 const fresh=Object.assign(blank(),d);if(fresh.mode==='ride'||fresh.mode==='race')fresh.mode='hub';if(fresh.mode==='event'&&!events[fresh.active])fresh.mode='hub';return fresh;}catch{return null;}
}
let existing=load(),s=existing||blank(),screen='title',ev=null,ride=null,rideState=null,localArt={},toastTimer,pendingId=null,paused=false,clock=0,lastFrame=0,lastPaint=0,lastReadout='',controls={},recordEl=null,homeOffer='',storeWarn=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const clockTime=()=>String(Math.floor(s.minute/60)%24).padStart(2,'0')+':'+String(s.minute%60).padStart(2,'0');
function persist(){if(classroom)return;try{localStorage.setItem(STORE,JSON.stringify(s));existing=s;}catch{if(!storeWarn){storeWarn=true;notify('这台设备暂时不能保存，仍可以玩完这一班。');}}}
function notify(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3100);}
function log(t){if(!t)return;s.log.push({day:s.day,at:clockTime(),text:t});if(s.log.length>160)s.log.shift();}
function tickTime(n){s.minute+=Math.max(0,Math.round(n)||0);}
function show(which){screen=which;world.dataset.screen=which;$('intro').hidden=which!=='title';$('scene-head').hidden=which==='title';dock.hidden=which==='title';dock.className='';dock.replaceChildren();lastReadout='';recordEl=null;}
function heading(top,title,sub=''){ $('eyebrow').textContent=top;$('location').textContent=title;$('hud').textContent=sub;}
function summary(){return '第 '+s.day+' 班　'+clockTime()+'　·　'+(s.carrying.length?s.carrying.length+' 份餐在手':'手上没单');}
function foot(left='根据《人物》新闻特稿改编',right='约 15 分钟 · 可中途存档'){ $('foot-left').textContent=left;$('foot-right').textContent=right;}
function row(){const r=el('div','actions');dock.append(r);return r;}
function hint(t){const h=el('div','dock-sub',t);dock.append(h);return h;}
function openPaper(title){const p=$('modal-content');p.replaceChildren();const h=el('h2',null,title);h.id='modal-title';p.append(h);if(!dialog.open)dialog.showModal();controls={};paused=true;return p;}
function closePaper(){if(dialog.open)dialog.close();}
dialog.addEventListener('close',()=>{paused=false;controls={};});$('close').onclick=closePaper;
function para(p,t){p.append(el('p',null,t));}
function link(p,label,href){const a=el('a',null,label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';p.append(a);}
function origin(){
 const p=openPaper('这条街从哪里来');para(p,'赖祐萱在《人物》2020 年的报道里写了骑手面对的等餐、等梯、时间和收入。游戏把几位骑手的经历放进同一片虚构街区。');link(p,'阅读《外卖骑手，困在系统里》',article);
 para(p,'带「2020 报道回看」的餐签保存当时的处境。开局三家站点用了虚构名称，当代规则另有出处。');link(p,'查看三家站点和练习场的资料','/sources.html');para(p,'课堂演示可以直接从两份餐签开始，独立于个人存档。');link(p,'进入 30 秒双单演示','/?demo=two-orders');}
$('origin').onclick=origin;
function toolsBar({journal=true}={}){const r=el('div','dock-tools');const view=btn(s.view==='first'?'切到第三人称〔V〕':'切到第一人称〔V〕',()=>{changeView();view.textContent=s.view==='first'?'切到第三人称〔V〕':'切到第一人称〔V〕';},'tool');r.append(view);
 if(journal)r.append(btn('看手记',()=>journalPaper(false),'tool'));r.append(btn('操作说明',help,'tool'));dock.append(r);}
function help(){const p=openPaper('怎样操作');para(p,'街上按 W 前进，S 减速，A / D 转向。方向键也能用；到停车区后按 S 停稳。V 切换第一、第三人称。');para(p,'手机按住底部方向键骑行。想慢慢来，可选「分步骑行」。事件里的选取、调整和确认都在屏幕底部。');para(p,'到地点才会遇到当地的人和事。按 Esc 打开或合起说明，切走窗口会暂停行车。');p.append(btn('回到街上',closePaper));}
function changeView(){s.view=s.view==='first'?'third':'first';ride?.setView(s.view);persist();if(!ride&&screen==='event')notify(s.view==='first'?'第一人称':'第三人称');}
function title(){
 show('title');foot();$('start').textContent=existing?'继续游戏 →':'开始游戏 →'; const extra=$('new-life');if(extra)extra.remove();
 if(existing){const b=btn('另开一局',()=>{const p=openPaper('另开一本手记？');para(p,'新生涯将替换这台设备上的原存档。');p.append(btn('留下原存档',closePaper),btn('另开一局',()=>{closePaper();startNew();}));},'text-link');b.id='new-life';$('origin').after(b);}
}
function startNew(){s=blank();s.mode='theme';themePage();}
$('start').onclick=()=>{if(!existing)return startNew();s=existing;if(s.mode==='event'&&events[s.active])return enter(s.active,true);if(s.mode==='journal')return endPage();if(s.mode==='theme')return themePage();hub();};
function themePage(){
 show('theme');heading('第一班　/　出车前','今天去哪个站？',themes[s.theme][1]);foot('选站以后，去街上走走','站点及人物为原创');
 hint(themes[s.theme][2]);const r=row();for(const [k,v] of Object.entries(themes)){const b=btn(v[0],()=>{s.theme=k;themePage();},'action theme-'+k);b.setAttribute('aria-pressed',String(k===s.theme));r.append(b);}
 if(s.theme==='red'){const j=row();for(const job of ['全职','兼职'])j.append(btn((s.job===job?'✓ ':'')+job,()=>{s.job=job;themePage();},'action minor'));}
 const bottom=row();bottom.append(btn('从这里出车 →',()=>{if(s.theme==='red'&&!['兼职','全职'].includes(s.job))s.job='全职';s.mode='hub';log('在'+themes[s.theme][0]+'开始第一班。');hub('面馆那边有餐要取。');},'action primary'));bottom.append(btn('站点依据',origin,'action minor'));
}
function newOrder(){
 if(s.carrying.length>=2)return;
 const n=++s.accepted, dest=n%2?'hospital':'estate';
 s.carrying.push({id:n,picked:false,to:dest,fee:5+n%3,due:s.minute+(n%2?36:28)});log('接了桥头面馆到'+places[dest]+'的一单。');hub('去桥头面馆取餐。');
}
function suggest(){
 const at=s.place, n=s.visits[at]||0, inHand=s.carrying.some(o=>o.picked);
 if(at==='shop'&&s.day>1&&s.minute>=1080&&s.roll<4&&!s.visited.includes('E01'))return 'E01';
 if(at==='estate'&&s.flags.sharedLanding&&s.roll>=4&&s.roll<6&&!s.visited.includes('E02'))return 'E02';
 const eligible=Object.keys(events).filter(id=>{
  if(id[0]!=='D'||events[id].place!==at)return false;
  if(['D05','D09','D16','D17','D19','D23'].includes(id)&&!inHand)return false;
  if(['D04','D18'].includes(id)&&!s.carrying.some(o=>!o.picked))return false;
  if(id==='D03'&&s.carrying.filter(o=>o.picked).length<2)return false;
  if(id==='D28'&&!s.flags.tookBreak)return false;
  if(id==='D24'&&!s.flags.westGate&&!s.flags.learnedRoute&&s.day===1)return false;
  if(['D11','D13','D21','D22','D27'].includes(id)&&s.day===1&&s.log.length<5)return false;
  if(id==='D26'&&s.log.length<3)return false;
  if(id==='D20'&&!inHand)return false;
  if(s.flags.lastOffer===id)return false;
  return true;
 });
 const fresh=eligible.filter(id=>!s.visited.includes(id));const pool=fresh.length?fresh:eligible;
 return pool[(s.sequence+n)%pool.length]||null;
}
function hub(message=''){
 ev?.destroy();ev=null;ride=null;s.active=null;s.local=null;s.mode='hub';show('street');heading(themes[s.theme][0]+'　/　'+summary(),places[s.place]);foot('手记已记在这台设备','V 切换视角');
 const ready=s.carrying.filter(o=>o.picked&&o.to===s.place),pending=s.carrying.filter(o=>!o.picked);pendingId=suggest();
 homeOffer=message|| (ready.length?'到了，先把手里的餐送到。':s.place==='shop'&&pending.length?'取餐号已经叫到了。':pendingId?events[pendingId].short:'河面上起了风。');
 hint(homeOffer);const r=row();
 if(ready.length)r.append(btn('交餐 · '+ready.length+' 份',()=>deliver(ready),'action primary'));
 if(s.place==='shop'&&pending.length)r.append(btn('取走 '+pending.length+' 份餐',()=>{pending.forEach(o=>o.picked=true);tickTime(2);log('在取餐口核过餐签，收进保温箱。');hub('取好了。下一站是'+places[pending[0].to]+'。');},'action primary'));
 if((s.place==='station'||s.place==='shop')&&s.carrying.length<2)r.append(btn('接一单',newOrder,ready.length||pending.length?'action':'action primary'));
 if(pendingId)r.append(btn(events[pendingId].title,()=>enter(pendingId)));
 r.append(btn('选条路走',destinations));if(s.place==='station')r.append(btn('进练习场',()=>beginRide('station',true),'action minor'));
 if(s.place==='home'||s.place==='station')r.append(btn('收工',()=>journalPaper(true),'action minor'));
 toolsBar();persist();
}
function deliver(ready){
 let earned=0,late=0;for(const o of ready){earned+=o.fee;if(s.minute>o.due)late++;}
 s.carrying=s.carrying.filter(o=>!ready.includes(o));s.income+=earned;s.shiftIncome+=earned;s.delivered+=ready.length;if(s.theme==='yellow')s.flags.yellowReceipt='收入 '+earned+' 元，'+(late?'有晚到记录，可核对服务记录。':'交接在时限内。');tickTime(2);log('交了 '+ready.length+' 份餐，收入 '+earned+' 元。'+(late?'其中 '+late+' 份晚到。':''));hub('交到对方手上了。配送费 '+earned+' 元。');
 if(!s.flags.sawCustomer){s.flags.sawCustomer=true;enter('D09');}
}
function destinations(){
 show('street');heading(summary(),'从'+places[s.place]+'出发');hint('选好去处，就能上车。');const r=row();
 const preferred=s.carrying.map(o=>o.picked?o.to:'shop');const ordered=[...new Set([...preferred,...links[s.place],...Object.keys(places)])].filter(x=>x!==s.place);
 for(const p of ordered){r.append(btn(places[p]+(preferred.includes(p)?' · 有单':''),()=>beginRide(p),preferred.includes(p)?'action primary':'action'));}
 const z=row();z.append(btn('留在这里',()=>hub(),'action minor'));toolsBar();
}
function enter(id,resume=false){
 if(!events[id])return hub();show('event');dock.className='event';s.mode='event';s.active=id;if(!resume)s.local=null;const item=events[id];heading(item.era||places[item.place],item.title);foot(themes[s.theme][0]+'　·　'+clockTime(), 'V 切换视角');const host=el('div');dock.append(host);localArt=s.local||{};
 const targetOrder=s.carrying.find(o=>!o.picked);
 ev=openEvent(id,{orderId:targetOrder?.id,theme:s.theme,view:s.view,state:s,localState:s.local,notify,onChange(l){s.local=l;localArt=l;persist();},cancel(){s.flags.lastOffer=id;hub('先离开这里。');},
 async askCustomer(text,signal){
  if(!s.online)return null;
  const resp=await fetch('/api/scene',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,scene:'D09',theme:s.theme}),signal});
  if(!resp.ok)return null;const answer=await resp.json();if(!signal.aborted&&screen==='event'&&s.active==='D09')notify(answer.mode==='online'?'在线顾客已回复':'使用内置对白');return answer.reply;
 },
 finish(result){
  if(!s.visited.includes(id))s.visited.push(id);s.flags.lastOffer=id;Object.assign(s.flags,result.flags);s.relationship+=result.relationship||0;
  // Interview reenactments are kept in the diary, outside today's wallet.
  if(!item.era){
   tickTime(result.minutes);s.income+=result.income||0;s.shiftIncome+=result.income||0;
   const change=result.orderAdjustment, order=s.carrying.find(o=>o.id===change?.orderId);
   if(order&&!order.adjusted){order.due+=change.extraMinutes;order.adjusted=true;log('店里出餐慢，订单 '+order.id+' 核实后补了 '+change.extraMinutes+' 分钟。');}
   if(targetOrder&&(result.flags?.soupReady||result.flags?.noodleRhythm))targetOrder.picked=true;
   if(result.flags?.trialRole)s.job=result.flags.trialRole;
   if(result.flags?.sharedLanding){const handoff=s.carrying.find(o=>o.to==='estate'&&o.picked);if(handoff){s.carrying=s.carrying.filter(o=>o.id!==handoff.id);s.income+=handoff.fee;s.shiftIncome+=handoff.fee;s.delivered++;}}
   if(result.flags?.drinkDeclined){const refused=s.carrying.find(o=>o.picked);if(refused)s.carrying=s.carrying.filter(o=>o.id!==refused.id);}
  }
  log((item.era?'〔采访回看〕':'')+result.note);s.history.push(id);if(s.history.length>160)s.history.shift();hub(result.note);if(classroom&&id==='D03'){const p=openPaper('同一条路，两个人看见了什么？');para(p,result.note);para(p,'采访中的骑手先送远单。近单顾客在地图上看到他经过自家门口，取消了订单，还向平台投诉。');link(p,'《人物》原文 · 佩奇与可乐',article);const r=el('div','actions');p.append(r);r.append(btn('再排一次',()=>{closePaper();enter('D03');}),btn('返回主游戏',()=>location.assign('/')));}
 }});
 ev.render(host);toolsBar();if(id==='D09'){const bar=dock.querySelector('.dock-tools');bar.append(btn(s.online?'关闭在线对白':'启用在线对白',async e=>{const target=e.currentTarget;if(s.online){s.online=false;}else{s.online=await consent();}target.textContent=s.online?'关闭在线对白':'启用在线对白';persist();},'tool'));}persist();
}
function consent(){
 return new Promise(resolve=>{const p=openPaper('让顾客在线回复？');para(p,'服务端会从你的话里提取「解释迟到」等情境词，再发给 OpenAI。这里只说虚构的交接情况。也可以用内置对白玩完。');let result=false;dialog.addEventListener('close',()=>resolve(result),{once:true});p.append(btn('用内置对白',closePaper),btn('开启在线对白',()=>{result=true;closePaper();}));});
}
function beginRide(to,race=false){
 controls={};s.mode=race?'race':'ride';s.active=null;show('street');heading(race?'封闭场地　/　技能练习':'前往　/　'+places[to],race?'绕桩与停靠':places[s.place]+'出发');foot('W 前进 · S 减速 · A / D 转向','V 切换视角');
 let stepped=false;
 ride=createRide({district:to,race,view:s.view,onArrive(state){ride=null;controls={};if(race){s.flags.racePlayed=true;const prev=s.flags.bestScore;s.flags.bestScore=Math.max(prev||0,state.score||0);log('在封闭场练了一圈，停好车再回站。');hub();raceResult(state,prev);return;}
 s.place=to;s.visits[to]=(s.visits[to]||0)+1;tickTime(4);s.flags.lastOffer='';hub();},onCancel(){ride=null;controls={};hub('停好车，回到出发处。');}});rideState=ride.getState();
 function paintControls(){dock.replaceChildren();recordEl=hint('');lastReadout='';const d=el('div','move-row'+(stepped?'':' touch-only'));dock.append(d);
  for(const [k,label,verb] of [['a','← 左','left'],['w','↑ 前','approach'],['s','↓ 慢','slow'],['d','右 →','right']]){
   const b=btn(label,()=>{if(stepped&&ride)ride.step(verb);},'action');if(!stepped){b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);controls[k]=true;};b.onlostpointercapture=b.onpointerup=b.onpointercancel=()=>{controls[k]=false;};}d.append(b);}
  const r=row();r.append(btn(stepped?'连续骑行':'分步骑行',()=>{stepped=!stepped;controls={};paintControls();},'action minor'),btn('停车返回',()=>ride?.cancel(),'action minor'));toolsBar();}paintControls();persist();
}
function raceResult(q,prev){const p=openPaper('这一圈骑完了');para(p,'用时 '+Math.round(q.seconds)+' 秒，练习得分 '+q.score+'。'+(prev!=null?'上次最高 '+prev+' 分。':''));para(p,q.feedback||'车停好了。');if(Array.isArray(q.trace)&&q.trace.length){const chart=el('canvas');chart.width=380;chart.height=75;chart.style.cssText='width:100%;background:#dcd9bc;image-rendering:pixelated';chart.setAttribute('aria-label','两条线是自己的行车轨迹和同场参考线');p.append(chart);const c=chart.getContext('2d');for(const [points,color] of [[q.referenceTrace,'#a69273'],[q.trace,'#356956']]){if(!points?.length)continue;c.beginPath();c.strokeStyle=color;c.lineWidth=2;points.forEach((v,i)=>{let x=8+v.progress*364,y=38+v.lane*28;i?c.lineTo(x,y):c.moveTo(x,y);});c.stroke();}para(p,'绿线是你的路线，土黄色是同场参考线。');}p.append(btn('再骑一圈',()=>{closePaper();beginRide('station',true);}),btn('回配送站',closePaper));}
function journalPaper(end){const p=openPaper(end?'今天就收到这里？':'这一班的手记');para(p,'第 '+s.day+' 班　·　送达 '+s.delivered+' 份（累计）');const amount=el('div','receipt',s.shiftIncome+' 元');p.append(amount);para(p,'这一班已入账。'+(s.carrying.length?'手里还有 '+s.carrying.length+' 份餐。收工时请站点接手，未交单不计收入。':'手头的餐已经处理完。'));
 if(s.carrying.length){for(const o of s.carrying)para(p,'餐签 '+o.id+' · '+places[o.to]+' · '+(o.picked?'已取':'待取')+' · '+(o.due-s.minute>=0?'还剩 '+(o.due-s.minute)+' 分钟':'晚了 '+(s.minute-o.due)+' 分钟')+(o.adjusted?'（已补时）':''));}
 const list=el('ul','entries');s.log.slice(-5).forEach(x=>list.append(el('li',null,x.at+'　'+x.text)));p.append(list);if(!end&&s.theme==='yellow'&&s.flags.yellowReceipt)para(p,'上笔结算　'+s.flags.yellowReceipt);
 if(!end&&s.theme==='red')para(p,'本站岗位　'+s.job+'。'+(s.job==='全职'?'可查看全职合同与五险一金说明。':'可查看该岗位的意外与健康医疗保障说明。'));
 if(!end&&s.mode==='event'&&events[s.active])para(p,'出处　'+events[s.active].source);
 if(end){const input=el('textarea');input.maxLength=100;input.placeholder='今天想留下一句什么？（可留空）';input.value=s.finalLine;input.setAttribute('aria-label','这班手记的最后一句');p.append(input,btn('写下这页',()=>{s.finalLine=input.value.trim();if(s.carrying.length)log('收工前交接了 '+s.carrying.length+' 份未完成订单。');s.carrying=[];s.mode='journal';closePaper();endPage();}));}
 else if(s.mode==='hub')p.append(btn('今天收工',()=>journalPaper(true)));
 p.append(btn('继续这一班',closePaper));}
function endPage(){show('journal');heading('第 '+s.day+' 班　/　收工手记','今天跑到这里');hint(s.finalLine||s.log.at(-1)?.text||'收好餐箱，在门口歇一会儿。');const r=row();const amt=el('span','times',s.shiftIncome+' 元');r.append(amt,btn('再过一班',()=>nextDay(1),'action primary'),btn('过几周再来',()=>nextDay(14)),btn('合上手记',()=>{persist();title();},'action minor'));foot('已保存，随时可以回来','送达 '+s.delivered+' 份 · 累计 '+s.income+' 元');persist();}
function nextDay(days){s.day+=days;s.minute=690;s.place='station';s.shiftIncome=0;s.finalLine='';s.flags.tookBreak=days>1||s.flags.tookBreak;s.flags.lastOffer='';s.sequence++;hub('车还在棚里。');}
function keyName(key){return ({arrowup:'w',arrowdown:'s',arrowleft:'a',arrowright:'d'})[key]||key;}
window.addEventListener('keydown',e=>{if(dialog.open||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.ctrlKey||e.metaKey||e.altKey)return;const k=keyName(e.key.toLowerCase());if(screen==='title'||screen==='theme'||screen==='journal')return;
 if(k==='v'&&!e.repeat){e.preventDefault();changeView();document.querySelectorAll('.dock-tools .tool:first-child').forEach(b=>b.textContent=s.view==='first'?'切到第三人称〔V〕':'切到第一人称〔V〕');}
 if(ride&&['w','a','s','d'].includes(k)){e.preventDefault();controls[k]=true;}
 if(k==='escape')help();
});window.addEventListener('keyup',e=>{controls[keyName(e.key.toLowerCase())]=false;});window.addEventListener('blur',()=>controls={});
document.addEventListener('visibilitychange',()=>{controls={};lastFrame=0;});
function frame(ts){const dt=lastFrame?Math.min(.06,(ts-lastFrame)/1000):0;lastFrame=ts;
 if(!document.hidden&&!paused){clock+=dt;if(ride){const active=ride;rideState=active.tick(dt,controls);if(active===ride&&recordEl){const str=(rideState.phase==='parking'?'已到停车区，按 S 停稳。':rideState.feedback||'看前方标线，按 W 出发。')+'　'+Math.min(100,Math.round(rideState.progress*100))+'%';if(str!==lastReadout){recordEl.textContent=str;lastReadout=str;}}}}
 if(!document.hidden&&ts-lastPaint>=(reduced.matches?125:32)){lastPaint=ts;
  const rs=ride?rideState:null, info=screen==='event'?localArt:{};
  drawScene(canvas,{...(rs||{}),screen,id:ride?(s.mode==='race'?'B03':'B02'):screen==='event'?s.active:screen==='theme'?'T00':'B02',theme:s.theme,view:s.view,stage:info.stage||0,choice:info.choice,progress:rs?.progress??Math.min(1,(info.progress||0)/8),district:rs&&places[rs.district]?places[rs.district]:places[s.place],sceneInfo:rs?.sceneInfo||info,night:s.minute>=1080,weather:s.active==='D07'||s.active==='D08'?'rain':'clear',income:s.shiftIncome},clock);}
 requestAnimationFrame(frame);}
if(classroom){s=blank();s.place='crossing';s.carrying=[{id:1,picked:true,to:'hospital',fee:6,due:735},{id:2,picked:true,to:'estate',fee:6,due:710}];enter('D03');}else title();
requestAnimationFrame(frame);
