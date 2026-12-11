import {spend,needs,weatherAt,rideMetresPerSecond,signal,tickStreet} from './conditions.js';
import {themes,byNode,stationId,parked,navigation,move,neighbor,intersection,RIVER,DIR,ARROW,direction,roadName,meters,horizontal,node,clock,targetOf} from './city.js';
import {fresh,STORE,goals,saveSlots,saveKey,latestSave,deleteSave,readSave,offerAt,accept,receipt,cash,shiftCash,unresolvedComplaint,ratings,closeDay,startDay} from './session.js';
import {CLOSE,NEXT_OPEN,MINUTES_PER_SECOND} from './calendar.js';
import {setupMusic} from './music.js';
import {photoSeconds,photoDeduction,beginCheck,dueForPhoto,secondsLeft,finishCheck} from './checks.js';
import {appeal,verifyDelay,sourceLinks} from './rules.js';
import {pickups,handoffs,handoffMinutes,counterWait} from './handoffs.js';
import {paintHandoff as drawHandoff} from './scene-paint.js';
import {contactPhase,customerPresent,arrivalText} from './contact.js';
import {mealOptions,mealLabel,takeBreak} from './meals.js';
import {el,button,link,code,money} from './ui.js';
import {createPhone,stationTable} from './phone.js';
import {createStreet} from './streets.js';
import {frontage} from './frontage.js';
import {openEvent,events} from './events.js';
import {createRide} from './ride.js';
import {createDuel,settleDuel,duelPrize,duelGap,raceEntry,enterDuel,raceSchedule} from './duel.js';
import {joinCover,doDuty,promote,recordCollision,resolveIncident,roadInvitation} from './station-life.js';
import {openPrologue,drawOpening} from './opening.js';
import {designTeam,contributor,specialThanks} from './credits.js';
import {reflectionEntry} from './reflection.js';
import {showEnding} from './ending.js';
import {newMotion,stopMotion,paceModes,roadStep,roadKmh,redOutcome} from './street-ride.js';
import {chapters,readyChapter,chapterScene,chooseChapter,lateScene,answerLate,recordStoryBlock,recordStoryInjury,buddyMinutes} from './dispatch-story.js';
import {snow} from './winter.js';
import {storyCard} from './story-view.js';
import {drawScene} from './art.js';

const $=id=>document.getElementById(id),world=$('world'),dock=$('dock'),canvas=$('scene'),modal=$('modal');
const entryURL=new URL(location.href);
const oldDemo=entryURL.searchParams.has('demo');
if(oldDemo){entryURL.searchParams.delete('demo');history.replaceState(history.state,'',entryURL.pathname+entryURL.search+entryURL.hash);}
let storage,slot='sandbox',chosenGoal=60;
let saved=null;
try{storage=localStorage;saved=latestSave(storage);}catch{}
if(saved){slot=saved.playMode;chosenGoal=saved.goal||60;}
let s=saved||fresh(),screen='title',themeChoice=s.theme,jobChoice='全职';
const suspendMusic=setupMusic($('music-toggle'),$('soundtrack'),storage);
const pauseMenu=$('pause-menu'),pauseToggle=$('pause-toggle'),endingDialog=$('ending');
let mealWarn=false,energyWarn=false,returningToWork=false;
const storyDialog=$('story-dialog'),driveControls=$('drive-controls'),speedOutput=$('road-speed'),paceChoices=$('pace-choices'),motion=newMotion();
let braking=false,winter=false;try{winter=storage?.getItem('rider-notes.winter')==='on';}catch{}
let displayedSignal='';
let opening=null,signalPreview=null,raceReadout=null,raceStart=null;
let event=null,race=null,raceState=null,autoKey=null,keys=[],lastStreet='',toastTimer=0,sideOffer=null,lastFrame=0,lastPaint=0,lastSave=0,animation=0,reading=false;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),street=createStreet($('street'));
const active=()=>s.orders.find(o=>o.id===s.activeId)||s.orders[0]||null;
const target=()=>s.waypoint??(active()?targetOf(active()):null);
const nav=()=>target()==null?null:navigation(s.p,target());
const phone=createPhone(()=>({s,target:target(),nav:nav()}),{
 offer:offerOrder,accept:acceptOrder,skip:skipOrder,follow:id=>{s.activeId=id;s.waypoint=null;planChanged();},waypoint:id=>{s.waypoint=id;planChanged();},
 appeal:id=>{const r=s.receipts.find(r=>r.id===id);if(!r||r.reviewed)return;const passed=appeal(r);log('#'+code(id)+(passed?' 等餐复核通过，撤销晚到责任。':' 等餐记录不足以解释全部晚到，原记录保留。'));persist();hud();phone.refresh();},
 station:(action,id)=>{
  const note=action==='promote'?promote(s):action==='duty'?doDuty(s,id):action==='join'?joinCover(s,cash(s)):resolveIncident(s,id,action);
  if(note){log(note);persist();hud();notify(note);checkGoal();}phone.refresh();
 },story:openStory,callback:callBack,endShift,goalReflection,stop
});
if('ResizeObserver' in window)new ResizeObserver(entries=>{world.style.setProperty('--dock-height',Math.ceil(entries[0].target.getBoundingClientRect().height)+'px');}).observe(dock);
function persist(){
 if(!storage||['theme','title','opening'].includes(screen))return;
 if(screen==='race'&&race)s.raceSave={kind:raceStart?'duel':'practice',rainy:raceStart?.rainy,physics:race.snapshot()};
 try{storage.setItem(saveKey(slot,chosenGoal),JSON.stringify(s));storage.setItem(STORE+'.last-mode',slot==='career'?slot+':'+chosenGoal:slot);saved=s;}
 catch{notify('这个浏览器暂时存不了进度。');}
}
function log(text){s.diary.push({at:clock(s.minute),text});if(s.diary.length>180)s.diary.shift();}
function notify(text){$('toast').textContent=text;$('toast').hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3300);}
function stop(){keys=[];autoKey=null;braking=false;stopMotion(motion);syncPace();}
function syncPace(){const k=String(roadKmh(motion.speed));if(speedOutput.value!==k)speedOutput.value=k;
 for(const b of paceChoices.children){const v=String(s.pace===b.dataset.pace);if(b.getAttribute('aria-pressed')!==v)b.setAttribute('aria-pressed',v);}}
