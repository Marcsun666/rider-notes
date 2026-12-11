// The road graph is shared by dispatch, the map, movement and the street painter.
import {MINUTES_PER_SECOND} from './calendar.js';
import {rideMetresPerSecond,expectedLightWaitSeconds} from './conditions.js';
import {pickups,counterWait,handoffMinutes,selectDoor} from './handoffs.js';
export const COLS = 28, ROWS = 18, RIVER = 8;
export const BRIDGES = new Map([[4, '梧桐桥'], [10, '澄江大桥'], [24, '东闸桥']]);
export const TUNNEL=17;
export const isTunnel=(a,b)=>a!=null&&b!=null&&a%COLS===TUNNEL&&b%COLS===TUNNEL&&Math.min(Math.floor(a/COLS),Math.floor(b/COLS))===RIVER&&Math.abs(a-b)===COLS;
export const horizontal = ['茶栈路','毓秀街','堤北路','江湾路','棉市街','老仓街','杏花路','青砖路','北苏河路','南苏河路','同安路','梧桐路','织布局路','榆林路','向阳浜路','栖凤路','绣水路','南郊路'];
export const vertical = ['西圩路','米行街','杨柳巷','新闸街','渡口街','长宁巷','棉纺路','三泉街','柳桥路','宝丰路','澄江路','光复街','兴业路','海棠路','东闸路','杨树浦路','怀德路','桂渡路','五坊路','华灯街','云岭路','三角地街','浦东仓街','金汇路','东船厂路','银杏街','海关路','望潮路'];
export const DIR = {w:[0,-1], d:[1,0], s:[0,1], a:[-1,0]};
export const ARROW = {w:'↗',d:'↘',s:'↙',a:'↖'};
export const idAt = (x,y) => y*COLS+x;
export const node = id => ({x:id%COLS,y:Math.floor(id/COLS)});
export const landY = y => y + Math.min(1,Math.max(0,y-RIVER))*1.05;
// Survey coordinates bend the quay and stagger the lanes while preserving junction IDs.
export function vertex(x,y){
 const rowOffset=.28*Math.sin(y*.84)+.17*Math.sin(y*1.36);
 const bend=.43*Math.sin(x*.47-.8)+.16*Math.cos(x*.86);
 return {x:x+rowOffset+.13*Math.sin(x*.68+y*.43),y:landY(y)+bend+.17*Math.sin(y*.65+x*.35)};
}
export function bank(x,south){
 const j=Math.floor(x),f=x-j;
 const row=RIVER+(south?1:0),a=vertex(j,row),b=vertex(j+1,row);
 return {x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f+(south?-.17:.17)};
}
export const nodes = Array.from({length:COLS*ROWS},(_,i)=>i);
export const themes = {
 yellow:{name:'美困', station:'沿河站',color:'#f6c448',area:'沿河',rule:'这班按单结算。晚到的单子会留在服务记录里，配送费仍可在账本核对。',source:'参考美团公开的超时考核调整。'},
 orange:{name:'逃宝闪购',station:'棉纺站',color:'#f39b68',area:'棉纺',rule:'到店后可以报备慢出餐。核实的那几分钟会加回这单的送达时间。',source:'参考上海普陀部分商圈的慢出餐报备。'},
 red:{name:'东京外卖',station:'东闸站',color:'#e87c78',area:'东闸',rule:'出车前选全职或兼职。两种岗位分开记班，站里能查到各自的保障说明。',source:'参考京东外卖公开的岗位保障安排。'}
};
const entries = [
 [5,3,'沿河站','station'],[2,2,'棉纺站','station'],[9,5,'东闸站','station'],
 [6,3,'桥头面馆','shop'],[3,2,'阿芳生煎','shop'],[4,2,'老吴馄饨','shop'],[8,2,'四季粥铺','shop'],[10,3,'白玉豆坊','shop'],[1,3,'同兴饼家','shop'],
 [8,5,'南岸砂锅','shop'],[10,6,'海棠便当','shop'],[5,6,'小满食堂','shop'],[3,5,'梧桐茶室','shop'],[7,7,'丰年小炒','shop'],[2,7,'榆林糕团','shop'],
 [6,5,'春和里','estate'],[4,3,'杏花公寓','estate'],[4,6,'锦棉新村','estate'],[8,3,'望江楼','estate'],[7,2,'瑞安里','estate'],[2,6,'惠民坊','estate'],[9,7,'东浦公馆','estate'],[5,8,'白兰新邨','estate'],[10,2,'杨树里','estate'],[1,1,'平乐坊','estate'],
 [7,5,'仁济门诊楼','hospital'],[3,1,'北岸康复楼','hospital'],[10,7,'海棠护理院','hospital'],
 [5,2,'老周修车铺','garage'],[3,7,'江畔车行','garage'],[6,6,'安全练车场','course'],
 [5,5,'梧桐邮局','office'],[8,6,'棉纺设计院','office'],[4,1,'申江书社','office'],[9,2,'东闸影剧院','office'],[2,5,'渡口图书馆','office'],[7,8,'工人文化宫','office'],
 [6,2,'柳桥小游园','street'],[2,3,'北岸轮渡','street'],[9,6,'江南菜场','street'],[4,7,'石库门弄堂','home'],[6,1,'澄江路口','crossing']
];
const oldTown=entries.map(([x,y,name,kind])=>[x+4,y+5,name,kind]);
const outlying=[
 [11,8,'东方明珠','pearl'],[11,9,'世贸双塔','twins'],[17,8,'桂渡北口','street'],[17,9,'桂渡南口','street'],
 [2,4,'西圩米铺','shop'],[4,5,'莲蓉酥坊','shop'],[1,8,'堤边食堂','shop'],[3,10,'三鲜小馆','shop'],[1,12,'樟树茶摊','shop'],
 [7,2,'油墩子铺','shop'],[10,4,'莲子糖水','shop'],[12,2,'新桥馄饨','shop'],[13,4,'竹笋面庄','shop'],[16,5,'豆花厨房','shop'],
 [16,7,'阿桂烧麦','shop'],[18,8,'码头鱼丸','shop'],[20,6,'锦江熟食','shop'],[21,3,'茉莉茶社','shop'],[24,5,'航运食堂','shop'],
 [26,8,'潮汐饭馆','shop'],[25,10,'石桥锅贴','shop'],[22,12,'金桂鸡饭','shop'],[19,11,'六里糕坊','shop'],[17,14,'宜家馄饨铺','shop'],
 [13,15,'桂花赤豆汤','shop'],[11,16,'南塘饭铺','shop'],[6,16,'织机烧饼','shop'],[3,14,'杨柳小笼','shop'],[23,16,'白帆点心','shop'],
 [2,2,'西圩小学','office'],[4,3,'堤北书房','office'],[1,6,'芦苇新村','estate'],[3,8,'梧桥公寓','estate'],[2,11,'渔具合作社','office'],
 [1,14,'树影家园','estate'],[4,16,'南绣里','estate'],[7,15,'织工夜校','office'],[8,4,'江湾剧场','office'],[10,2,'兰生里','estate'],
 [14,3,'江湾疗养院','hospital'],[15,1,'长风公寓','estate'],[17,4,'造船档案馆','office'],[18,6,'桂渡里','estate'],[20,3,'香樟别院','estate'],
 [23,2,'东浦中学','office'],[25,4,'银杏诊疗楼','hospital'],[26,6,'海关系船处','office'],[26,9,'潮生里','estate'],[24,11,'造船工会楼','office'],
 [21,10,'钟楼大厦','office'],[19,13,'合欢苑','estate'],[17,12,'金桂护理楼','hospital'],[14,14,'枫杨里','estate'],[12,16,'春申公寓','estate'],
 [8,17,'南郊影棚','office'],[20,16,'云杉公寓','estate'],[24,15,'浦江音乐厅','office'],[26,16,'观潮台','street'],[22,8,'轮船修理所','garage'],
 [6,3,'学徒修车行','garage'],[3,12,'柳岸公园','street'],[20,5,'顾家菜场','street'],[15,16,'新南巷','home'],[23,13,'银杏球场','street'],
 [10,5,'世外中学','school']
];
export const sites = [...oldTown,...outlying].map(([x,y,name,kind])=>({id:idAt(x,y),x,y,name,kind}));
export const byNode = new Map(sites.map(p=>[p.id,p]));
export const stationId = key => sites.find(p=>p.name===themes[key].station).id;
export function neighbor(id,key){
 const v=DIR[key]; if(!v || !Number.isInteger(id) || id<0 || id>=nodes.length)return null;
 const {x,y}=node(id), nx=x+v[0], ny=y+v[1];
 if(nx<0||ny<0||nx>=COLS||ny>=ROWS)return null;
 if(ny!==y&&Math.min(y,ny)===RIVER&&!BRIDGES.has(x)&&x!==TUNNEL)return null;
 // Short alley blocks end at courtyards. The main avenues and waterfront stay connected.
 if(ny!==y&&y!==RIVER&&ny!==RIVER&&Math.min(y,ny)!==RIVER&&x%4===1&&(Math.min(y,ny)*3+x)%7===0)return null;
 return idAt(nx,ny);
}
export function direction(a,b){const A=node(a),B=node(b);return B.x>A.x?'d':B.x<A.x?'a':B.y>A.y?'s':'w';}
export function intersection(id){return Object.keys(DIR).filter(k=>neighbor(id,k)!==null).length>=3;}
export function roadName(a,b){
 const A=node(a), B=node(b);
 if(isTunnel(a,b))return '桂渡慢行隧道';
 if(A.y===B.y)return horizontal[A.y];
 return Math.min(A.y,B.y)===RIVER&&BRIDGES.has(A.x)?BRIDGES.get(A.x):vertical[A.x];
}
export function meters(a,b){
 const A=node(a),B=node(b);
 if(isTunnel(a,b))return 510;
 if(A.y!==B.y&&Math.min(A.y,B.y)===RIVER)return 428;
 const p=vertex(A.x,A.y),q=vertex(B.x,B.y);return Math.round(190*Math.hypot(q.x-p.x,q.y-p.y));
}
const routes=new Map();
export function route(start,end){
 if(!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<0||start>=nodes.length||end>=nodes.length)throw new RangeError('地点不存在');
 const key=start*nodes.length+end;
 if(routes.has(key))return routes.get(key);
 const cost=new Map([[start,0]]), prev=new Map(), open=new Set([start]);
 while(open.size){
  let next;for(const i of open)if(next===undefined||cost.get(i)<cost.get(next))next=i;
  open.delete(next);if(next===end)break;
  for(const k of Object.keys(DIR)){const to=neighbor(next,k);if(to===null)continue;
   const m=cost.get(next)+meters(next,to);
   if(m<(cost.get(to)??Infinity)){cost.set(to,m);prev.set(to,next);open.add(to);}
  }
 }
 const path=[end];while(path[0]!==start)path.unshift(prev.get(path[0]));
 const answer={path,meters:cost.get(end)};routes.set(key,answer);return answer;
}
export const parked = at => ({at,to:null,t:0,face:'d'});
export function position(p){
 const A=node(p.at),B=node(p.to??p.at),a=vertex(A.x,A.y),b=vertex(B.x,B.y);
 return {x:a.x+(b.x-a.x)*p.t,y:a.y+(b.y-a.y)*p.t};
}
export function navigation(p,end){
 if(p.to===null)return route(p.at,end);
 const f=route(p.to,end), back=route(p.at,end), len=meters(p.at,p.to);
 const forward=(1-p.t)*len+f.meters, reverse=p.t*len+back.meters;
 return forward<=reverse?{path:[p.at,...f.path],meters:forward}:{path:[p.to,...back.path],meters:reverse};
}
// A direction change at mid-block can reverse the vehicle. Turns take place at intersections.
export function move(p,k,distance){
 if(!DIR[k]||distance<=0)return {distance:0,arrived:false};
 if(p.to!==null){
  const reverse=direction(p.to,p.at);
  if(k===reverse){[p.at,p.to]=[p.to,p.at];p.t=1-p.t;}
  else if(k!==direction(p.at,p.to))return {distance:0,arrived:false};
 }else{const next=neighbor(p.at,k);if(next===null)return {distance:0,arrived:false};p.to=next;}
 p.face=k;const len=meters(p.at,p.to),step=Math.min(distance,len*(1-p.t));
 p.t+=step/len;
 if(p.t>=1-1e-8){p.at=p.to;p.to=null;p.t=0;return {distance:step,arrived:true};}
 return {distance:step,arrived:false};
}
const pick=(items,rng)=>items[Math.min(items.length-1,Math.floor(rng()*items.length))];
function legEstimate(position,end,weather){
 const path=navigation(position,end),lights=path.path.slice(position.to===null?0:1,-1).filter(intersection).length;
 const starts=Math.max(0,path.path.length-1);
 const seconds=path.meters/rideMetresPerSecond(weather)+lights*expectedLightWaitSeconds+starts*.78;
 return {metres:Math.ceil(path.meters),lights,starts,seconds};
}
export function remainingOrderMinutes(position,o,minute,weather){
 let seconds=0;
 if(!o.picked){
  seconds=legEstimate(position,o.from,weather).seconds;
  seconds+=counterWait(o,minute+seconds*MINUTES_PER_SECOND).minutes/MINUTES_PER_SECOND;
  position=parked(o.from);
 }
 seconds+=legEstimate(position,o.to,weather).seconds;
 return Math.ceil(seconds*MINUTES_PER_SECOND)+handoffMinutes(o)+(o.door==='change'?2:0);
}
export function dispatch(position,minute,serial,rng=Math.random,other=[],weather='clear'){
 const excluded=new Set(other.map(o=>o.from));
 const shops=sites.filter(p=>p.kind==='shop'&&!excluded.has(p.id)).map(p=>({p,m:navigation(position,p.id).meters})).sort((a,b)=>a.m-b.m);
 const close=shops.filter(x=>x.m>0&&x.m<=660), from=pick((close.length?close:shops).slice(0,serial===1?2:5),rng).p;
 const possible=sites.filter(p=>['estate','hospital','office'].includes(p.kind)&&!other.some(o=>o.to===p.id));
 const prep=3+Math.floor(rng()*4);
 const pickup=pick(pickups,rng).key,doors={};
 for(const kind of ['estate','hospital','office'])doors[kind]=selectDoor(kind,rng);
 const approach=legEstimate(position,from.id,weather),leg1=approach.metres;
 const prepWait=counterWait({pickup,prep,readyAt:minute+prep},minute+approach.seconds*MINUTES_PER_SECOND).minutes;
 const destinations=possible.map(to=>{
  const delivery=legEstimate(parked(from.id),to.id,weather),leg2=delivery.metres;
  const handoff=to.kind==='hospital'?5:to.kind==='estate'?3:2;
  const door=doors[to.kind];
  const handoffEstimate=handoffMinutes({handoff,door})+(door==='change'?2:0);
  const seconds=approach.seconds+delivery.seconds+(prepWait+handoffEstimate)/MINUTES_PER_SECOND;
  return {to,leg2,handoff,door,delivery,handoffEstimate,seconds};
 });
 const nearby=destinations.filter(d=>d.leg2>=350&&d.leg2<=3200);
 const pool=nearby.length?nearby:destinations;
 // Aim for 45 seconds of riding and service, plus the player's time reading the bag and door notes.
 const deviation=d=>Math.abs(d.seconds-45);
 const tolerance=Math.max(4,Math.min(...pool.map(deviation))+1);
 const {to,leg2,handoff,door,delivery,handoffEstimate}=pick(pool.filter(d=>deviation(d)<=tolerance),rng);
 const signalMinutes=Math.round((approach.lights+delivery.lights)*expectedLightWaitSeconds*MINUTES_PER_SECOND);
 const travel=Math.ceil((approach.seconds+delivery.seconds)*MINUTES_PER_SECOND);
 return {id:serial,from:from.id,to:to.id,picked:false,pickup,door,fee:Math.round(38+leg2*.0025*10)/10,prep,prepWait,handoff,handoffEstimate,weather,travel,signalMinutes,leg1,leg2,offeredAt:minute,waited:0};
}
export const targetOf = o => o.picked?o.to:o.from;
export const clock = n => {const m=Math.floor(n);return String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(m%60).padStart(2,'0');};
export const distanceLabel = m=>m<1000?Math.round(m)+' 米':(m/1000).toFixed(1)+' 公里';
