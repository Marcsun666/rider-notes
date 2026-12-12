import {clock} from '../city.js';
export const newWork=()=>({step:0,value:0,selected:[],done:false});
const card=(title,objects,instruction,actions)=>({title,objects,instruction,actions});
const btn=(text,id)=>({text,id});
const inspect=(title,objects,labels,description,finish,w)=>{
 const unseen=labels.map((v,i)=>btn(v,String(i))).filter(v=>!w.selected.includes(v.id));
 const last=w.selected.at(-1);
 return card(title,objects,last===undefined?description:objects[Number(last)][1],unseen.length?unseen:[btn(finish,'finish')]);
};
export function workView(kind,w,s) {
 const note=s.tickets[0],limit=note?.due??s.minute+30;
 switch(kind){
 case 'tickets':return inspect('叫号窗的两联纸',[['压单时刻','打印机吐纸时，锅里还没下面。'],['封袋时刻','封口沾着一点汤。等袋口粘牢才算能提走。']],['揭起机打联','翻看封口背签'],'桌面上有两联，看看哪个时刻能说明餐真的到了手上。','把两联分开收好',w);
 case 'sort':return card('窗口的取餐架',[['A · 已叫号','纸联亮着，封条还在案板上。'],['B · 已封袋','号码和封条都对得上。']],w.step?'空架上那张叫号联该放哪儿？':'先把一份能交给骑手的餐移到取餐格。',w.step?[btn('把空架标成待出餐','finish'),btn('给空架留一张现场便条','annotate')]:[btn('提起 A 袋','not-ready'),btn('移 B 袋到取餐格','ready')]);
 case 'lift':return card('一部货梯',[['当前停靠',w.value+' 楼'],['住户楼层','14 楼']],w.step?'货梯已经有人按过。顾客能走到七楼，或者你自己等到十四楼。':'门厅的货梯还在卸货，先按呼梯键。',w.step?[...(w.value<14?[btn('上行一层','up'),btn('上行到下一处停靠','next-stop')]:[]),...([7,14].includes(w.value)?[btn(w.value===7?'在七楼碰面':'到十四楼敲门','finish')]:[])]:[btn('按呼梯键','call')]);
 case 'badge':{const steps=[['雨披','水珠挡住工号。','靠檐停车，解开雨披'],['工牌','塑料套反光。','擦干工牌套'],['取景框','工号和工服要在同一个框里。','转正卡面，拍照核验']];const [a,b,c]=steps[w.step];return card('工服核验',[[a,b],['余时',(5-w.step)+' 分钟']],b,[btn(c,w.step===2?'finish':'prepare')]);}
 case 'clocks':return inspect('把两部手机放在一起',[['顾客端',clock(limit-10)+' 期望收到'],['骑手端',clock(limit)+' 配送截止']],['翻到顾客端','翻到骑手端'],'同一个餐号。把两边读到的时刻各记一次。','把相差的十分钟圈出来',w);
 case 'pair':return inspect('把餐袋挂上两只挂钩',[['先到期的远单',clock(s.tickets[0]?.due??limit)+' 到期'],['离店更近的单',clock(s.tickets[1]?.due??limit+25)+' 到期']],['核对远单的收餐点','核对近单的收餐点'],'按一下袋口的单号，看清目的地和时效。','合上箱盖，问清谁先收',w);
 case 'timeline':return inspect('两张票，对着灯看',[['周一 · 同一路','32 分钟，顾客有一次下楼接餐。'],['此刻 · 同一路',s.allowance+' 分钟，开门的人今天未必在。']],['铺开周一的回执','叠上新报价'],'让两张票的出发地对齐，再对右边的分钟。','圈出这次少掉的分钟',w);
 case 'fare':return inspect('收班前的两张纸',[['末班船','19:10 开船，叶晓宁得提前进渡口。'],['派单便笺','往白兰新邨还有一袋。交接楼层未确认。']],['展开船班表','翻配送便笺'], '桌边两张纸，各自有一个等不得的人。','把两张纸留在筷子旁边',w);
 case 'pay':return card('周结单的格子',[['假定已跑',String(59+w.value)+' 单'],['够档后的加成',w.value?'60 单 × 0.1 元 = 6 元':'差一单，本档尚未解锁']],w.step?'现在还在算纸上的例子，继续跑就得让出一段晚饭时间。':'把一单挪进周结单，看奖励落在哪些单上。',w.step?[btn('圈出多跑的那一单','finish'),btn('擦去试算，留下晚饭那格','erase')]:[btn('把第六十单移进表格','add')]);
 case 'map':return card('门背面的路图',[['库房小门','近 · 取决于值守'],['访客正门','远 · 有登记簿']],w.step?'用铅笔把你确认的入口留在纸上。':'地图上的线穿过一扇门。先到门上读一遍值班牌。',w.step?[btn('画实线到正门','finish'),btn('用虚线标有条件的小门','annotate')]:[btn('查看小门的时段','small'),btn('翻开正门登记簿','main')]);
 case 'dispatch':return inspect('接班桌的磁贴',[['在线灯','标记正在值班，显示不了饭或汤。'],['餐箱位置','先问人，才能知道箱底还有没有地方。'],['换手联','要有人亲口答应，才能写下收箱人。']],['翻在线灯牌','查空箱记录','摊开换手联'],'把派单所需的三条信息核实一遍。','拿起调度席的电话',w);
 case 'relay':return card('白线边上换手',[['你的保温箱',w.step?'已对单号':'等人来'],['搭档的车','箱盖上有修补过的裂口']],w.step?'对方手已经托住箱底。选择把哪样东西留在换手联上。':'看清来的车和人，再把重的那袋从底下托起来。',w.step?[btn('写下两人的名字','annotate'),btn('记实在的交接时刻','finish')]:[btn('对准箱签，向搭档报号','prepare')]);
 case 'archive':{const old=s.history.find(x=>['slip','witness','shift-copy','badge-time'].includes(x.mark));return inspect('把空白的那一页摊开',[['接单记录','账号只留了一部分跑过的路。'],['手边的旁证',old?'你在'+old.place+'留过一条记录：'+old.label:'找不到这一栏的原件。先留白，见过的人还能开口。']],['查账号的那页','查自己留下的那页'],'把找得到和找不到的分开。','把能核实的内容留在纸上',w);}
 default:throw Error('未知现场操作 '+kind);
 }
}
export function handleWork(kind,w,s,id){
 if(w.done||!workView(kind,w,s).actions.some(a=>a.id===id))return false;
 if(['finish','annotate','erase'].includes(id)){w.done=true;w.result=id==='annotate'?'留下手写附注':id==='erase'?'擦去纸上的加班试算':workView(kind,w,s).actions.find(a=>a.id===id).text;return true;}
 if(id==='not-ready'){w.note='A 的封条还没贴，店员把它留在待出餐格。';return true;}
 if(/^\d$/.test(id))w.selected.push(id);
 else if(id==='up')w.value++;
 else if(id==='next-stop')w.value=w.value<7?7:14;
 else {w.step++;if(id==='add')w.value=1;w.note='';}
 return true;
}