function selectPace(key){if(screen!=='city'||!paceModes[key])return;s.pace=key;syncPace();persist();}
for(const [key,mode] of Object.entries(paceModes)){const b=button(mode.label,()=>selectPace(key),'gear');b.dataset.pace=key;b.title='晴天上限 '+mode.limit+' km/h';$('pace-choices').append(b);}
const brakeButton=$('road-brake');brakeButton.onpointerdown=e=>{e.preventDefault();brakeButton.setPointerCapture(e.pointerId);braking=true;autoKey=null;};brakeButton.onpointerup=brakeButton.onpointercancel=()=>braking=false;
brakeButton.onclick=e=>{if(!e.detail)stop();};
function mountDrive(){driveControls.hidden=false;dock.append(driveControls);syncPace();}
function giftState(){const b=$('winter-gift');b.setAttribute('aria-pressed',String(winter));b.title=winter?'收起圣诞礼物':'拆开圣诞礼物';}
$('winter-gift').onclick=()=>{winter=!winter;try{storage?.setItem('rider-notes.winter',winter?'on':'off');}catch{}giftState();notify(winter?'下雪了。站门口的彩灯也亮了。':'收起礼物，街上恢复了原来的样子。');};giftState();
function winterSky(){
 const fl=$('snowfall'),outdoor=['title','theme','city','end','check'].includes(screen);
 fl.hidden=!winter||!outdoor;if(fl.hidden)return;
 const w=world.clientWidth,h=world.clientHeight;if(fl.width!==w||fl.height!==h){fl.width=w;fl.height=h;}
 const c=fl.getContext('2d');c.clearRect(0,0,w,h);snow(c,w,h,animation,reduced.matches);
}
function setScreen(next){
 stop();motion.blockMetres=motion.blockSeconds=0;$('winter-gift').hidden=next!=='title';$('snowfall').hidden=true;displayedSignal='';signalPreview=null;$('junction-light').hidden=true;screen=next;world.dataset.screen=next;
 const streetView=['city','end','check'].includes(next);
 $('intro').hidden=next!=='title';$('street').hidden=!streetView;canvas.hidden=streetView;
 $('station-zones').hidden=next!=='theme';$('station-pop').hidden=true;
 $('heading').hidden=next==='title'||next==='opening';$('instruments').hidden=next==='theme';
 pauseToggle.hidden=$('sheet-pause').hidden=next==='title';
 $('vitals').hidden=s.playMode!=='career'||!['city','meet','race','event','check'].includes(next);
 $('phone-toggle').hidden=!['city','meet'].includes(next);$('pad').hidden=next!=='city';
 if($('phone-toggle').hidden)phone.toggle(false);
 dock.hidden=next==='title';dock.className='glass';dock.replaceChildren();
 if(streetView)street.resize();
}
function hud(label){
 const block=s.p.to!==null?roadName(s.p.at,s.p.to):(lastStreet||s.street||horizontal[node(s.p.at).y]);
 if(screen==='city'&&s.p.to!==null)s.street=block;
 const streetName=s.crossing?roadName(s.p.at,neighbor(s.p.at,s.crossing.key)):block;
 $('location').textContent=screen==='theme'?label:screen==='race'?(raceStart?'双骑赛道':'站后练车场'):streetName;
 if(!$('vitals').hidden){
  const n=needs(s);
  for(const [key,value] of [['hunger',100-n.meal],['fatigue',n.fatigue]]){
   const bar=$(key+'-bar');if(bar.value!==value)bar.value=value;
   const out=$(key+'-value'),label=value+'%';if(out.textContent!==label)out.textContent=label;
   bar.dataset.high=String(value>=76);
  }
 }
 $('amount').textContent='¥'+money(cash(s));$('clock').textContent=clock(s.minute);$('score').textContent=ratings(s).score.toFixed(2);
 $('due').textContent=s.orders.length?clock(Math.min(...s.orders.map(o=>o.due))):'—';
}
function sheet(title,copy,items=[]){
 dock.replaceChildren();if(title)dock.append(el('h2','',title));if(copy)dock.append(el('p','copy',copy));
 const ch=readyChapter(s);
 if(ch!==null&&['city','meet','end'].includes(screen)&&!s.crossing)items=[...items,['手记 · '+chapters[ch],()=>openStory()]];
 if(screen==='city'&&s.mode==='city'&&!s.story.enabled&&s.p.to===null&&s.p.at===stationId(s.theme))items=[...items,['听孟姐讲站里的事',()=>openStory()]];
 if(items.length){const bar=el('div','actions');for(const [name,fn,cls] of items)bar.append(button(name,fn,'action '+(cls||'')));dock.append(bar);}
}
function paper(title,...nodes){
 stop();reading=true;const body=$('modal-content');const h=el('h2','',title);h.id='modal-title';body.replaceChildren(h,...nodes);if(!modal.open)modal.showModal();
}
$('close').onclick=()=>modal.close();modal.addEventListener('close',()=>{
 reading=modal.open;if(!reading&&['city','end','meet'].includes(screen))checkGoal();
});
function pauseGame(){
 if(pauseToggle.hidden||pauseMenu.open)return;
 stop();lastFrame=0;persist();world.classList.add('paused');
 suspendMusic(true);pauseMenu.showModal();
}
pauseToggle.onclick=$('sheet-pause').onclick=pauseGame;
$('resume-game').onclick=()=>pauseMenu.close();
pauseMenu.addEventListener('close',()=>{lastFrame=0;world.classList.remove('paused');suspendMusic(false);});
const ptext=t=>el('p','',t);
function origin(){paper('这条街的来历',ptext('《人物》记者赖祐萱写下多位骑手在路口、餐馆和电梯前的经历。本作把这些等候留在同一只钟上。'),link(...sourceLinks.article),link('取材与制作 · 场景索引','/sources.html'));}
$('origin').onclick=origin;
function chooseMode(mode,goal=60,replay=false){
 modal.close();slot=mode;chosenGoal=goal;phone.clear();lastStreet='';mealWarn=energyWarn=false;
 const prior=storage?readSave(storage,mode,goal):null;
 if(prior){s=saved=prior;if(replay&&prior.flags.goalReached)prior.endingOpen=true;resume();return;}
 s=fresh('yellow',mode,goal);setScreen('opening');opening=openPrologue(dock,()=>{opening=null;startSelection();});
}
function selectGoal(){
 paper('这次想攒多少钱？',ptext('三档各存一份进度。餐费和其他支出从余额里扣。'),
  ...goals.map(n=>{const prior=storage?readSave(storage,'career',n):null;
   const b=button(n+' 元',()=>chooseMode('career',n),'action goal-choice');
   if(prior)b.append(el('span','', '继续 · 余额 ¥'+money(cash(prior))));return b;}),
  button('返回模式选择',modes));
}
function modes(){
 paper('选择模式',ptext('沙盒可以随意逛街。任务模式要攒够一笔钱，跑单途中也要记得吃饭、歇脚。'),
  button('沙盒模式',()=>chooseMode('sandbox'),'action primary'),button('任务模式',selectGoal),button('本地存档',savePanel,'action manage-saves'));
}
function savePanel(){
 const list=el('div','save-slots');
 for(const {mode,goal} of saveSlots){
  const data=storage?readSave(storage,mode,goal):null,label=mode==='sandbox'?'沙盒':'任务 · '+goal+' 元';
  const row=el('section','save-slot'),info=el('div','slot-info');
  row.setAttribute('aria-label',label+'存档');info.append(el('h3','',label));
  info.append(el('p','',data?'第 '+data.day+' 天　'+clock(data.minute)+'　余额 ¥'+money(cash(data)):'空存档'));row.append(info);
  if(data){
   if(mode==='career'&&data.flags.goalReached)info.append(button('回看片尾',()=>chooseMode(mode,goal,true),'slot-replay'));
   row.append(button('继续',()=>chooseMode(mode,goal),'action primary'),button('删除',()=>{
    paper('删除'+label+'存档？',ptext('这份进度保存在当前浏览器。删除后，其中的订单、余额和手记无法找回。'),
     button('保留存档',savePanel,'action primary'),button('确认删除',()=>{
      try{deleteSave(storage,mode,goal);saved=latestSave(storage);title();savePanel();}
      catch{notify('浏览器未能删除这份存档。');savePanel();}
     },'action danger'));
   },'action slot-delete'));
  }else row.append(button('开始',()=>chooseMode(mode,goal)));
  list.append(row);
 }
 paper('本地存档',list,button('返回模式选择',modes));
}
function title(){
 setScreen('title');$('start').textContent='开始游戏　→';$('new-life')?.remove();
 if(saved){const b=button('继续'+(saved.playMode==='career'?'任务 · '+saved.goal+' 元':'沙盒进度'),()=>{
   slot=saved.playMode;chosenGoal=saved.goal||60;s=saved;resume();
  },'link-button');b.id='new-life';$('start-row').append(b);}
}
function exitToModes(next=modes,saveCurrent=true){
 if(saveCurrent)persist();
 if(pauseMenu.open)pauseMenu.close();if(modal.open)modal.close();
 if(endingDialog.open)endingDialog.close();if(storyDialog.open)storyDialog.close();
 event?.destroy();event=null;race?.cancel();race=raceState=raceStart=raceReadout=opening=null;
 stop();phone.toggle(false);phone.clear();returningToWork=false;lastFrame=0;lastStreet='';
 if(storage)saved=latestSave(storage);
 title();next();
}
$('exit-game').onclick=()=>exitToModes();
$('pause-saves').onclick=()=>exitToModes(savePanel);
$('title-saves').onclick=savePanel;
addEventListener('storage',e=>{
 if(!storage||e.storageArea!==storage)return;
 if(!['opening','theme','title'].includes(screen)&&(e.key===null||e.key===saveKey(slot,chosenGoal))&&e.newValue===null){
  exitToModes(savePanel,false);notify('这份存档已在另一页删除。');
 }else if(screen==='title'&&(e.key===null||e.key===STORE+'.last-mode'||saveSlots.some(v=>saveKey(v.mode,v.goal)===e.key))){
  saved=latestSave(storage);title();
  if(modal.open&&$('modal-title')?.textContent==='本地存档')savePanel();
 }
});
function startSelection(){returningToWork=false;themeChoice='yellow';jobChoice='全职';phone.clear();themePage();}
$('start').onclick=modes;
function themePage(){
 setScreen('theme');hud('选择你的阵营');const t=themes[themeChoice],area=$('station-zones');area.replaceChildren();
 function pop(key){const e=$('station-pop');e.replaceChildren(el('strong','',themes[key].name+' · '+themes[key].station),ptext(themes[key].rule));e.hidden=false;}
 const mobile=innerWidth<680,keys=mobile?[themeChoice]:Object.keys(themes);
 keys.forEach((key,i)=>{
  const b=button('',()=>{if(key!==themeChoice){themeChoice=key;themePage();}pop(key);},'zone');b.style.left=(i*100/keys.length)+'%';b.style.width=(100/keys.length)+'%';
  b.setAttribute('aria-label','查看'+themes[key].name+'站房和骑手的规则');b.onpointerenter=()=>{if(key===themeChoice)pop(key);};b.onfocus=()=>pop(key);b.onpointerleave=b.onblur=()=>$('station-pop').hidden=true;area.append(b);
 });
 const choices=Object.entries(themes).map(([key,v])=>[v.name,()=>{themeChoice=key;themePage();pop(key);},key===themeChoice?'primary':'']);
 sheet(t.station,'07:00 出车　·　22:00 收工',choices);
 const bar=el('div','actions');
 if(themeChoice==='red'){const j=el('select');j.setAttribute('aria-label','岗位');for(const v of ['全职','兼职'])j.append(el('option','',v));j.value=jobChoice;j.onchange=()=>jobChoice=j.value;bar.append(j);}
 bar.append(button('完整站规',()=>paper(t.name+' · 本局站规',ptext('下表列出本游戏的结算数值。现实制度的适用范围与年份见文末出处。'),stationTable(themeChoice),link(...sourceLinks[themeChoice]))),
 button('从这里出车 →',()=>{
  if(returningToWork){returningToWork=false;s.theme=themeChoice;s.job=themeChoice==='red'?jobChoice:'众包';delete s.flags.nextJob;nextDay(1);log('到'+t.station+'报到。');persist();}
  else{s=fresh(themeChoice,slot,chosenGoal);if(themeChoice==='red')s.job=jobChoice;lastStreet='';log('在'+t.station+'出车。');city();maybeStory();}
 },'action primary'));dock.append(bar);
}
function offerOrder(){
 if(screen!=='city')return notify('先办好眼前的交接，再看新派单。');
 if(s.orders.length&&unresolvedComplaint(s))return notify('上次晚到还没回访。手机账本里可以联系这位顾客，回访前只能接一单。');
 if(s.orders.length>=2)return notify('手里已有两单，送完一单再接。');
 stop();s.offer=s.offer||offerAt(s);phone.go('work');citySheet();persist();
 if(!s.offer)notify('这趟赶不上 22:00 收工，站点没有派给你。');
}
function skipOrder(){s.offer=null;log('略过了一次派单。');citySheet();phone.refresh();persist();}
function acceptOrder(){
 if(screen!=='city'||!s.offer)return;
 const o=accept(s);if(!o){citySheet();phone.refresh();return;}log('接下 #'+code(o.id)+'，'+byNode.get(o.from).name+' → '+byNode.get(o.to).name+'。');planChanged();
}
function planChanged(){
 stop();if(screen!=='city'){persist();phone.refresh();return;}
 phone.go('map');hud();citySheet();persist();arrivals();
}
function noonKind(){
 const site=byNode.get(s.p.at);
 if(site)return site.kind;if(node(s.p.at).y===RIVER||node(s.p.at).y===RIVER+1)return 'crossing';return 'street';
}
function sideAt(){
 if(s.p.to!==null)return null;const kind=noonKind(),having=s.orders.length>0,picked=s.orders.some(o=>o.picked);
 if((s.lottery===0||s.lottery===1)&&/面馆|面庄/.test(byNode.get(s.p.at)?.name)&&s.minute%1440>=1080&&!s.visited.includes('E01'))return 'E01';
 if(s.lottery===2&&kind==='estate'&&s.flags.sharedLanding&&!s.visited.includes('E02'))return 'E02';
 if(['street','crossing'].includes(kind)&&s.step%4!==2)return null;
 const pool=Object.keys(events).filter(id=>{
  if(id[0]!=='D'||events[id].place!==kind||id===s.flags.justLeft)return false;
  if(id==='D03')return s.orders.length===2;
  if(['D04','D18'].includes(id))return false;
  if(id==='D05')return false; // Open the queue at the hospital handoff.
  if(id==='D09')return false; // The optional conversation belongs to the handoff itself.
  if(['D15','D16','D17','D19'].includes(id))return false;
  if(id==='D20')return s.orders.filter(o=>o.picked).length===2;
  if(id==='D07')return picked&&weatherAt(s)==='rain'&&s.minute%1440>=1080;
  if(id==='D08')return false;
  if(['D02','D10','D12','D23'].includes(id))return picked;
  if(id==='D28')return s.flags.tookBreak&&!having&&/面馆|面庄/.test(byNode.get(s.p.at)?.name);
  if(['D11','D13','D21','D22','D27'].includes(id))return s.step>4||s.day>1;
  if(id==='D24')return s.flags.westGate||s.day>1;
  if(id==='D25')return !having&&/面馆|面庄/.test(byNode.get(s.p.at)?.name);
  if(id==='D26')return !having&&s.minute%1440>=1000&&s.minute%1440<1260&&!s.flags.keptDinner;
  return true;
 });
 const fresh=pool.filter(id=>!s.visited.includes(id));const choices=fresh.length?fresh:pool;
 return choices[(s.p.at+s.step)%choices.length]||null;
}
function city(){
 setScreen('city');s.mode='city';s.raceSave=null;s.encounter=null;s.side=null;hud();citySheet();persist();
}
function citySheet(){
 if(screen!=='city')return;
 if(s.crossing)return crossingSheet();
 displayedSignal='';
 const o=active(),dest=target(),onNode=s.p.to===null,here=onNode&&byNode.get(s.p.at),direct=dest!=null&&nav().path.length>1;
 sideOffer=onNode?sideAt():null;
 const actions=[];
 if(!o){
  actions.push([s.offer?'看这份派单':'看看附近的单',offerOrder,'primary']);
  if(here?.kind==='station'&&s.theme==='yellow'&&s.flags.photoDay!==s.day)
   actions.push(['微笑行动 · 站内核验',()=>offerPhoto()]);
  if(here?.kind==='course'){
   actions.push(['进场练绕桩',beginRace]);if(!s.offer&&!s.life.roadEvent&&raceEntry(s).available)actions.push(['双骑计时 · 头名 3 元',offerDuel]);
  }
 }else if(s.p.at===targetOf(o)&&onNode){actions.push([o.picked?'回到交接门口':'回到取餐窗口',()=>{s.holdAt=null;arrivals();},'primary']);}
 if(direct)actions.push(['沿导航骑一段',assist,o?'primary':'']);
 if(!direct&&dest!=null&&onNode&&s.p.at===dest&&s.waypoint!=null)actions.push(['结束这段导航',()=>{s.waypoint=null;planChanged();}]);
 const savedInvite=onNode&&s.life.roadEvent?.at===s.p.at?s.life.roadEvent:null;
 const invite=savedInvite?.type==='duel'&&!raceEntry(s).available?null:savedInvite;
 if(invite){const labels={duel:'隔壁场地约一圈',gate:'有人在问东门',shelter:'骑楼下有人招手'};actions.push([labels[invite.type],()=>roadside(invite)]);}
 else if(sideOffer&&here?.kind!=='course'){const id=sideOffer;actions.push([events[id].title,()=>enterEvent(id)]);}
 if((invite||sideOffer!=='D25')&&(here?.kind==='shop'||here?.kind==='station'))actions.push(['歇脚和吃饭',breakMenu]);
 if(!o&&s.step<2&&!dest)actions.push(['怎么看方向',help]);
 const title=s.waypoint!=null?'前往 '+byNode.get(s.waypoint).name:o?(o.picked?'送往 ':'取餐 · ')+byNode.get(targetOf(o)).name:here?here.name:(lastStreet||'苏河街区');
 let text=o?(o.picked?'餐在箱里。':'餐号 '+code(o.id)+'。')+'约定 '+clock(o.due)+' 前送达。':s.offer?'手机上有一份派单。':'长按方向加速，松开滑行，空格刹车。';
 if(s.waypoint!=null)text='导航到'+byNode.get(s.waypoint).name+'。';
 if(autoKey&&nav()?.path.length>1)text='正沿'+roadName(nav().path[0],nav().path[1])+'骑行。';
 if(slot==='career'&&!o&&!dest)text='任务目标　余额 '+money(cash(s))+' / '+s.goal+' 元。';
 if(here?.kind==='course'&&slot==='career'&&!o&&!dest)text=raceSchedule(s);
 sheet(title,text,actions);mountDrive();
}
function help(){paper('在街上怎样骑',ptext('W ↗、D ↘、S ↙、A ↖。长按任一方向加速，松开滑行，按空格刹车。方向键和画面上的箭头也能用。'),ptext('点慢行、正常、超速换档，也可按 1、2、3。超速穿过路口可能来不及停下，注意看灯。'),ptext('手机地图标出下一条街。点「沿导航骑一段」就骑到下个路口，耗时和手动相同。'),ptext('07:00 出车，22:00 收工。看手机、等红灯、和店员说话的时候，订单上的钟也在走。'));}
function roadside(invite){
 if(screen!=='city'||s.p.to!==null||s.life.roadEvent!==invite||invite.at!==s.p.at)return;
 const {type}=invite;
 const leave=()=>{s.life.roadEvent=null;modal.close();citySheet();persist();};
 const finish=(minutes,note)=>{spend(s,minutes);log(note);leave();hud();notify(note);};
 if(type==='duel')paper('隔壁场地约一圈',ptext('院门开着，两条车道各停了一辆电动车。同行拍了拍车座：“来一圈？过白线算到。”'),ptext('全程 176 米，头名奖金 '+duelPrize+' 元。若有在途订单，场内时间照算。'),...(s.playMode==='career'?[ptext(raceSchedule(s))]:[]),
  button('进场，和同行跑一圈',()=>{leave();beginDuel();},'action primary'),button('摆摆手，继续骑',leave));
 else if(type==='gate')paper('有人在问东门',ptext('刚入行的小伙举起手机：“这张图把我带到后墙了。东门从哪里进去？”'),button('画个路口给他 · 2 分钟',()=>finish(2,'停车给同行画了东门，手机上的订单也走了两分钟。')),button('指指门岗，接着赶路',()=>finish(0,'指了指前面问路的门岗，继续赶路。')));
 else paper('骑楼下有人招手',ptext('雨点突然密了。修车师傅腾开门边的凳子：“进来把手套拧一拧。”'),button('停三分钟再走',()=>finish(3,'在檐下拧干手套，听雨落了三分钟。')),button('谢一声，继续走',leave));
}
function assist(){
 const n=nav();if(!n||n.path.length<2)return arrivals();keys=[];autoKey=direction(n.path[0],n.path[1]);citySheet();
}
function offerPhoto(){
 paper('站内核验',ptext('手机上会弹出一次微笑行动。你有 '+photoSeconds+' 秒停稳、整理工服、提交画面。超时从本局余额扣 '+photoDeduction+' 元。'),
  button('开始核验',()=>{modal.close();startCheck('photo');},'action primary'),button('回到街上',()=>modal.close()));
}
function startCheck(kind){
 if(!beginCheck(s,kind))return;
 setScreen('check');checkSheet();hud();persist();
}
function checkSheet(){
 const item=s.check;
 function stage(n,note){item.stage=n;item.reply=note;checkSheet();persist();}
 function complete(outcome){
  const note=finishCheck(s,outcome);if(!note)return;
  log(note);city();arrivals();notify(note);
 }
 if(item.kind==='photo'){
  const rain=weatherAt(s)==='rain';
  const actions=item.stage===0?[['靠边停稳，打开核验',()=>stage(1),'primary']]:
   item.stage===1?[[rain?'掀开雨衣，露出工牌':'理好工服，露出工牌',()=>stage(2),'primary']]:
   [['拍下并提交',()=>complete('submit'),'primary']];
  sheet('微笑行动',item.stage===0?'骑手端发来了抽查。超时从本局余额扣 '+photoDeduction+' 元，手里的单照常计时。':
   item.stage===1?(rain?'雨衣盖住了胸前的工牌。':'工牌压在衣领下面。'):'头盔、脸和胸前的工牌都在框里了。',actions);
  const time=el('div','check-time'),counter=el('b','',String(secondsLeft(s)));counter.id='check-seconds';time.append(counter,' 秒');
  dock.prepend(time);dock.classList.add('photo-check');
  if(item.stage){const frame=el('div','badge-frame');frame.setAttribute('aria-label','虚拟骑手取景框');const portrait=el('img');portrait.src='/art/handoffs/actor-0.png';portrait.alt='穿黄色工服、戴头盔的骑手';frame.append(portrait,el('span','',item.stage===1?'工牌未入镜':'工牌在框内'));dock.prepend(frame);}
 }else if(!item.stage){
  sheet('路口执勤','交警示意你靠边：“刚才你这个方向还是红灯。先把车停好。”',[
   ['停稳车，说明刚才的经过',()=>stage(1,'你把车支好，说明了通过路口的经过。'),'primary'],
   ...(s.orders.length?[['说明手上有餐，问能否通知站点',()=>stage(1,'你报了路口和餐号。交警示意你在路边联系站点，再一起处理。')]]:[])]);
 }else{
  const o=s.orders.find(o=>o.id===item.orderId);
  sheet('车停在路边',item.reply+' 处理经过记在手记里。',[
   ['听完提醒，回路口等绿灯',()=>{spend(s,3);complete('continue');},'primary'],
   ...(o?[['请站点接手这一单',()=>{spend(s,4);complete('relay');}]]:[])]);
 }
}
function updatePhoto(){
 if(screen!=='check'||s.check?.kind!=='photo')return;
 const left=secondsLeft(s);
 if(!left){const note=finishCheck(s,'timeout');if(note){log(note);city();arrivals();notify(note);}return;}
 const counter=$('check-seconds');if(counter&&counter.textContent!==String(left))counter.textContent=String(left);
}
function arrivals(){
 if(screen!=='city'||s.p.to!==null)return false;
 const id=s.p.at;const on=s.orders.filter(o=>targetOf(o)===id);
 if(on.length&&s.holdAt!==id&&(s.waypoint==null||s.waypoint===id)){
  const o=on.find(o=>o.id===s.activeId)||on[0];s.activeId=o.id;s.waypoint=null;meet(o);return true;
 }
 if(s.waypoint===id){s.waypoint=null;notify('到了'+byNode.get(id).name+'。');phone.refresh();}
 return false;
}
function meet(o,resume=false){
 if(!o||s.p.to!==null||s.p.at!==targetOf(o))return;
 setScreen('meet');s.mode='meet';s.offer=null;if(!resume)s.encounter={id:o.id,shop:!o.picked,stage:0};
 s.encounter.arrivedAt??=s.minute;
 phone.toggle(false);hud();meetSheet();persist();if(!resume&&s.encounter.shop)maybeStory();
}
function leaveDoor(){s.holdAt=s.p.at;city();phone.go('map');}
function finishHandoffWait(){
 const enc=s.encounter;
 if(enc?.waitUntil==null||s.minute<enc.waitUntil)return false;
 const o=s.orders.find(order=>order.id===enc.id);if(!o)return false;
 delete enc.waitUntil;delete enc.waitFrom;enc.stage=1;
 if(enc.shop){
  const more=verifyDelay(o);
  log('#'+code(o.id)+(o.counterMinutes?' 到店等了 '+o.counterMinutes+' 分钟。':' 到店时餐已备好。')+(more?'报备核实，补 '+more+' 分钟。':''));
 }
 meetSheet();phone.refresh();hud();persist();return true;
}
function waitForHandoff(from,minutes){
 s.encounter.waitFrom=from;s.encounter.waitUntil=from+minutes;
 if(!finishHandoffWait()){meetSheet();persist();}
}
function meetSheet(){
 const enc=s.encounter,o=s.orders.find(v=>v.id===enc?.id);if(!o)return city();
 const pick=pickups.find(v=>v.key===o.pickup)||pickups[0],delivery=handoffs[o.door],stage=enc.stage;
 if(enc.waitUntil!=null){
  const note=enc.shop?({stove:'面还在锅里，店员腾出手来摆好打包碗。',seal:'店员扶住餐盒，把封签沿袋口压紧。',steam:'店员把菜分进餐盒，又回头去盛饭。'}[pick.key]||'店员正在打包。'):o.door==='lift'?'电梯一层层往上走。':['bell','gate','downstairs'].includes(o.door)?'门口有脚步声，你停下来等顾客。':'你停好车，按餐签上的要求交餐。';
  const items=[];
  if(enc.shop&&o.theme==='orange'&&pick.extra&&!o.reported)items.push(['报备慢出餐',()=>{o.reported=true;meetSheet();persist();}]);
  sheet(enc.shop?'等店员出餐':'正在交餐',note,items);
  const bar=el('progress','handoff-progress');bar.id='handoff-progress';bar.setAttribute('aria-label',enc.shop?'等餐进度':'交餐进度');bar.max=enc.waitUntil-enc.waitFrom;bar.value=Math.max(0,s.minute-enc.waitFrom);dock.append(bar);return;
 }
 if(enc.shop){
  if(!stage){
   const wait=counterWait(o,enc.arrivedAt),remaining=Math.max(0,Math.ceil(enc.arrivedAt+wait.minutes-s.minute));
   const items=[[pick.action,()=>{o.counterMinutes=wait.minutes;o.overwait=wait.extra;waitForHandoff(enc.arrivedAt,wait.minutes);},'primary']];
   if(o.theme==='orange'&&pick.extra&&!o.reported)items.push(['报备慢出餐',()=>{o.reported=true;notify('已报备，等店员出餐后核实。');meetSheet();persist();}]);
   if(!enc.asked)items.push(['问店员还要多久',()=>{enc.asked=true;meetSheet();persist();}]);
   if(['stove','steam'].includes(pick.key))items.push(['在窗口看出餐进度',()=>enterEvent(pick.key==='steam'?'D18':'D04',false,true)]);
   if(s.orders.length>1)items.push(['先去另一单',()=>{s.activeId=s.orders.find(v=>v.id!==o.id).id;leaveDoor();}]);
   sheet('店员 · '+byNode.get(o.from).name,enc.asked?'店员看了眼餐签：“'+(remaining?'大约还要 '+remaining+' 分钟。':'已经好了，核对餐号就能拿。')+'”':'“'+pick.quote+'”',items);
  }else sheet('取餐号 '+code(o.id),o.adjusted?'封签已贴好。报备核实，这单补了 3 分钟。':'店员把贴好餐签的袋子递过来。',[['核对 '+code(o.id)+'，装进餐箱',()=>{o.picked=true;log('#'+code(o.id)+' 已取餐，去'+byNode.get(o.to).name+'。');city();phone.go('map');},'primary']]);
 }else{
  if(!stage){
   const items=[[delivery.action,()=>{if(o.door==='bell')o.notice=arrivalText.bell;const help=buddyMinutes(s,o);if(help)enc.note='孟姐之前标过这个入口，少绕了一分钟。';waitForHandoff(s.minute,Math.max(1,handoffMinutes(o)+(o.door==='change'&&!enc.correctUnit?2:0)-help));},'primary']];
   if(o.door==='change'&&!enc.correctUnit)items.push(['读出门牌，请顾客确认',()=>{spend(s,1);enc.correctUnit=true;meetSheet();persist();}]);
   if(['lift','ward'].includes(o.door)&&!o.atLobby)items.push(['记下到楼时间',()=>{o.atLobby=clock(s.minute);log('#'+code(o.id)+' '+o.atLobby+' 已到楼下，仍在等交接。');meetSheet();persist();}]);
   if(contactPhase(s,o.id))items.push(['给顾客发消息',()=>phone.setChat(o.id)]);
   if(o.door==='recycling')items.push(['交完餐，顺手带到楼下垃圾点',()=>{enc.note='先把餐交妥，又花三分钟带了袋垃圾。顾客说谢谢。';waitForHandoff(s.minute,o.handoff+3);}]);
   if(o.door==='change'&&!enc.sideDone)items.push(['看楼栋图，核对单元',()=>enterEvent('D15',false,true)]);
   if(o.door==='lift'&&!enc.sideDone)items.push(['商量在楼梯间碰面',()=>enterEvent('D17',false,true)]);
   if(o.door==='ward'&&!enc.sideDone)items.push(['去看看电梯队伍',()=>enterEvent('D05',false,true)]);
   if(o.door==='door'&&!enc.sideDone){const side=o.id%2?'D16':'D19';items.push([side==='D16'?'检查袋底的水迹':'听顾客说说想画什么',()=>enterEvent(side,false,true)]);}
   const message=enc.correctUnit?'“对，是隔壁单元，麻烦你了。”':o.atLobby?'已记下 '+o.atLobby+' 到楼。约定送达时间仍是 '+clock(o.due)+'。':'“'+delivery.quote+'”';
   sheet(customerPresent(o.door,0)?'收餐人':'顾客留言',message,items);
  }else{
   const notifyCustomer=['quiet','meeting'].includes(o.door);
   const actions=[[notifyCustomer?'发到达消息，确认送达':'确认送达',()=>{
   if(notifyCustomer)o.notice=arrivalText[o.door];
   const r=receipt(s,o);if(!r)return;log('#'+code(o.id)+' '+(enc.note||delivery.note)+(notifyCustomer?'，已发到达消息':'')+'，配送费 '+money(r.fee)+' 元。');
   notify('配送费 +'+money(r.fee)+' 元 · '+(r.late?'晚到 '+r.late+' 分钟':'准时送达'));s.holdAt=null;city();if(r.late){s.conversation={kind:'late',id:r.id};showConversation();}else{returnToRoad();}checkGoal();
   },'primary']];
   if(customerPresent(o.door,stage)&&!enc.spoken){
    const speak=(question,reply)=>{enc.spoken='你说：“'+question+'”　顾客说：“'+reply+'”';if(!s.visited.includes('D09'))s.visited.push('D09');log('#'+code(o.id)+' '+enc.spoken);meetSheet();persist();};
    actions.push(['当面说声谢谢',()=>speak('谢谢，您慢用。','辛苦了，路上慢点。')],['问顾客愿不愿写评价',()=>speak('吃过以后，方便的话能写个评价吗？','好，我吃过再说。')]);
   }
   sheet(byNode.get(o.to).name,enc.spoken||enc.note||delivery.note+'。',actions);
  }
 }
}
function enterEvent(id,resume=false,returnDoor=false){
 if(!events[id])return;
 if(!resume)s.side={id,local:null,returnDoor,orderId:active()?.id??null};
 setScreen('event');s.mode='event';hud(events[id].title);dock.classList.add('event');
 const host=el('div');dock.append(host);
 function exit(){
  const back=s.side?.returnDoor,o=s.orders.find(v=>v.id===s.side?.orderId);event=null;s.flags.justLeft=id;s.side=null;
  if(back&&s.encounter&&o){meet(o,true);return;}s.holdAt=s.p.at;city();
 }
 event=openEvent(id,{theme:s.theme,view:'third',state:s,localState:s.side.local,orderId:s.side.orderId,notify,
 onChange(l){s.side.local=l;persist();},cancel:exit,finish(result){
  const back=s.side?.returnDoor,order=s.orders.find(v=>v.id===s.side?.orderId);
  if(!s.visited.includes(id))s.visited.push(id);
  const meal=result.meal?takeBreak(s,result.meal,true):null;
  log((events[id].era?'〔采访回看〕':'')+(meal||result.note));Object.assign(s.flags,result.flags);
  if(!events[id].era){spend(s,result.minutes||0);if(result.income)s.receipts.push({fee:result.income,note:result.note});}
  if(result.flags?.keptDinner){s.lastMeal=s.minute;s.strain=Math.max(0,s.strain-15);}
  if(result.flags?.trialRole){s.flags.nextJob=result.flags.trialRole;s.flags.nextStation='red';}
  if(back&&order&&s.encounter?.shop&&['D04','D18'].includes(id)){
   if(result.flags?.soupReady||result.flags?.noodleRhythm){
    order.counterMinutes=result.minutes||0;order.overwait=Math.max(0,order.counterMinutes-order.prep);order.reported=order.reported||!!result.orderAdjustment;verifyDelay(order);s.encounter.stage=1;
   }else if(result.flags?.kitchenReturn&&s.orders.length>1){s.activeId=s.orders.find(v=>v.id!==order.id).id;s.encounter=null;}
  }
  if(result.flags?.peerTookOrder||result.flags?.drinkDeclined||result.flags?.replacementPending){if(order)s.orders=s.orders.filter(x=>x.id!==order.id);s.activeId=s.orders[0]?.id??null;}
  if(back&&s.encounter){s.encounter.sideDone=true;
   if(id==='D17'&&result.flags?.sharedLanding){s.encounter.stage=1;s.encounter.note='在'+result.flags.landingFloor+'层楼梯间碰面。';}
   if(id==='D05'&&result.flags?.hospitalHandoff){s.encounter.stage=1;s.encounter.note='到了楼层口，顾客接过了餐。';}
   if(id==='D19'){s.encounter.stage=1;s.encounter.note=result.flags?.drewOnPaper?'画纸和餐袋一起交到了顾客手里。':'你说明还要赶路，把餐袋递给了顾客。';}
  }
  exit();if(meal)notify(meal);checkGoal();
 }});event.render(host);persist();
}
function beginRace(saved){
 setScreen('race');s.mode='race';hud('安全练车场');
 race=createRide({race:true,view:'first',saved:saved?.physics,onArrive:r=>{s.best=Math.max(s.best||0,r.score);log('场内绕桩练习 '+r.score+' 分。');race=null;city();notify('练习结束 · '+r.score+' 分');}});raceState=race.getState();
 sheet('场内绕桩','W 加速，A / D 转向，S 减速。到停车线停稳。',[['向前',()=>race?.step('forward')],['向左',()=>race?.step('left')],['向右',()=>race?.step('right')],['减速',()=>race?.step('slow')],['离开练习',()=>{race?.cancel();race=null;city();}] ]);persist();
}
function offerDuel(){
 if(screen!=='city'||s.p.to!==null||!raceEntry(s).available)return;
 paper('双骑报名',ptext(s.playMode==='career'?raceSchedule(s):'今天可进场一次。'),ptext('两辆电动车分道跑 176 米。先过线奖 3 元，随时可以退出。'),
  button('确认进场',()=>{modal.close();beginDuel();},'action primary'),button('这次先不跑',()=>modal.close()));
}
function beginDuel(saved){
 if(!saved&&(screen!=='city'||!enterDuel(s)))return;
 const rainy=saved?saved.rainy:weatherAt(s)==='rain';
 setScreen('race');s.mode='race';raceStart={rainy,minute:s.minute};hud('封闭场地 · 双骑计时');
 race=createDuel({rain:rainy,saved:saved?.physics,onArrive:r=>{
  const seconds=r.seconds.toFixed(1);
  const prize=settleDuel(s,r);if(prize===null)return;
  const note='双骑计时 '+seconds+' 秒，'+(prize?'你先过线，奖金 '+prize+' 元已入账。':'同行先过线。');
  log(note);race=raceStart=raceReadout=null;city();
  const ticket=el('div','finish-ticket'),rank=el('strong','',prize?'第一名':'第二名');
  ticket.append(rank,el('span','','本次用时　'+seconds+' 秒'),el('span','','个人最快　'+s.life.bestSeconds.toFixed(1)+' 秒'),el('b','',prize?'奖金　+ ¥ '+prize:'本场奖金　¥ 0'));
  paper('你过了终点线',ticket,button('回到街上',()=>modal.close(),'action primary'));checkGoal();
 }});raceState=race.getState();
 sheet('双骑计时',rainy?'赛道湿滑。W 给电，S 刹车，A / D 控方向。':'W 给电，S 刹车，A / D 控方向。');
 dock.classList.add('timed-course');
 raceReadout=el('div','race-readout');raceReadout.setAttribute('aria-label','场内计时牌');
 for(const key of ['rank','speed','time','distance']){const n=el('b','race-'+key);n.dataset.reading=key;raceReadout.append(n);}dock.append(raceReadout);
 const bar=el('div','actions race-keys');
 for(const [k,label] of [['a','向左'],['w','给电'],['s','刹车'],['d','向右']]){
  const b=button(label,()=>{});b.setAttribute('aria-label',label);b.setAttribute('aria-pressed','false');
  const press=()=>{if(!keys.includes(k))keys.push(k);b.setAttribute('aria-pressed','true');};
  const release=()=>{keys=keys.filter(x=>x!==k);b.setAttribute('aria-pressed','false');};
  b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);press();};
  b.onpointerup=b.onpointercancel=b.onlostpointercapture=release;
  b.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();press();}};
  b.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();release();}};b.onblur=release;bar.append(b);
 }
 bar.append(button('退出赛道',()=>{if(!raceStart)return;race.cancel();race=raceStart=raceReadout=null;log('提前离开赛道，回到原路。');city();}));dock.append(bar);persist();
}
function callBack(id){
 const r=s.receipts.find(v=>v.id===id);if(!r?.complaint||r.calledBack||s.p.to!==null||s.crossing||s.mode!=='city')return;
 r.calledBack=true;spend(s,2);log('#'+code(id)+' 停在路边，把送达的经过回给了站点。');notify('回访已记下，可以再接并单了。');persist();phone.refresh();hud();citySheet();
}
function openStory(){
 if(!s.story.enabled&&screen==='city'&&!s.crossing&&s.p.to===null&&s.p.at===stationId(s.theme))s.story.enabled=true;
 const id=readyChapter(s);if(id===null)return;
 s.conversation={kind:'chapter',id};showConversation();
}
function maybeStory(){
 const id=readyChapter(s);if(id===null||s.conversation||s.story.snoozed===id||modal.open||endingDialog.open||pauseMenu.open)return false;
 openStory();return true;
}
function returnToRoad(){
 if(screen!=='city')return;
 if(maybeStory())return;if(!arrivals()&&active())phone.go('map');
}
function paintMeeting(){const o=s.orders.find(v=>v.id===s.encounter?.id);if(o){drawHandoff(canvas,{shop:s.encounter.shop,quiet:!s.encounter.shop&&o.door==='quiet',waiting:!customerPresent(o.door,s.encounter.stage),desk:!s.encounter.shop&&['desk','ward','meeting'].includes(o.door),door:o.door,site:byNode.get(s.p.at),minute:s.minute,weather:weatherAt(s),theme:s.theme,variant:o.pickup,finished:!!s.encounter.stage},animation);}}
function paintStreet(){const off=screen==='end';street.draw({p:s.p,theme:s.theme,route:off?null:nav(),focus:off?null:target(),phone:phone.open,winter,minute:s.minute,trafficMinute:s.trafficMinute,weather:weatherAt(s)},animation);}
function showConversation(){
 const talk=s.conversation;if(!talk)return;const chapter=talk.kind==='chapter',r=chapter?null:s.receipts.find(v=>v.id===talk.id);
 if((chapter&&(!Number.isInteger(talk.id)||talk.id<0||talk.id>=chapters.length))||(!chapter&&!r)){s.conversation=null;persist();return;}
 stop();phone.toggle(false);if(!storyDialog.open){if(['city','end'].includes(screen)){street.resize();paintStreet();}else if(screen==='meet')paintMeeting();winterSky();}const scene=chapter?chapterScene(s,talk.id):lateScene(r);
 storyCard(storyDialog,scene,{number:chapter?talk.id:null,reply:talk.reply,canDefer:chapter,pause:pauseGame,leave:closeConversation,
  answer:opt=>{if(talk.reply)return;const reply=chapter?chooseChapter(s,talk.id,opt.id):answerLate(r,opt.id);if(!reply)return;
   talk.reply=reply;log((chapter?chapters[talk.id]:'#'+code(r.id)+' 晚到回话')+' · '+opt.label+'。'+reply);persist();showConversation();}});
 persist();
}
function closeConversation(defer=false){
 const talk=s.conversation;if(!talk)return;
 if(!talk.reply&&talk.kind==='late')return;
 if(defer&&talk.kind==='chapter'&&!talk.reply)s.story.snoozed=talk.id;
 s.conversation=null;storyDialog.close();lastFrame=0;
 if(screen==='city')citySheet();else if(screen==='meet')meetSheet();else if(screen==='end')endPage();
 persist();checkGoal();if(!endingDialog.open&&screen==='city'&&!arrivals()&&active())phone.go('map');
}
storyDialog.addEventListener('cancel',e=>{e.preventDefault();closeConversation(true);});
function endShift(){
 if(!['city','meet'].includes(screen))return;
 const pending=s.orders.length;
 paper('现在收工？',ptext(pending?'手上有 '+pending+' 单。收工会转交站点接手，未送达的单没有配送费。':'餐箱已经空了。'),button('继续这一班',()=>modal.close()),button('交班，结账',()=>{
  finishDay('今天提前交了班。');}));
}
function finishDay(reason){
 if(s.mode==='end')return;
 if(modal.open)modal.close();
 event?.destroy();event=null;race?.cancel();race=raceState=raceStart=raceReadout=null;
 for(const id of closeDay(s))log('#'+code(id)+' 转交站点，未计配送费。');
 log(reason);endPage();
}
function checkGoal(){
 if(slot!=='career'||endingDialog.open)return;
 if(!s.flags.goalReached&&cash(s)>=s.goal){
  s.flags.goalReached=true;s.flags.endingDue=true;s.reflection=reflectionEntry(s);
  log('攒到 '+s.goal+' 元，记下了这一程。');persist();
 }
 if(s.flags.endingDue&&!modal.open&&!pauseMenu.open&&!storyDialog.open){phone.toggle(false);goalReflection();}
}
function goalReflection(){
 if(slot!=='career'||!s.flags.goalReached)return;
 const oldRecord=!s.reflection&&s.flags.goalReached;
 const story=s.reflection??=reflectionEntry(s);
 if(oldRecord)story.fromOldSave=true;
 stop();delete s.flags.endingDue;s.endingOpen=true;story.goal=s.goal;lastFrame=0;
 showEnding(endingDialog,story,{save:persist,leave:leaveEnding,offDuty:screen==='end',reduced:reduced.matches,
  closeShift:()=>{leaveEnding();endShift();}});persist();
}
function leaveEnding(){s.endingOpen=false;endingDialog.close();lastFrame=0;persist();}
endingDialog.addEventListener('cancel',e=>{e.preventDefault();leaveEnding();});
function endPage(){
 setScreen('end');s.mode='end';hud('第 '+s.day+' 天 · 已收工');const line=s.diary.at(-1)?.text||'今天还没有送出一份餐。';
 sheet('今日入账　¥ '+money(shiftCash(s)),line,[['看今天的手记',()=>paper('今天怎么过的',...s.diary.slice(s.shiftStart).map(l=>ptext(l.at+'　'+l.text)))],['休息到明早 07:00',()=>nextDay(1),'primary'],['明天换个站',()=>{returningToWork=true;themeChoice=s.theme;jobChoice=s.job==='兼职'?'兼职':'全职';themePage();}],['歇两周再来',()=>nextDay(14)],['合上手记',()=>{persist();title();}],['片尾鸣谢',()=>paper('设计团队',...designTeam.map(([name,role])=>ptext(name+'　'+role)),ptext(contributor.join(' · ')),el('h3','','特别鸣谢'),el('strong','',specialThanks))] ]);persist();
 if(slot==='career'&&s.flags.goalReached)dock.querySelector('.actions').append(button('翻开 '+s.goal+' 元手记',goalReflection));
}
function nextDay(days){
 startDay(s,days);lastStreet='';mealWarn=energyWarn=false;
 log(days>1?'歇了两周，今天回来看看。':'又到出车时间。');city();maybeStory();
}
function resume(){
 lastStreet=s.street||'';mealWarn=energyWarn=false;
 restoreScene();
 if(s.conversation)showConversation();else if((s.endingOpen||s.flags.endingDue)&&s.flags.goalReached)goalReflection();
}
function restoreScene(){
 if(s.mode==='check'&&s.check){setScreen('check');checkSheet();updatePhoto();hud();return;}
 if(s.mode==='race'&&s.raceSave)return s.raceSave.kind==='duel'?beginDuel(s.raceSave):beginRace(s.raceSave);
 if(s.mode==='end')return endPage();if(s.mode==='meet'&&s.encounter)return meet(s.orders.find(o=>o.id===s.encounter.id),true);
 if(s.mode==='event'&&s.side&&events[s.side.id])return enterEvent(s.side.id,true);city();if(!arrivals()&&active()&&!s.crossing)phone.go('map');
}
const arrows={ArrowUp:'w',ArrowRight:'d',ArrowDown:'s',ArrowLeft:'a'};
for(const k of ['a','w','s','d']){const b=button(ARROW[k],()=>{},'arrow-key glass');b.setAttribute('aria-label','向 '+ARROW[k]+' 骑行');b.dataset.key=k;
 b.onpointerdown=e=>{e.preventDefault();b.setPointerCapture(e.pointerId);autoKey=null;keys=[k];};b.onpointerup=b.onpointercancel=()=>keys=[];$('pad').append(b);}
