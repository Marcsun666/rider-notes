import {themes} from './city.js';
export const MAX_ORDERS=2;
export const policy={
 yellow:{buffer:4,prepCredit:0,bonus:0,unit:'服务记录',reward:'准时记一次。配送费全额入账。',late:'晚到记一次；当单配送费照付。',appeal:'到店产生的额外等待可以复核，只改责任记录。'},
 orange:{buffer:3,prepCredit:3,bonus:1,unit:'服务分',reward:'初始 70 分，准时交付加 1 分，最高 100。',late:'逾时扣 1 服务分，最低 0；配送费照付。',appeal:'慢出餐现场报备并核实后，本单补 3 分钟一次。'},
 red:{buffer:5,prepCredit:0,bonus:0,unit:'班次记录',reward:'准时记入所选岗位的班次账。',late:'晚到记入本班履约记录，配送费照付。',appeal:'有到店等待记录，可以申请复核本班的晚到原因。'}
};
export const sourceLinks={
 article:['《人物》· 赖祐萱，2020-09-08','https://www.peopleapp.com/rmharticle/30019329152'],
 common:['中国网信网 · 平台算法调整，2026-05','https://www.cac.gov.cn/2026-05/08/c_1779979790806325.htm'],
 yellow:['美团 · 超时免罚与积分','https://www.meituan.com/news/NN260616186003415'],
 orange:['上海普陀 · 慢出餐报备与服务分，2026-11','https://www.shpt.gov.cn/yaowen/20261130/974793.html'],
 red:['中国社会工作报 · 岗位与保障，2025-03','https://www.zyshgzb.gov.cn/n1/2025/0331/c460339-40450400.html'],
 course:['上海普陀 · 配送员技能赛','https://www.shpt.gov.cn/yaowen/20240729/951407.html'],
 promotion:['美团研究院 · 外卖骑手的职业技能形成与发展','https://s3plus.meituan.net/v1/mss_531b5a3906864f438395a28a5baec011/official-website/dc38829c-5068-43bc-bafd-ff9275fcb21d#page=15'],
 protection:['上海市人社局 · 职业伤害保障试点实施办法','https://rsj.sh.gov.cn/tjypx_17728/20250819/t0035_1434960.html']
};
export function ruleRows(theme){
 const r=policy[theme];
 return [
 ['接单','同一时间最多 2 单。可以略过派单，也可以先送手里的一单。'],
 ['出车','每天 07:00 开始接单，22:00 收工。还有餐在路上时交回站点接力。'],
 ['时效','按取餐、送餐两段路程和沿途信号灯估时。雨天车速降两成。商家提前 3–6 分钟备餐，到店还差的时间才计入。交接留 2–5 分钟，本站再留 '+r.buffer+' 分钟。'],
 ['配送费','每单 3.8 元起，加取餐店至收餐点每公里 2.5 元，四舍五入到角。确认交接后入账一次。'],
 ...(theme==='yellow'?[['微笑行动','取材于 2020 年采访。本局每游戏日最多一次，30 秒内停车、整理工牌并提交虚拟照片。超时扣 3 游戏元，暂停时停表。']]:[]),
 ['准时奖励',r.reward],['逾时处理',r.late],['报备与申诉',r.appeal+' 有记录的超额等餐分钟可供收工前复核；足以解释超时才撤销责任。'],
 ['评分','模拟评分从 5.00 起。准时 +0.02，责任晚到 −0.08，范围 1.00–5.00。核实免责时重算；顾客聊天不会买到好评。'],
 ['交接失败','已接未送的单可交回站点，无配送费，也不记一次送达。'],
 ['岗位',theme==='red'?'全职和兼职分册记班。资料页有合同和保障报道，账本只算这班的配送费。':themes[theme].station+'按单记这班的收入和服务记录。']
 ];
}
export function terms(order,theme,minute){
 const r=policy[theme],budget=order.travel+(order.prepWait??order.prep)+order.handoff+r.buffer;
 return {...order,theme,buffer:r.buffer,budget,due:Math.ceil(minute)+budget};
}
export function verifyDelay(order){
 if(order.adjusted||!order.reported||!order.overwait||!policy[order.theme].prepCredit)return 0;
 order.adjusted=true;const amount=policy[order.theme].prepCredit;order.due+=amount;return amount;
}
export function accounting(order,finish){
 const late=Math.max(0,Math.ceil(finish)-order.due);
 return {id:order.id,theme:order.theme,fee:order.fee,at:Math.ceil(finish),due:order.due,late,excused:false,reviewed:false,wait:Math.max(0,(order.overwait||0)-(order.adjusted?policy[order.theme].prepCredit:0)),job:order.job,from:order.from,to:order.to};
}
export function appeal(entry){
 if(!entry||entry.reviewed||!entry.late)return false;
 entry.reviewed=true;entry.excused=entry.wait>=entry.late;return entry.excused;
}
export function tally(records,initial=5){
 let score=initial,points=70;
 for(const v of records){if(!v.id||v.late==null)continue;
  const delta=v.late?(v.excused?0:-.08):.02;score=Math.round(Math.min(5,Math.max(1,score+delta))*100)/100;
  if(v.theme==='orange')points=Math.max(0,Math.min(100,points+(v.late?(v.excused?0:-1):1)));
 }
 return {score,points};
}
