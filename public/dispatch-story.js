// The people in this station story are fictional. Dispatch samples stay inside this save.
export const chapters=['红皮本','餐袋背面的时间','群里那张截屏','午峰的搭档','联名那一栏'];
export function newStory(enabled){
 return {enabled,chapter:0,choices:[],deliveries:0,quickBlocks:0,trialOrders:0,peerAt:0,cut:0,injury:null,stamp:null,trial:null,snoozed:null};
}
export function readyChapter(s){
 const a=s.story;
 if(!a?.enabled||a.chapter>=chapters.length||s.crossing||s.p.to!==null)return null;
 if(a.chapter===1)return s.mode==='meet'&&s.encounter?.shop?1:null;
 if(s.mode!=='city'&&s.mode!=='end')return null;
 if(a.chapter===0)return 0;
 if(a.chapter===2&&(a.deliveries||a.injury))return 2;
 if(a.chapter===3&&(a.trialOrders||a.injury?.trial))return 3;
 if(a.chapter===4&&(a.trialOrders>a.peerAt||s.mode==='end'||!s.orders.length&&s.p.at===s.story.station))return 4;
 return null;
}
export const storyHint=s=>['翻开孟姐的红皮本','下一次取餐时，问店员那张餐签','交完一单，看看站群里的截屏','跑一张新时限的单，再听孟姐怎么说','再送一单，或空箱回本站看联名册','站里的故事已写进手记'][s.story.chapter];
export function recordStoryBlock(s,metres,seconds,normalSpeed){
 if(!s.story.enabled||!s.orders.length||metres<60||seconds<=0||metres/seconds<=normalSpeed*1.07)return;
 s.story.quickBlocks++;
 const o=s.orders.find(v=>v.id===s.activeId)||s.orders[0];o.quickBlocks=(o.quickBlocks||0)+1;
}
function checkTrialSample(s,o){
 const a=s.story,t=a.trial;
 if(!t||t.hadQuick||t.revised||a.chapter<3||a.chapter>=5||!o.trialOrder||!(o.quickBlocks>=2)||a.cut>=3)return;
 a.cut++;t.revised={day:s.day,id:o.id,cut:a.cut,afterPeer:a.chapter===4};
}
export function recordStoryInjury(s){
 if(!s.story.enabled||!s.orders.length)return;
 const o=s.orders.find(o=>o.id===s.activeId)||s.orders[0];
 s.story.injury={day:s.day,id:o.id,quick:o.quickBlocks||0,trial:!!o.trialOrder};checkTrialSample(s,o);
}
export function recordStoryDelivery(s,o,r){
 if(!s.story.enabled)return;
 s.story.deliveries++;checkTrialSample(s,o);if(o.trialOrder)s.story.trialOrders++;
 if(o.signedSlip)s.story.stamp={id:o.id,wait:r.counterMinutes||0};
}
const option=(id,label)=>({id,label});
export function chapterScene(s,n){
 const a=s.story;
 if(n===0)return {speaker:'孟姐 · 站群语音',title:chapters[n],art:'D27',
  lines:['“第一天？我姓孟。你看群里那张午峰表，只有取餐和送达两列。我这儿还有本小的。”','她翻开一页。两行数字中间，铅笔写着「等汤，六分」。'],
  options:[option('notes','借我一页，我也记记'),option('screen','我先照手机上的时间跑')]};
 if(n===1)return {speaker:'店员 · 取餐窗口',title:chapters[n],art:'D04',
  lines:[a.choices[0]==='notes'?'孟姐给你的纸还夹在手机壳里。店员看见了，转过餐签，把背面朝上。':'取餐架旁压着一摞纸。店员把笔递到窗口：“你要不要也留个出餐时间？”',
   '“你从门口进来，我就看见你了。袋子什么时候到你手上，我给你写。”'],
  options:[option('stamp','请他在餐签上记一笔'),option('bag','只核餐号，把笔还给他')]};
 if(n===2){
  const hurt=a.injury,quick=a.quickBlocks;
  const scene=hurt?'群里转来你第 '+hurt.day+' 天那张事故交接单。受伤后，同事接走了餐。'+(hurt.quick?'你出事前骑得快的 '+hurt.quick+' 段路，已经记进了统计。':'这单没有送完，表上没有送达用时。'):
   '站长周师傅发来小周的交接单。小周赶午峰在路口摔伤，请同事接走了餐。那单没有送达时间，摔倒前两段骑得快的路却进了表。';
  return {speaker:'周师傅 · 站群',title:chapters[n],art:'D11',lines:[scene,
   quick?'周师傅：“最近一班，你自己就有 '+quick+' 段比正常档快。片区要拿这些短记录，把下一批单的余量减三分钟。”':
    '周师傅：“片区把几段最快的路合在一起，下一批单的余量准备少给两分钟。孟姐明天也照这张表跑。”'],
   options:[option('context',a.stamp?'把留着的餐签一并发过去':'补一句，路段用时里没有交餐'),option('ack','先回收到，照站里发的表跑')]};
 }
 if(n===3){
  const listened=a.choices[2]==='context';
  return {speaker:'孟姐 · 午峰语音',title:chapters[n],art:'D20',
   lines:[...(a.trial?.revised?['周师傅把你试算单上两段特别快的路圈了出来，下一批单又少留了一分钟。']:[]),'孟姐：“我手上新来那张也少了 '+a.cut+' 分钟。刚过桥，楼上的电话就打来了。”',
    listened?'“昨晚我看到你在群里替等餐的人说话。明天换班，愿不愿意跟我一起把每一趟写全？”':
     a.quickBlocks?'“你那几段骑得快，怎么成了我每天都得跑到的数？今天的午峰你自己认门，我得先顾我的单。”':'“群里问的时候你回了收到。以前我顺手给你认入口，今天我也得赶自己的单。午峰，咱俩先各跑各的。”'],
   options:[option('partner','把这几趟摊开，跟孟姐一起记'),option('alone','我先顾自己手里这单')]};
 }
 const together=a.choices[3]==='partner';
 return {speaker:'周师傅 · 当班交接',title:chapters[n],art:'D27',
  lines:[...(a.trial?.revised&&a.trial.revised.afterPeer?['这两天，你试算单上的两段快路又让新派单的余量少了一分钟。']:[]),together?'孟姐把两个人的餐签放在一块儿：“同一栋楼，我等了电梯，他那趟是一楼开的门。两趟都得交上去。”':'你打开站群，孟姐已经独自交了她那一叠记录。周师傅给你留了一栏。',
   '“试算得留个处理意见。”周师傅把手机递过来，“你这一栏怎么写？”'],
  options:[option('review',together?'和孟姐一起署名，请站点复核':'署自己的名，要求留下等候记录'),option('keep','保留现在的时限，先接着跑')]};
}
export function chooseChapter(s,n,choice){
 const a=s.story;if(!a.enabled||n!==a.chapter||!chapterScene(s,n).options.some(v=>v.id===choice))return null;
 let reply;
 if(n===0)reply=choice==='notes'?'孟姐撕下一页：“回头咱俩对对。同一条路，你也许跟我跑得不一样。”':'孟姐把本子收好：“成。哪天时间对不上了，你再来找我。”';
 if(n===1){
  const o=s.orders.find(v=>v.id===s.encounter?.id);
  if(!o||!s.encounter.shop)return null;
  if(choice==='stamp'){o.signedSlip=true;reply='店员夹上餐签：“拿餐的时候我再填最后一笔。”这张单的实际等餐时间会随收据留下。';}
  else reply='店员收起笔，转身去看架上的袋子。取餐号还亮在你的手机上。';
 }
 if(n===2){
  const cut=a.quickBlocks?3:2;
  a.cut=cut-(choice==='context'&&a.stamp?1:0);
  const extra=choice==='context'?(a.stamp?'周师傅把签过字的餐签拍进表里，这次试算多留了一分钟。':'周师傅回了句“记下了”。这次表里还没有店家的餐签。'):'站群里，你的“收到”下面跟着七八个相同的回复。';
  a.trial={cut:a.cut,day:s.day,hadQuick:!!a.quickBlocks};
  reply=extra+'从下一份派单起，片区每张单的余量少 '+a.cut+' 分钟。手里的餐仍按原时限。';
 }
 if(n===3){a.peerAt=a.trialOrders;reply=choice==='partner'?'孟姐把几个难找的入口标给了你：“医院走侧门。下次遇到这些门牌，能少绕一分钟。”':'孟姐过了一会儿才回：“知道了。”下一趟，你还得自己找门。';}
 if(n===4){
  if(choice==='review'){a.cut=Math.max(0,a.cut-(a.choices[3]==='partner'?2:1));reply='周师傅把复核结果贴进群里。'+(a.cut?'以后每张新单比最初少 '+a.cut+' 分钟。':'下一张新单恢复原先的余量。')+'旧单上的时间都留了底。';}
  else reply='你签了字。周师傅收起表，片区后来的骑手也会按少 '+a.cut+' 分钟的时限接单。';
 }
 a.choices.push(choice);a.chapter++;a.snoozed=null;return reply;
}
export function buddyMinutes(s,o){
 return s.story?.enabled&&s.story.choices[3]==='partner'&&['gate','change','ward'].includes(o.door)?1:0;
}
export function lateScene(r){
 const remote=['quiet','desk','meeting'].includes(r.door);
 return {speaker:remote?'顾客 · 订单留言':'收餐人 · 门口',title:'迟到的这一单',art:remote?'D09':'D16',
  lines:[remote?'交付后，手机上多了一条留言。':'顾客接过餐，看了一眼墙上的钟。',
   r.late>=6?'“我原来有半小时吃饭，刚才一直在等。能告诉我路上怎么了吗？”':'“刚刚看时间过了，还以为你找错了门。路上还顺利吗？”'],
  options:[option('explain',r.counterMinutes?'说说窗口等餐的 '+r.counterMinutes+' 分钟':'把约定和送到的时间说清楚'),option('listen','听听顾客这边耽误了什么'),option('leave',remote?'只回复「已送到」':'确认交付，先走了')]};
}
export function answerLate(r,choice){
 if(!r?.late||r.customerChoice||!lateScene(r).options.some(v=>v.id===choice))return null;
 r.customerChoice=choice;r.complaint=choice==='leave'&&r.late>=3;
 if(r.complaint)return '顾客把情况留给了站点。这条反馈待回访，处理前只能一次接一单。';
 if(choice==='listen')return '“孩子一会儿要上课，我得先把饭盛出来。谢谢你听我说。”这次回话记在订单里。';
 if(choice==='explain')return r.counterMinutes?'“原来你也在等。下回锅里还没好，先捎个信给我。”晚到记录保留，等餐时间可以复核。':'“我知道了，下次赶不上，先说一声。”两边的时间都留在了这张收据上。';
 return '顾客收了餐。这次晚到记入了服务记录。';
}
