import {needs,weatherAt} from './conditions.js';
import {themes,byNode,sites,targetOf,clock,distanceLabel,direction,ARROW,roadName} from './city.js';
import {policy,ruleRows,sourceLinks} from './rules.js';
import {credits,eventCredits,makers} from './credits.js';
import {drawMap,makeMap} from './atlas.js';
import {chapters,storyHint,readyChapter} from './dispatch-story.js';
import {cash,shiftCash,ratings,unresolvedComplaint} from './session.js';
import {el,button,link,disclosure,money,code} from './ui.js';
import {handoffs,orderNote} from './handoffs.js';
import {contactPhase} from './contact.js';
import {grades,stationProgress,dutyOptions} from './station-life.js';
import {raceSchedule} from './duel.js';
import {chatLimits,letters,shortText,chatDay,dailyChatCount,reserveChat,factCheck} from './chat-limits.js';

const apps={work:['工作台','M3 7h18v13H3z M8 7V3h8v4 M4 12h16'],map:['地图','M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15'],chat:['消息','M3 4h18v13H9l-5 4v-4H3z M7 9h10 M7 12h7'],wallet:['账本','M4 3h15v18H4z M8 8h7 M8 12h7 M8 16h4'],station:['站务','M2 10l10-7 10 7 M5 9v12h14V9 M9 21v-8h6v8'],diary:['手记','M3 5h7l2 2 2-2h7v14h-7l-2 2-2-2H3z M12 7v13'],gpt:['GPT','M4 4h16v13H9l-4 4v-4H4z M8 8h8 M8 12h5']};
function icon(path){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),p=document.createElementNS(ns,'path');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');p.setAttribute('d',path);
 p.setAttribute('fill','none');p.setAttribute('stroke','currentColor');p.setAttribute('stroke-width','1.8');p.setAttribute('stroke-linejoin','round');svg.append(p);return svg;
}
const say=t=>el('p','',t);
function localReply(text,mode){
 if(/雨|路滑|绕|迟|堵/.test(text))return '知道了，路上慢一点。到楼下再跟我说。';
 if(/餐|等|厨房|店/.test(text))return '收到，你拿到餐再跟我说一声。';
 if(/好评|打分|评价/.test(text))return '我先看看收到的餐，吃过再写吧。';
 return orderNote(mode);
}
export function stationTable(theme){
 const table=el('table','rule-table');table.setAttribute('aria-label',themes[theme].name+'的游戏站规');
 const body=el('tbody');for(const [label,text] of ruleRows(theme)){const tr=el('tr'),th=el('th','',label);th.scope='row';tr.append(th,el('td','',text));body.append(tr);}table.append(body);return table;
}
export function createPhone(read,cmd){
 const phone=document.querySelector('#phone'),content=document.querySelector('#phone-content'),caption=document.querySelector('#phone-title'),home=document.querySelector('#phone-home');
 let app='home',open=false,wide=false,selectedChat=null,shownRules=null,lastKey='',activeMap=null,routeLine=null,metersLine=null;
 let visitRequest=null;
 const threads=new Map(),drafts=new Map(),sending=new Map(),controllers=new Set();
 const expandedStation=new Set();
 let storage;try{storage=localStorage;}catch{}
 let shownChatDay='',shownOnline=true;
 const paint=()=>{if(open)render();};
 const s=()=>read().s;
 const act=(label,run)=>button(label,run,'phone-action');
 function toggle(value,screen){
  open=value;if(screen)app=screen;
  phone.hidden=!open;document.querySelector('#world').classList.toggle('phone-open',open);
  document.querySelector('#phone-toggle').setAttribute('aria-expanded',String(open));
  if(open){if(app!=='map')cmd.stop();render();}else activeMap=null;
 }
 function go(next){app=next;toggle(true);}
 function initVisit(){return visitRequest??=fetch('/api/visit',{credentials:'same-origin'}).catch(()=>null);}
 function setChat(id){selectedChat=id;go('chat');}
 function ordersPane(){
  const state=s(),o=state.offer,area=el('div');
  area.append(el('h3','',themes[state.theme].name+'骑手端'));
  if(o&&state.mode==='city'){
   area.append(el('div','phone-fare','¥ '+money(o.fee)),say(byNode.get(o.from).name+' → '+byNode.get(o.to).name),
    say(clock(o.due)+' 前送达 · '+distanceLabel(o.leg1+o.leg2)),...(o.queueMinutes?[say('先送 #'+code(o.afterId)+'，留了 '+o.queueMinutes+' 分钟。')]:[]),...(o.trialCut?[say('站里试算，本站余量少 '+o.trialCut+' 分钟。')]:[]),act('接下这单',()=>cmd.accept()),act('略过这单',()=>cmd.skip()));
  }else if(state.orders.length&&unresolvedComplaint(state))area.append(say('有一条晚到反馈待回访，回访前一次只能接一单。'),act('打开账本',()=>go('wallet')));else if(state.mode==='city'&&state.orders.length<2)area.append(act('查看附近派单',()=>cmd.offer()));
  for(const item of state.orders){
   const d=disclosure('#'+code(item.id)+'　'+(item.picked?'去送餐':'去取餐'),say(byNode.get(item.from).name+' → '+byNode.get(item.to).name),say(clock(item.due)+' 前送达'));
   if(state.mode==='city')d.append(act('导航这一单',()=>cmd.follow(item.id)));
   d.append(act(contactPhase(state,item.id)?'联系这位顾客':'查看交接备注',()=>setChat(item.id)));d.open=state.activeId===item.id;area.append(d);
  }
  area.append(act('我的余额　¥ '+money(cash(state)),()=>go('wallet')));return area;
 }
 function mapPane(){
  const {s:state,target,nav}=read();
  const area=el('div'),o=state.orders.find(o=>o.id===state.activeId);
  area.append(el('h3','',target!=null?byNode.get(target).name:'苏河街区'));
  activeMap=makeMap();activeMap.classList.add('map-art');area.append(activeMap);
  routeLine=el('p','nav-turn');metersLine=el('p','');area.append(routeLine,metersLine);
  updateMap();
  if(o&&target===targetOf(o))area.append(disclosure('这单怎样估时',say('路上 '+o.travel+' 分钟'+(o.signalMinutes?'（含等灯 '+o.signalMinutes+' 分钟）':'')+'，预计等餐 '+(o.prepWait??o.prep)+' 分钟，交接 '+(o.handoffEstimate??o.handoff)+' 分钟，余量 '+o.buffer+' 分钟。'+(o.queueMinutes?'已另留前单 '+o.queueMinutes+' 分钟。':'')+(o.trialCut?'试算缩短了 '+o.trialCut+' 分钟。':'')),say('取餐 '+distanceLabel(o.leg1)+'，送餐 '+distanceLabel(o.leg2)+'。')));
  area.append(act(wide?'看当前路线':'看全城',()=>{wide=!wide;render();}));
  const select=el('select');select.setAttribute('aria-label','要去的地点');
  for(const place of sites){const opt=el('option','',place.name);opt.value=place.id;select.append(opt);}
  select.value=target??state.p.at;if(select.selectedIndex<0)select.selectedIndex=0;
  if(state.mode==='city')area.append(disclosure('找一个地方',select,act('导航到这里',()=>cmd.waypoint(Number(select.value)))));
  return area;
 }
 function updateMap(){
  if(!activeMap)return;const {s:state,nav,target}=read();drawMap(activeMap,state.p,nav,target,wide);
  const a=nav?.path[0],b=nav?.path[1];
  routeLine.textContent=b==null?(target==null?'沿街自由骑行':'已到目的地'):ARROW[direction(a,b)]+'　沿'+roadName(a,b)+'骑行';
  metersLine.textContent=target==null?'选择一个地点开始导航。':'距门口 '+distanceLabel(nav.meters);
 }
 function chatPane(){
  const state=s(), contacts=[...state.orders,...state.receipts.filter(r=>r.id&&handoffs[r.door]).slice(-4).reverse()];
  const area=el('div');if(!contacts.length){area.append(say('接单后，这里会出现这单的顾客。'));return area;}
  let o=contacts.find(o=>o.id===selectedChat)||contacts.find(o=>o.id===state.activeId)||contacts[0];selectedChat=o.id;
  const sel=el('select');sel.setAttribute('aria-label','选择对话订单');
  for(const a of contacts){const opt=el('option','','#'+code(a.id)+'　'+byNode.get(a.to).name);opt.value=a.id;sel.append(opt);}sel.value=o.id;sel.onchange=()=>setChat(+sel.value);area.append(sel);
  const thread=threads.get(o.id)||[];threads.set(o.id,thread);
  const log=el('div','bubbles');log.setAttribute('aria-live','polite');log.setAttribute('role','log');log.append(el('div','bubble theirs','订单备注　'+orderNote(o.door)));
  for(const m of thread){log.append(el('div','bubble '+(m.role==='user'?'mine':m.error?'fault':'theirs'),m.text));if(m.modeLabel)log.append(el('span','msg-mode',m.modeLabel));}
  if(sending.has(o.id))log.append(el('div','typing','顾客正在回复…'));
  if(o.notice)log.append(el('div','bubble mine',o.notice));
  area.append(log);requestAnimationFrame(()=>{log.scrollTop=log.scrollHeight;});
  if(!contactPhase(state,o.id)){
   area.append(say(!state.orders.some(a=>a.id===o.id)?'订单已结束。':state.encounter?.shop?'正在窗口取餐。':'正在现场交接。'));return area;
  }
  const form=el('form','composer'),input=el('input'),meter=el('p','chat-count'),source=el('small','chat-source'),send=el('button','send','发送');
  shownChatDay=chatDay(Date.now());shownOnline=navigator.onLine!==false;
  input.type='text';input.placeholder='给顾客发消息';input.setAttribute('aria-label','给顾客发消息');input.value=drafts.get(o.id)||'';
  meter.id='chat-count';source.id='chat-source';input.setAttribute('aria-describedby','chat-count chat-source');send.type='submit';
  function update(){
   const n=letters(input.value).length,remaining=Math.max(0,chatLimits.daily-dailyChatCount(storage,chatDay(Date.now())));
   meter.textContent=n+' / '+chatLimits.chars+' 字　'+(remaining?'今天还可发 '+remaining+' 次':'今天已聊满');
   source.hidden=!remaining;
   source.textContent=navigator.onLine===false?'当前离线，此次使用本地对白':factCheck({text:input.value,note:''})?'此次按订单与站规核对':'此次回复会由 GPT-6 Luna 生成';
   send.disabled=!input.value.trim()||n>chatLimits.chars||!remaining||sending.has(o.id);
  }
  function limit(composing){if(!composing)input.value=shortText(input.value);drafts.set(o.id,input.value);update();}
  input.oninput=e=>limit(e.isComposing);input.oncompositionend=()=>limit(false);update();
  form.append(input,send);form.onsubmit=e=>{e.preventDefault();if(send.disabled||letters(input.value).length>chatLimits.chars)return;sendMessage(o,input.value.trim());};area.append(form,meter,source);return area;
 }
 async function sendMessage(order,text){
  const phase=contactPhase(s(),order.id);if(!phase||sending.has(order.id))return;
  const thread=threads.get(order.id),pending=new AbortController();controllers.add(pending);
  const history=thread.filter(x=>!x.error).slice(-4).map(x=>({role:x.role,text:shortText(x.text)}));
  sending.set(order.id,pending);const timer=setTimeout(()=>pending.abort(),33000);
  try{
   if(!await reserveChat(storage)){thread.push({role:'notice',error:true,text:'今天已聊满50次，明天再来。'});return;}
   thread.push({role:'user',text});drafts.delete(order.id);paint();
   let reply;
   if(navigator.onLine===false)reply={reply:localReply(text,order.door),mode:'local'};
   else{
    await initVisit();const resp=await fetch('/api/scene',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({text,history,order:order.id,handoff:order.door,phase,theme:order.theme,scene:'D09'}),signal:pending.signal});
    if(!resp.ok&&resp.status<500){const data=await resp.json();thread.at(-1).error=true;thread.push({role:'notice',error:true,text:data.error||'发送失败，请改写后重发。'});return;}
    if(!resp.ok)throw Error('unavailable');reply=await resp.json();if(typeof reply.reply!=='string')throw Error('unavailable');
   }
   const labels={network:'当前网络的课堂额度已用完',quota:'站点在线额度已用完',repeat:'这句话已处理'};
   const label=reply.mode==='local'?(labels[reply.reason]||'网络或服务暂不可用')+' · 本地对白':reply.mode==='fact'?'按订单与站规核对':'GPT-6 Luna 生成';
   thread.push({role:'assistant',text:shortText(reply.reply),modeLabel:label});
  }catch{thread.push({role:'assistant',text:shortText(localReply(text,order.door)),modeLabel:'网络或服务暂不可用 · 本地对白'});}
  finally{clearTimeout(timer);controllers.delete(pending);if(sending.get(order.id)===pending){sending.delete(order.id);if(app==='chat'&&selectedChat===order.id)paint();}}
 }
 function ledger(){
  const state=s(),area=el('div');area.append(el('div','phone-fare','¥ '+money(cash(state))),say('本班入账 ¥ '+money(shiftCash(state))));
  const entries=state.receipts.slice().reverse();if(!entries.length)area.append(say('送达第一单，这里就会有第一笔收入。'));
  for(const r of entries){
   if(r.id==null){area.append(say(r.note+'　¥ '+money(r.fee)));continue;}
   let label=r.excused?'已核实免责':r.late?'晚到 '+r.late+' 分钟':'准时';
   const group=disclosure('#'+code(r.id)+'　¥ '+money(r.fee),say(byNode.get(r.to).name+' · '+label),say('约定 '+clock(r.due)+'，交接 '+clock(r.at)+'。'+(r.job?' 岗位 · '+r.job:'')));
   if(r.customerChoice)group.append(say(({explain:'说明了当时的经过',listen:'留步听了顾客的话',leave:'只确认了送达'})[r.customerChoice]+'。'));
   if(r.complaint){group.append(say(r.calledBack?'已完成回访。':'顾客向站点留了反馈。'));if(!r.calledBack&&state.mode==='city'&&state.p.to===null&&!state.crossing)group.append(act('停好车，回访这单 · 2 分钟',()=>cmd.callback(r.id)));else if(!r.calledBack)group.append(say('在街边停稳后可以回访。'));}
   if(r.late&&!r.reviewed)group.append(act('提交等餐记录复核',()=>cmd.appeal(r.id)));
   if(r.reviewed)group.append(say(r.excused?'复核通过，已撤销晚到责任。':'已复核，已记等餐仍不足以解释全部晚到时间。'));
   if(r.id===entries[0]?.id)group.open=true;area.append(group);
  }return area;
 }
 function rules(){
  const state=s(),area=el('div'),key=shownRules||state.theme;
  const p=stationProgress(state),life=state.life;
  const career=disclosure(themes[state.theme].station+' · '+grades[p.grade],
   say('已送 '+p.orders+' 单，实际出车 '+p.shifts+' 班，完成值班 '+p.duties+' 次。'));
  if(p.next){
   career.append(say('申请'+grades[p.grade+1]+'需本站 '+p.next.orders+' 单、'+p.next.shifts+' 个有送达的班次'+(p.next.duties?'、'+p.next.duties+' 次值班':'')+'。'));
   if(p.eligible&&p.atDesk)career.append(act('申请'+grades[p.grade+1],()=>cmd.station('promote')));
  }
  if(p.grade&&p.atDesk&&p.lastDuty!==state.day)for(const [id,label,min] of dutyOptions(p.grade))career.append(act(label+' · '+min+' 分钟',()=>cmd.station('duty',id)));
  if(p.lastDuty===state.day)career.append(say('今天的值班已记上了。'));
  if(!p.atDesk)career.append(say('清空餐箱后回本站，可办晋升和值班。'));
  const cover=disclosure('事故与保障',say(state.theme==='red'&&state.job==='全职'?'本站全职骑手发生工作事故，向用工单位留存材料。':'配送途中发生事故，可以留存订单记录，请平台跟进职业伤害材料。'),
   say('站内另有修车互助。3 元保 3 个游戏日，有效期内碰撞修车 12 元，可报销 8 元。'),link(...sourceLinks.protection));
  if(life.coverUntil>=state.day)cover.append(say('修车互助已生效，到第 '+life.coverUntil+' 天收班。'));
  else if(state.mode==='city'&&state.p.to===null&&!state.crossing&&cash(state)>=3)cover.append(act('付 3 元加入修车互助',()=>cmd.station('join')));
  else cover.append(say('攒够 3 元，停到路边即可加入。'));
  for(const entry of [...life.incidents].reverse()){
   const n=byNode.get(entry.where)?.name||'路口';
   cover.append(say('第 '+entry.day+' 天 '+clock(entry.at)+' · '+n+'　'+(entry.orders.length?'订单 '+entry.orders.map(code).join('、'):'当时没有在途单')));
   if(entry.channel)cover.append(entry.filed?say(entry.channel+'已提交，等待跟进。'):act('提交'+entry.channel,()=>cmd.station('file',entry.id)));
   if(entry.covered)cover.append(entry.paid?say('修车互助 8 元已到账。'):act('报销这次修车费',()=>cmd.station('repair',entry.id)));
  }
  for(const [id,pane] of [['career',career],['cover',cover]]){
   pane.open=expandedStation.has(id);pane.ontoggle=()=>{if(pane.isConnected){if(pane.open)expandedStation.add(id);else expandedStation.delete(id);}};area.append(pane);
  }
  if(state.playMode==='career')area.append(disclosure('双骑报名记录',say(raceSchedule(state)),say('两场至少隔三个游戏日。退出也计一次；普通绕桩可以随时练。')));
  const sel=el('select');sel.setAttribute('aria-label','查看哪个站的规则');for(const [k,v] of Object.entries(themes)){const o=el('option','',v.name+' · '+v.station);o.value=k;sel.append(o);}sel.value=key;sel.onchange=()=>{shownRules=sel.value;render();};
  area.append(sel,say('本局站规 · 游戏模拟数值'),stationTable(key),link(...sourceLinks[key]));
  if(state.theme==='orange')area.append(say('当前服务分　'+ratings(state).points));
  if(state.theme==='red')area.append(say('本班岗位　'+state.job));
  return area;
 }
 function journal(){
  const state=s(),area=el('div'),status=say('');status.className='rider-condition';updateCondition(status,state);
  area.append(el('h3','','第 '+state.day+' 天'),status,act('收工结账',()=>cmd.endShift()));
  if(state.story.enabled){
   area.append(el('h3','','站里的人　'+state.story.chapter+' / 5'),say(storyHint(state)));
   if(readyChapter(state)!==null)area.append(act('翻开「'+chapters[state.story.chapter]+'」',cmd.story));
   if(state.story.trial)area.append(say('这份手记里的新派单，比最初少留 '+state.story.cut+' 分钟。'));
  }
  if(state.playMode==='career'&&state.flags.goalReached)area.append(act('翻开 '+state.goal+' 元手记',cmd.goalReflection));
  for(const l of state.diary.slice(-40).reverse())area.append(say(l.at+'　'+l.text));return area;
 }
 function updateCondition(element,state){
  const n=needs(state),weather=weatherAt(state)==='rain'?'雨天':'晴天';
  const text=state.playMode==='career'?weather+'　饥饿 '+(100-n.meal)+' / 100　疲惫 '+n.fatigue+' / 100':weather+'　沙盒模式';
  if(element.textContent!==text)element.textContent=text;
 }
 function attribution(){
  const area=el('div');area.append(el('h3','','取材与制作'),say('《外卖骑手，困在系统里》　赖祐萱，《人物》，2020 年 9 月 8 日。'),link(...sourceLinks.article));
  const search=el('input');search.type='search';search.placeholder='查场景、人物或章节';search.setAttribute('aria-label',search.placeholder);area.append(search);const list=el('div');
  function show(){
   list.replaceChildren();const q=search.value.trim();
   for(const [label,where,use,key] of [...credits,...eventCredits]){
    if(q&&![label,where,use].some(x=>x.includes(q)))continue;
    const item=disclosure(label,say(where),say(use));if(key)item.append(link(...sourceLinks[key]));list.append(item);
   }
   for(const [name,use,...sources] of makers){if(q&&!(name+use).includes(q))continue;const d=disclosure(name,say(use));for(let i=0;i<sources.length;i+=2)d.append(link(sources[i],sources[i+1]));list.append(d);}
   if(!list.children.length)list.append(say('没有找到这一条。试试“电梯”或“出餐”。'));
  }
  search.oninput=show;show();area.append(list);return area;
 }
 function render(){
  activeMap=null;lastKey='';caption.textContent=app==='home'?'骑手手机':apps[app][0];home.hidden=app==='home';content.replaceChildren();
  if(app==='home'){
   const grid=el('div','apps');for(const [k,[label,path]] of Object.entries(apps)){const b=button('',()=>go(k),'app-icon tone-'+k);b.dataset.app=k;const glyph=el('i');glyph.append(icon(path));b.append(glyph,el('span','',label));grid.append(b);}content.append(grid);
  }else content.append(({work:ordersPane,map:mapPane,chat:chatPane,wallet:ledger,station:rules,diary:journal,gpt:attribution})[app]());
  content.scrollTop=0;
 }
 function tick(){
  if(!open)return;const state=s();document.querySelector('#phone-clock').textContent=clock(state.minute);
  if(app==='diary'){const status=content.querySelector('.rider-condition');if(status)updateCondition(status,state);}
  if(app==='chat'&&shownChatDay&&(shownChatDay!==chatDay(Date.now())||shownOnline!==(navigator.onLine!==false))){shownChatDay=chatDay(Date.now());shownOnline=navigator.onLine!==false;render();}
  if(app==='map'&&activeMap){const k=[state.p.at,state.p.to,Math.round(state.p.t*22),state.activeId,state.waypoint].join('.');
   if(k!==lastKey){updateMap();lastKey=k;}}
 }
 home.onclick=()=>go('home');document.querySelector('#phone-close').onclick=()=>toggle(false);document.querySelector('#phone-toggle').onclick=()=>toggle(!open);
 document.querySelector('#phone-bar').onclick=()=>go('home');
 return {toggle,go,setChat,tick,refresh:paint,get open(){return open;},get app(){return app;},clear(){for(const ctrl of controllers)ctrl.abort();sending.clear();threads.clear();drafts.clear();selectedChat=null;shownRules=null;app='home';}};
}
