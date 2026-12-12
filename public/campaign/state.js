import {sites,route,navigation,parked,move,direction,neighbor,intersection,clock} from '../city.js';
import {signal} from '../conditions.js';
import {weekdays,episodes,starts,dayStarts,sources} from './network.js';
import {scenes} from './cast.js';
import {intro,firstHandoff,openings,nights,roadside} from './days.js';
import {endings,endingIndex} from './endings.js';
import {priorProof} from './proof.js';
import {newWork,workView,handleWork} from './work.js';
import {STORE} from './slot.js';
export {STORE};
const places=new Map(sites.map(p=>[p.name,p.id]));
const at=n=>places.get(n);
const voice=(role,text)=>({role,text});
const op=(label,id)=>({label,id});
const paid=new Set(['window','towers','pot','stairs','freight','backdoor']);
export const moving=s=>['firstRide','rideA','rideB','rideC'].includes(s.phase);
const sceneOf=s=>scenes[s.episode];
export const episodeOf=s=>episodes[s.episode];
const sceneSide=s=>roadside[s.day-1];
const branchOf=(s,side)=>side?sceneSide(s).branches[s.sideBranch]:sceneOf(s).branches[s.branch];
const selectedReply=(s,side)=>!side&&s.reply===2?priorProof(s).extra:branchOf(s,side).replies[side?s.sideReply:s.reply];
function nextStop(s){
 const e=episodeOf(s);if(e.id==='ferry')return selectedReply(s,false).mark==='own-load'?'白兰新邨':'北岸轮渡';
 return e.ends[s.branch];
}
function ticket(s,from,to,budget,accepted=s.minute){return {day:s.day,from,to,accepted:Math.floor(accepted),due:Math.floor(accepted)+budget,budget};}
export function freshStory(){
 return {version:1,day:1,phase:'intro',page:0,episode:null,minute:420,traffic:420,allowance:32,path:[],history:[],receipts:[],tickets:[],ride:null,sideSeen:false,work:newWork(),cash:0,fastest:null,branch:null,reply:null,sideBranch:null,sideReply:null,nightChoice:null,ending:null,lastAct:null};
}
export function loadStory(storage){
 try{const s=JSON.parse(storage?.getItem(STORE));
 if(s?.version!==1||!Number.isInteger(s.day)||s.day<1||s.day>5||!Array.isArray(s.path)||!Array.isArray(s.history)||!Array.isArray(s.tickets)||!Array.isArray(s.receipts)||!Number.isFinite(s.minute)||!Number.isInteger(s.page)||s.page<0)return null;
 if(s.episode&&!episodes[s.episode]||s.path.some(id=>!episodes[id]))return null;
 if(moving(s)&&(!s.ride||!Number.isInteger(s.ride.p.at)||!Number.isInteger(at(s.ride.to))))return null;
 const v=view(s);if(!v||(!moving(s)&&!v.options.length)||!v.title)return null;return s;
 }catch{return null;}
}
const change=(s,phase)=>{s.phase=phase;s.page=0;};
function remember(s,label,mark,minutes,place,kind){
 s.minute+=minutes;s.history.push({day:s.day,place,label,mark,minutes,kind,at:Math.floor(s.minute),episode:s.episode});
}
const prev=s=>s.history.filter(h=>h.day<s.day);
export const currentEnding=s=>endings[s.episode]?.[s.ending];
function beginRide(s,phase,from,to){
 const dist=route(at(from),at(to)).meters;
 s.ride={from,to,p:parked(at(from)),total:dist,progress:0,speed:0};change(s,phase);
}
function finishTicket(s,to){
 const i=s.tickets.findIndex(t=>t.to===to);if(i<0)return;
 const t=s.tickets.splice(i,1)[0],delivered=Math.ceil(s.minute);
 const fee=Math.round((4.4+route(at(t.from),at(t.to)).meters*.001)*10)/10;
 s.receipts.push({...t,delivered,late:Math.max(0,delivered-t.due),fee});s.cash=Math.round((s.cash+fee)*10)/10;
 if(t.from==='桥头面馆'&&t.to==='春和里')s.fastest=Math.min(s.fastest??Infinity,delivered-t.accepted);
}
function activate(s,id){
 const e=episodes[id];s.day=e.day;s.episode=id;s.path.push(id);s.branch=s.reply=s.sideBranch=s.sideReply=null;
 s.nightChoice=null;s.proof=null;s.work=newWork();s.sideSeen=false;s.tickets=[];s.ride=null;
 s.minute=Math.max(s.day===1?s.minute:0,dayStarts[s.day-1]);s.traffic=s.minute;change(s,'open');
}
function loadAtCounter(s,e){
 if(e.pair){s.tickets=e.ends.map((to,i)=>ticket(s,e.via,to,e.id==='pair'?(i?45:20):s.allowance+(i?6:0)));}
 else if(e.id==='sample'||e.id==='trainee')s.tickets=[ticket(s,e.via,e.ends[0],s.allowance)];
 else if(e.id==='ferry')s.minute=Math.max(s.minute,18*60+51);
}
function arrive(s){
 const e=episodeOf(s),to=s.ride.to;
 if(s.phase==='firstRide'){finishTicket(s,to);change(s,'firstDoor');return;}
 if(s.phase==='rideA'){loadAtCounter(s,e);change(s,'work');return;}
 finishTicket(s,to);
 if(e.pair&&s.phase==='rideB'){change(s,'second');return;}
 change(s,'leave');
}
// Game minutes reflect distance, wet roads and waiting, independent of reading speed.
// A short leg gets more camera time per metre so a doorway is as legible as the bridge.
export function rideTick(s,dt,input={}){
 if(!moving(s)||!(dt>0)||dt>.3)return false;
 const r=s.ride,p=r.p,dest=at(r.to),nav=navigation(p,dest);
 s.traffic+=dt/1.5;
 if(!nav.meters){arrive(s);return true;}
 const leg=s.phase==='rideA',wet=s.day===2||s.day===4||s.episode==='river';
 const guided=input.guided||input.key==='guide',key=guided?direction(nav.path[0],nav.path[1]):input.key;
 const red=key&&p.to===null&&intersection(p.at)&&neighbor(p.at,key)!=null&&!signal(p.at,key,s.traffic).green;
 const target=key&&!red?r.total/(24+r.total/40)*(wet?.9:1):0;
 const gain=target>r.speed?dt*22:dt*42;
 r.speed+=Math.sign(target-r.speed)*Math.min(gain,Math.abs(target-r.speed));
 if(red||!key){r.speed=0;s.minute+=dt/15;return false;}
 const step=move(p,key,r.speed*dt);r.progress+=step.distance;s.minute+=step.distance/(wet?265:315);
 if(p.to===null&&p.at===dest){arrive(s);return true;}
 if(leg&&!s.sideSeen&&r.progress>=r.total*.48&&p.to===null){s.sideSeen=true;r.speed=0;change(s,'roadTalk');return true;}
 // A single-block ride can have no intermediate intersection. Stop at a marked curb.
 if(leg&&!s.sideSeen&&nav.path.length<=2&&p.to!==null&&r.progress>=r.total*.48){s.sideSeen=true;r.speed=0;change(s,'roadTalk');return true;}
 return false;
}
export const rideNav=s=>navigation(s.ride.p,at(s.ride.to));
export const navTarget=s=>at(s.ride.to);
function afterDay(s){
 if(s.day<5){change(s,'night');return;}
 const last=selectedReply(s,false).mark;
 s.missedBoat=s.episode==='ferry'&&s.ride.to==='北岸轮渡'&&s.minute>=19*60+10;
 s.ending=s.missedBoat?2:endingIndex(s.episode,last,prev(s));change(s,'echo');
}
function nextDay(s){
 s.day++;s.minute=dayStarts[s.day-1];s.traffic=s.minute;
 if(s.day===2)s.allowance=30;
 if(s.day>=4&&s.fastest!==null&&s.fastest<=28&&s.history.some(h=>h.day>=3&&h.mark==='short-form'))s.allowance=28;
 change(s,'fork');
}
function dialogue(s,kind,title,lines,options,art,place){
 // Readable exchanges of two people; the player decides when to turn the page.
 const pages=Math.ceil(lines.length/2),page=Math.min(s.page,pages-1),more=page<pages-1;
 return {kind,title,lines:lines.slice(page*2,page*2+2),allLines:lines,page,pages,art,place,options:more?[op('往下读','turn')]:options};
}
function callback(s){
 const last=prev(s).filter(h=>h.kind==='main').at(-1);
 if(!last)return '陆建平把昨天剩下的两把车钥匙分开挂好。';
 return '上一次在'+last.place+'，你选了「'+last.label+'」。那次交接'+(last.minutes?'占了你 '+last.minutes+' 分钟。':'没有多占时间。');
}
export function personalNote(s){
 const h=s.history.filter(h=>h.kind==='main'),r=s.receipts,late=r.filter(t=>t.late).length;
 const sample=s.fastest==null?'没有这条路的完整实跑回执。':'这条路最快用过 '+s.fastest+' 分钟。';
 const ferry=s.missedBoat?'赶到渡口是 '+clock(s.minute)+'。母亲那班 19:10 的船已经开了。':s.episode==='ferry'?(s.history.find(h=>h.day===5&&h.kind==='main')?.mark==='own-load'?'母亲按自己的船班先走了。':'这一晚，你在面馆见到了母亲。'):'周五你去了'+episodeOf(s).via+'。约饭的那通电话还留在母亲手机里。';
 return ['纸上有 '+r.length+' 次本人交餐，'+late+' 次超过接单时的时限。陪人、问路和交班另记。','桥头面馆到春和里，最早给你 32 分钟，下一班给 '+s.allowance+' 分钟。'+sample,ferry,h.length?'最后一次，你选了「'+h.at(-1).label+'」。':''];
}
function routeLabel(e){return e.title+'　·　'+e.via;}
export function view(s){
 const e=episodeOf(s),c=sceneOf(s),d=s.day-1,side=sceneSide(s),ph=s.phase;
 const talk=(title,lines,options,art=e?.art??0,place=e?.via??'沿河站')=>dialogue(s,'talk',title,lines,options,art,place);
 const onward=(label='接着听')=>[op(label,'advance')];
 if(moving(s))return {kind:'ride',title:'去'+s.ride.to,place:s.ride.from,art:5,options:[],lines:[]};
 switch(ph){
 case 'intro':return talk('第一张餐签',intro,onward('从桥头面馆出发'),s.page===0?0:1,s.page===0?'沿河站':'桥头面馆');
 case 'firstDoor':return talk('门铃通楼上',firstHandoff,onward('回站看今天的班签'),2,'春和里');
 case 'fork':{const ids=s.day===1?starts:e.next;const notes=[voice('scene',openings[d])];
 if(s.day>=4)notes.push(voice('phone','桥头面馆 → 春和里，下次派单预留 '+s.allowance+' 分钟。'+(s.allowance===28?'站里采用了跑出来的短样本。':'周二以后的报价还在用。')));
 return talk('揭一张班签',notes,ids.map(id=>op(routeLabel(episodes[id]),id)),0,'沿河站');}
 case 'open':return talk(e.title,[voice('scene',weekdays[d]+' · '+e.origin+'出班。'+(d?callback(s):'你把班签揣进外套口袋，走到这份差事的出发点。')),...c.open],onward('骑到'+e.via),e.art,e.origin);
 case 'work':{const model=workView(e.work,s.work,s);return {kind:'work',title:model.title,place:e.via,art:e.art,model,lines:[],options:model.actions.map(a=>op(a.text,a.id))};}
 case 'at':{const proof=priorProof(s),options=c.branches.map((b,i)=>op(b.say,String(i)));
 if(proof&&!s.proof)options.push(op('从手记里翻出'+proof.title,'proof'));return talk(e.title,c.at,options);}
 case 'oldPage':{const p=priorProof(s);return talk(p.title,[voice('scene',p.origin),...p.exchange],[op('当面征得同意，让对方重新核实','share'),op('合上旧记录，这次另问','keep')]);}
 case 'oldReply':{const p=priorProof(s);return talk(p.title,[voice(s.proof==='share'?p.role:'scene',s.proof==='share'?p.carry:p.privateLine)],onward('回到这次谈话'));}
 case 'exchange':{const opts=branchOf(s,false).replies.map((r,i)=>op(r.say,String(i)));if(s.proof==='share')opts.push(op(priorProof(s).extra.say,'2'));return talk(e.title,branchOf(s,false).turns,opts);}
 case 'reply':return talk(e.title,selectedReply(s,false).turns,onward('去'+nextStop(s)));
 case 'roadTalk':return talk('在路边停一停',[...side.open,...side.at],side.branches.map((b,i)=>op(b.say,String(i))),[2,5,4,1,7][d],'路边停车处');
 case 'roadExchange':return talk('在路边停一停',branchOf(s,true).turns,branchOf(s,true).replies.map((r,i)=>op(r.say,String(i))),[2,5,4,1,7][d],'路边停车处');
 case 'roadReply':return talk('回到车上',[...selectedReply(s,true).turns,...side.leave],onward('沿原路继续'),[2,5,4,1,7][d],'路边停车处');
 case 'second':return talk('箱里还有一份',[voice('scene','在'+s.ride.to+'交完第一袋，箱盖只合上了一半。'),voice('phone','下一份在'+e.ends[1-s.branch]+'，接单时的截止时刻仍是 '+clock(s.tickets[0].due)+'。')],onward('把另一袋送到'+e.ends[1-s.branch]),e.art,s.ride.to);
 case 'leave':{const receipt=s.receipts.at(-1),line=receipt?.day===s.day&&receipt.to===s.ride.to?'本人交餐 '+clock(receipt.delivered)+'，约定 '+clock(receipt.due)+'，'+(receipt.late?'晚到 '+receipt.late+' 分钟。':'赶上了。'):'这段是走访或交班，两地之间的路照样要走。';
 return talk(e.title,[...c.leave,voice('scene',line)],onward(d===4?'把手机交到对方手里':'去听今晚的留言'),e.art,s.ride.to);}
 case 'night':return talk(nights[d].title,nights[d].open,nights[d].options.map((o,i)=>op(o.label,String(i))),nights[d].art,'收班后');
 case 'nightReply':return talk(nights[d].title,nights[d].options[s.nightChoice].answer,onward('收好手记，到'+weekdays[d+1]),nights[d].art,'收班后');
 case 'echo':{const x=currentEnding(s);const opening=s.missedBoat?[voice('scene','周立衡抵达渡口时，跳板已经收起。隔着水，叶晓宁把手伸进口袋，摸到了那双还没拆的筷子。'),voice('family','我得先走了。你到了岸边，别贴着风口站。')]:x.open;return talk(x.title,opening,x.acts.map(([label],i)=>op(label,String(i))),x.art,'换到对方的位置');}
 case 'ending':{const x=currentEnding(s);return {kind:'ending',title:x.title,art:x.art,place:'五天以后',lines:[voice(x.role,x.acts[s.lastAct][1]),voice('scene',x.question)],options:[op('翻看五天手记','notebook')]};}
 default:throw Error('剧情进度无效');
 }
}
export function choose(s,id){
 const v=view(s);if(!v.options.some(o=>o.id===id))return false;
 if(id==='turn'){s.page++;if(s.phase==='intro'&&s.page===2)s.minute=439;return true;}
 const ph=s.phase,e=episodeOf(s),n=Number(id);
 switch(ph){
 case 'intro':s.minute=439;s.tickets=[ticket(s,'桥头面馆','春和里',32,420)];beginRide(s,'firstRide','桥头面馆','春和里');break;
 case 'firstDoor':change(s,'fork');break;
 case 'fork':activate(s,id);break;
 case 'open':beginRide(s,'rideA',e.origin,e.via);break;
 case 'roadTalk':s.sideBranch=n;change(s,'roadExchange');break;
 case 'roadExchange':{s.sideReply=n;const r=selectedReply(s,true);remember(s,r.say,r.mark,r.minutes,'路边停车处','road');change(s,'roadReply');break;}
 case 'roadReply':change(s,'rideA');break;
 case 'work':if(!handleWork(e.work,s.work,s,id))return false;if(s.work.done){remember(s,s.work.result,'work-'+e.work,e.work==='lift'?(s.work.value===7?4:8):e.work==='badge'?3:2,e.via,'work');change(s,'at');}break;
 case 'at':if(id==='proof'){change(s,'oldPage');break;}s.branch=n;change(s,'exchange');break;
 case 'oldPage':{const p=priorProof(s);s.proof=id;remember(s,(id==='share'?'当面核实':'收起')+p.title,'proof-'+p.kind,id==='share'?2:0,e.via,'paper');change(s,'oldReply');break;}
 case 'oldReply':change(s,'at');break;
 case 'exchange':{s.reply=n;const r=selectedReply(s,false);remember(s,r.say,r.mark,r.minutes,e.via,'main');change(s,'reply');break;}
 case 'reply':{const to=nextStop(s),mark=selectedReply(s,false).mark;
 if(!s.tickets.length&&(paid.has(e.id)||['extra','split','ferry','lastorder'].includes(e.id)&&mark==='own-load'))s.tickets=[ticket(s,e.via,to,Math.max(16,Math.ceil(route(at(e.via),at(to)).meters/265)+14))];
 beginRide(s,'rideB',e.via,to);break;}
 case 'second':beginRide(s,'rideC',s.ride.to,e.ends[1-s.branch]);break;
 case 'leave':afterDay(s);if(s.phase==='night')s.minute=Math.max(s.minute,19*60+10);break;
 case 'night':{s.nightChoice=n;const o=nights[s.day-1].options[n];remember(s,o.label,o.mark,o.minutes,'收班后','night');change(s,'nightReply');break;}
 case 'nightReply':nextDay(s);break;
 case 'echo':s.lastAct=n;change(s,'ending');break;
 default:return false;
 }
 return true;
}
export {weekdays,episodes,sources};