addEventListener('keydown',e=>{
 if(e.defaultPrevented||e.isComposing||e.ctrlKey||e.altKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;
 if(endingDialog.open)return;
 if(e.key.toLowerCase()==='p'&&!pauseToggle.hidden){e.preventDefault();if(!e.repeat){if(pauseMenu.open)pauseMenu.close();else pauseGame();}return;}
 if(pauseMenu.open||modal.open||storyDialog.open)return;
 if(screen==='city'&&!(phone.open&&phone.app!=='map')){if(e.code==='Space'&&(!/BUTTON/.test(e.target.tagName)||keys.length||motion.speed>0)){e.preventDefault();braking=true;autoKey=null;return;}if(['1','2','3'].includes(e.key)){e.preventDefault();selectPace(['slow','normal','fast'][Number(e.key)-1]);return;}}
 const k=arrows[e.key]||e.key.toLowerCase();if(['city','race'].includes(screen)&&DIR[k]){e.preventDefault();autoKey=null;if(!keys.includes(k))keys.push(k);}
 if(k==='escape'){if(phone.open)phone.toggle(false);else if(screen==='city')help();}
});
addEventListener('keyup',e=>{if(e.code==='Space')braking=false;const k=arrows[e.key]||e.key.toLowerCase();keys=keys.filter(v=>v!==k);});
function releaseControls(){stop();}
addEventListener('blur',releaseControls);
document.addEventListener('visibilitychange',()=>{releaseControls();lastFrame=0;if(document.hidden)persist();});addEventListener('pagehide',persist);
function breakMenu(){
 const n=needs(s),here=byNode.get(s.p.at),kitchen=/面馆|面庄/.test(here?.name);
 paper('停好车，歇一会儿',ptext((s.playMode==='career'?'疲惫 '+n.fatigue+' / 100　饥饿 '+(100-n.meal)+' / 100。':'')+(s.orders.length?'手头有 '+s.orders.length+' 单，吃饭时也在计时。':'餐箱里没有待送的单。')),
  ...mealOptions(s,kitchen).map(choice=>button(mealLabel(choice),()=>{const result=takeBreak(s,choice.id,kitchen);if(!result)return;modal.close();log(result);city();notify(result);})));
}
function stopForHealth(collision=false){
 stop();s.crossing=null;
 if(collision)recordStoryInjury(s);const incident=collision?recordCollision(s):null;
 const reason=collision?'路口发生了碰撞，你停下车，站点安排同事接走了手里的单。':'身体有些撑不住了。你把车停稳，联系站点交班，今天先休息。';
 finishDay(reason);
 const items=[ptext(reason)];if(collision&&s.story.injury?.quick)items.push(ptext('事故前已经跑完的快路段留在站表里。交给同事的单没有记成你的送达。'));
 if(incident)items.push(ptext('修车花了 12 元。'+(incident.covered?'出事时你的修车互助有效，可以报销 8 元。':'这次没有生效中的修车互助。')),
  ...(incident.covered?[button('报销这次修车费',()=>{const note=resolveIncident(s,incident.id,'repair');if(note){log(note);modal.close();endPage();notify(note);}})]:[]),
  ...(incident.channel?[button('留存订单和事故记录',()=>{const note=resolveIncident(s,incident.id,'file');if(note){log(note);persist();modal.close();notify(note);}})]:[]));
 items.push(button('查看本班结账',()=>modal.close()));paper(collision?'路口停工':'身体不适 · 停工',...items);
}
function leaveStop(key,continueBlock=true){
 signalPreview={at:s.p.at,key,until:animation+1.15};s.crossing=null;s.passKey=key;autoKey=continueBlock?key:null;citySheet();persist();
}
function paintSignal(){
 const hint=s.crossing?{at:s.p.at,key:s.crossing.key}:signalPreview;
 const badge=$('junction-light');
 if(!hint||(!s.crossing&&animation>hint.until)){badge.hidden=true;return;}
 const {color}=signal(hint.at,hint.key,s.trafficMinute);
 const label=ARROW[hint.key]+' '+({red:'红灯',amber:'黄灯',green:'绿灯'}[color]);
 if(badge.hidden||badge.getAttribute('aria-label')!==label){
  badge.hidden=false;badge.dataset.light=color;badge.firstElementChild.textContent=ARROW[hint.key];badge.setAttribute('aria-label',label);
 }
}
function crossingSheet(){
 const crossing=s.crossing;if(!crossing)return;
 const {key}=crossing,light=signal(s.p.at,key,s.trafficMinute);
 const view=[s.p.at,key,light.color,!!crossing.waiting].join('/');
 if(view===displayedSignal)return;displayedSignal=view;
 const actions=[];
 if(light.green){
  actions.push(['绿灯，继续骑行',()=>{if(signal(s.p.at,key,s.trafficMinute).green)leaveStop(key);},'primary']);
 }else if(!crossing.waiting){
  actions.push(['等绿灯再走',()=>{crossing.waiting=true;crossingSheet();persist();},'primary']);
 }
 actions.push(['先靠边看看手机',()=>{crossing.waiting=false;stop();crossingSheet();persist();phone.go(active()?'chat':'home');}]);
 if(light.color==='red')actions.push(['闯红灯',()=>{const g=signal(s.p.at,key,s.trafficMinute);if(g.color==='red')violate(key,false);else if(g.green)leaveStop(key);else crossingSheet();},'danger']);
 sheet(null,null,actions);mountDrive();paintSignal();
}
function violate(key,rolling){
 const result=redOutcome();s.crossing=null;log(rolling?'来不及停住，车越过了红灯停线。':'红灯时穿过了路口。');
 if(result==='collision'){stopForHealth(true);return false;}
 if(result==='officer'){stop();startCheck('officer');return false;}
 if(!rolling)leaveStop(key);else{s.passKey=key;notify('越过了红灯停线。');}
 return true;
}
function rideFrame(dt){
 const readingPhone=phone.open&&phone.app!=='map';
 if(s.crossing){
  const key=s.crossing.key,g=signal(s.p.at,key,s.trafficMinute),requested=keys.at(-1);
  if(!readingPhone&&requested&&requested!==key){s.crossing=null;displayedSignal='';citySheet();}
  else if(g.green&&!readingPhone&&!braking&&(requested===key||s.crossing.waiting)){leaveStop(key,!!s.crossing.waiting);}
  else{crossingSheet();return;}
 }
 if(readingPhone||!dt)return;
 const manual=keys.at(-1),wanted=manual||autoKey,p=s.p,park=p.to===null;
 const current=park?motion.heading:direction(p.at,p.to);
 if(!wanted&&(park||!motion.speed)){stopMotion(motion);syncPace();return;}
 let k=wanted||current;
 const reversing=!park&&wanted===direction(p.to,p.at);
 const slowingToTurn=reversing&&motion.speed>.01&&motion.heading===current;
 if(!park&&(!reversing||slowingToTurn))k=current;
 if(!k||park&&neighbor(p.at,k)===null){stopMotion(motion);autoKey=null;syncPace();return;}
 const weather=weatherAt(s),normal=rideMetresPerSecond(weather),reversingNow=reversing&&!slowingToTurn;
 if(park&&motion.heading&&motion.heading!==k)motion.speed=Math.min(motion.speed,normal*.55);
 if(park&&intersection(p.at)&&s.passKey!==k){
  const light=signal(p.at,k,s.trafficMinute);signalPreview={at:p.at,key:k,until:animation+1.15};
  if(!light.green){
   if(light.color==='red'&&manual&&s.pace==='fast'&&motion.heading===k&&motion.speed>normal*1.03&&!braking){if(!violate(k,true))return;}
   else{const follow=autoKey===k;stopMotion(motion);autoKey=null;s.crossing={key:k,waiting:follow};syncPace();crossingSheet();persist();return;}
  }
 }
 const goal=wanted&&!braking&&!slowingToTurn?rideMetresPerSecond(weather,s.pace):0;
 const step=roadStep(motion.speed,goal,dt,braking||slowingToTurn,weather==='rain');
 motion.speed=step.speed;syncPace();
 if(step.metres<=0)return;
 if(reversingNow||park){motion.blockMetres=motion.blockSeconds=0;motion.sampleWhole=park;motion.blockStart=s.minute-dt*MINUTES_PER_SECOND;}
 const old=p.at,edgeTo=park?neighbor(p.at,k):(reversingNow?p.at:p.to),edgeLen=meters(park||!reversingNow?old:p.to,edgeTo);
 const moveStep=move(p,k,step.metres);if(!moveStep.distance)return;
 motion.heading=k;motion.blockMetres+=moveStep.distance;motion.blockSeconds+=dt*(moveStep.distance/step.metres);s.passKey=null;
 if(park){s.offer=null;s.holdAt=null;sideOffer=null;s.life.roadEvent=null;citySheet();if(phone.app==='work'&&phone.open)phone.refresh();}
 if(p.to!==null){lastStreet=roadName(p.at,p.to);if(p.t>.54&&intersection(p.to)&&neighbor(p.to,wanted||k)!==null)signalPreview={at:p.to,key:wanted||k,until:animation+.3};}
 if(moveStep.arrived){
  s.street=lastStreet=roadName(neighbor(p.at,({w:'s',s:'w',a:'d',d:'a'})[k]),p.at);
  if(motion.sampleWhole&&motion.blockMetres>=edgeLen*.98)recordStoryBlock(s,motion.blockMetres,Math.max(motion.blockSeconds,(s.minute-motion.blockStart)/MINUTES_PER_SECOND),normal);
  if(autoKey||!manual)stopMotion(motion);autoKey=null;s.step++;s.flags.justLeft=null;
  if(!arrivals()){if(dueForPhoto(s))startCheck('photo');else{roadInvitation(s,weather);citySheet();}}persist();
 }
}
function updateDay(seconds){
 if(!['city','meet','event','race','end','check'].includes(screen))return;
 const working=screen!=='end'&&(s.orders.length>0||screen!=='city'||!!(keys.length||autoKey||motion.speed));
 tickStreet(s,seconds,working);
 updatePhoto();
 if(screen==='end'){
  if(s.minute>=NEXT_OPEN&&!modal.open)nextDay(1);
  return;
 }
 if(s.minute>=CLOSE){finishDay('22:00，站点收班了。明早七点再出车。');return;}
 if(s.offer&&s.minute>=s.offer.due){s.offer=null;citySheet();phone.refresh();persist();}
 const n=needs(s);
 if(s.playMode==='career'&&(!n.meal||!n.energy)){stopForHealth();return;}
 if(screen==='meet'&&s.encounter?.waitUntil!=null&&!finishHandoffWait()){
  const bar=$('handoff-progress');if(bar)bar.value=s.minute-s.encounter.waitFrom;
 }
 if(n.meal<24&&!mealWarn){mealWarn=true;notify('肚子饿了。到店或回站可以停下来吃饭。');}
 if(n.energy<24&&!energyWarn){energyWarn=true;notify('有点撑不住了，找个店或站点坐一会儿。');}
 if(n.meal>30)mealWarn=false;if(n.energy>30)energyWarn=false;
}
function frame(timestamp){
 const elapsed=lastFrame?Math.max(0,(timestamp-lastFrame)/1000):0,dt=Math.min(.12,elapsed);lastFrame=timestamp;
 if(!document.hidden&&!pauseMenu.open&&!endingDialog.open&&!storyDialog.open){
  updateDay(elapsed);
  if(!reading){
   if(screen==='city')rideFrame(dt);
   else if(screen==='opening')opening?.tick(dt);
   else if(screen==='race'&&race){
    if(race){const r=race;const state=r.tick(dt,Object.fromEntries(keys.map(k=>[k,true])));if(r===race)raceState=state;}
   }
  }
  animation+=dt;
  if(timestamp-lastPaint>=(reduced.matches?95:33)){
   lastPaint=timestamp;winterSky();
   if(screen==='city'||screen==='end'||screen==='check'){
    const off=screen==='end';paintStreet();
    if(off)hud('第 '+s.day+' 天 · 已收工');else{hud();phone.tick();paintSignal();}
   }
   else if(screen==='opening'&&opening)drawOpening(canvas,opening.seconds,reduced.matches);
   else if(screen==='meet'){paintMeeting();hud();phone.tick();}
   else if(screen==='title'||screen==='theme')frontage(canvas,screen==='theme'?'theme':'title',screen==='theme'?themeChoice:s.theme,animation,winter);
   else if(screen==='event'||screen==='race'){
    hud(screen==='race'?(raceStart?'封闭场地 · 双骑计时':'安全练车场'):events[s.side.id].title);
    drawScene(canvas,{...(screen==='race'?raceState:s.side.local||{}),screen:screen==='race'?'street':'event',id:screen==='race'?'B03':s.side.id,view:screen==='race'?'first':'third',theme:s.theme,weather:weatherAt(s),minute:s.minute,sceneInfo:screen==='race'?raceState.sceneInfo:s.side.local||{}},animation);
    if(raceReadout&&raceStart){
     const a=raceState,rank=a.countdown?'起步 '+a.countdown:duelGap(a);
     const values=[rank,a.kmh+' km/h',a.seconds.toFixed(1)+' 秒',a.meters+' / '+a.length+' 米'];
     Array.from(raceReadout.children).forEach((n,i)=>{if(n.textContent!==values[i])n.textContent=values[i];});hud('封闭场地 · 双骑计时');
    }
   }
  }
  if(timestamp-lastSave>2300&&['city','meet','event','race','end','check'].includes(screen)){lastSave=timestamp;if(screen==='city'||screen==='end')checkGoal();persist();}
 }
 requestAnimationFrame(frame);
}
title();
if(oldDemo)modes();
requestAnimationFrame(frame);
