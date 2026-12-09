const clamp = (n,min,max) => Math.max(min,Math.min(max,Number(n)||0));
function selectable(labels, selected, select, options={}) {
  return {
    type:options.type||'items',columns:options.columns,
    items:labels.map((label,i)=>({label,selected:Array.isArray(selected)?selected.includes(i):selected===i})),
    respond(key,value) {
      if(key==='move' && options.move) return options.move(value);
      if(!key.startsWith('item:'))return;
      const i=Number(key.slice(5));
      if(Number.isInteger(i)&&i>=0&&i<labels.length)select(i);
    }
  };
}
function slider(label,value,min,max,format,update,step=1){
  return {type:'range',label,value,min,max,step,format,respond(key,v){if(key==='range')update(clamp(v,min,max));}};
}
function reordered(items,from,to){
  if(!Number.isInteger(from)||!Number.isInteger(to)||from<0||to<0||from>=items.length||to>=items.length)return items;
  const next=items.slice();next.splice(to,0,next.splice(from,1)[0]);return next;
}
function localCustomerReply(text,turns) {
  if(/漏|洒|破|湿/.test(text))return '谢谢你先告诉我。我想看看袋底，再决定要不要等一份新的。';
  if(/好评|评价|星/.test(text))return turns?'我听明白了，等看过这份餐，我会按这次收餐的感受评价。':'我先看看餐，等手上忙完再评价，好吗？';
  if(/热|凉|汤/.test(text))return '刚接到，盒子还是温的。你先忙下一单吧。';
  if(/等|慢|迟|电梯|抱歉/.test(text))return '知道了，原来你在等电梯。下次提前说一声，我也好安排。';
  return turns?'听到了，谢谢你回来解释。':'收到了，谢谢你告诉我。';
}
function kitchen(api,noodles) {
  const {local:l,scene,action,set,done,update,orange}=api;
  const heat=l.heat||0, filed=l.report||'', waited=l.waited||0;
  const levels=noodles?['店里只有一口空锅','水已经开了','面条正在锅里翻动','面已经出锅']:['刚下锅','锅边起了小泡','汤正在收味','汤已经装盒'];
  if(l.stage===2)return scene(checkedReport(),[
    done('collect','取餐出发',noodles?'和店员商量好了下锅顺序，记下这家面馆的取餐节奏。':'把汤稳稳放进餐箱，出餐花费的时间留在订单上。',waited,{
      flags:{[noodles?'noodleRhythm':'soupReady']:true,...(filed==='通过'?{slowKitchenVerified:true}:{})},
      ...(filed==='通过'?{orderAdjustment:{orderId:api.context.orderId||l.orderId||'near',extraMinutes:3,reason:'慢出餐核实'}}:{})
    }),
    set('look','看这一单的记录',{},'在店等了 '+waited+' 分钟。'+(filed==='通过'?'报备已核实，这一单示例补时 3 分钟。':'没有已核实的补时。'))
  ]);
  function checkedReport(){return (noodles?'餐签夹在装好的面上。':'店员把汤打包递出来。')+(filed==='通过'?'慢出餐报备已核实。':'');}
  function wait(){
    const step=noodles&&l.first==='外卖'?2:1, next=Math.min(3,heat+step), total=waited+3;
    const report=filed==='待核'&&total>=6?'通过':filed;
    update({heat:next,waited:total,report,stage:next===3?2:1},
      '又过了 3 个游戏分钟。'+(report==='通过'&&filed!=='通过'?'核实通过，本单增加 3 分钟（游戏示例）。':levels[next]+'。'));
  }
  const actions=[action('wait',heat?'再等一会儿':'在店里等',wait),
    done('other','先取隔壁那单','先去取隔壁的餐，给这家店留了回来的时间。',waited+3,{flags:{kitchenReturn:true}})];
  if(orange && !filed) actions.push(set('report','报备出餐慢',{report:'待核'},'已提交到店记录，等待核实；时限暂未改变。'));
  const shelf=noodles?selectable(['堂食先下锅','外卖先下锅'],l.first==='外卖'?1:l.first==='堂食'?0:-1,
    i=>update({first:i?'外卖':'堂食'},i?'店员看了两张餐签，答应下一锅做外卖。':'店员先照顾已经坐下的客人。')):null;
  return scene(levels[heat]+'。'+(filed?' 报备：'+filed+'。':''),actions,shelf,noodles?'把下一张餐签放到灶边，再决定留等或去取另一份。':'汤要靠火候。现在去隔壁，回来时还要交接这一份。');
}
function pack(api){
  const {local:l,scene,action,set,done,update}=api;
  const sel=l.parcel||'餐盒', vertical=!!l.rotated, placements=l.placements||{};
  const occupied=Array(8).fill('');
  function footprint(item,index,rotate){
    if(item==='汤杯')return [index];
    if(rotate) return index<4?[index,index+4]:[];
    return index%4<3?[index,index+1]:[];
  }
  Object.entries(placements).forEach(([item,p])=>footprint(item,p.index,p.rotated).forEach(i=>{occupied[i]=item;}));
  const labels=occupied.map((v,i)=>v||('空格 '+(i+1)));
  function place(i){
    const cells=footprint(sel,i,vertical);
    if(!cells.length||cells.some(k=>occupied[k]&&occupied[k]!==sel)){update({},'这个位置放不平，换一格或转一下餐盒。');return;}
    update({placements:{...placements,[sel]:{index:i,rotated:vertical}},choice:sel},sel+'已放进箱格，可重新选择位置。');
  }
  const next=sel==='餐盒'?'汤杯':sel==='汤杯'?'第二盒':'餐盒';
  const valid=placements['汤杯'] && placements['餐盒'] && placements['第二盒'];
  const tools=selectable(labels,placements[sel]?.index??-1,place,{type:'grid',columns:4});
  return scene('装箱 · 当前拿着'+sel+(sel==='汤杯'?'（直立）':vertical?'（纵放）':'（横放）'),[
    set('next','改拿'+next,{parcel:next},'点一个空格放置。'),
    action('rotate',sel==='汤杯'?'检查汤杯':'转动餐盒',()=>update(sel==='汤杯'?{}:{rotated:!vertical},sel==='汤杯'?'汤杯保持直立，占一格。':'餐盒已转向。')),
    valid?done('seal','合箱出发','把两盒饭错开放稳，汤杯也留出了直立的位置。',4,{flags:{boxSteady:true}}):
      done('split','分批送','把挤不下的一份留待交接，先稳稳送走能装下的餐。',5,{flags:{splitLoad:true}})
  ],tools,'餐盒占两格，汤杯占一格；点格子移动，同一格只能装一种餐。');
}

export function playScene(api){
  const {id,context,local:l,live,scene,action,set,done,update,finish,red}=api;
  switch(id){
    case 'D01':{
      const checks=l.checks||[];
      const objects=['刹把','前灯','电量窗'],result=['轮子还会慢慢转，刹车需要修。','白墙上亮起一束光。','电池还能跑这一班。'];
      const inspect=i=>update({checks:[...new Set([...checks,i])],choice:objects[i]},result[i]);
      return scene('修车师傅把车架好，你想先试哪一处？',[
        action('repair','请师傅修刹车',()=>finish('在站边修好刹车才出发，花了 6 元。',8,{income:-6,flags:{brakeRepaired:true}}),!checks.includes(0)),
        done('leavebike','先把车留在棚里','留下车步行去办事，师傅记住了待修的刹车。',2,{flags:{bikeInShop:true}})
      ],selectable(objects.map((s,i)=>s+(checks.includes(i)?' ✓':'')),checks,inspect),'按部件做一次检查。钱和等候时间在提交修单后结算。');
    }
    case 'D02':{
      if(!l.stage)return scene('前面是红灯。车头离停止线还有一小段。',[
        set('brake','松开驱动，停稳',{stage:1,choice:'停车'},'车停在白线内，电话还在口袋里。'),
        done('side','靠边联络','在路边安全停靠后告诉顾客还要等一个灯。',3,{relationship:1})]);
      if(l.stage===1)return scene('灯已经转绿，斑马线上还有推车的人。',[
        set('yield','等行人通过',{stage:2,choice:'让行'},'行人走到对面，路口空出来了。'),
        done('turn','推车走另一条路','选择推行绕路，这段耗时被记在这份餐上。',4)]);
      return scene('现在可以通行。', [done('go','平稳通过','等红灯、让行，一共用了两个游戏分钟。',2,{flags:{safeCrossing:true}})]);
    }
    case 'D03':{
      const order=l.order||['近单','远单'],farFirst=order[0]==='远单';
      const swap=(from,to)=>update({order:reordered(order,from,to),choice:'顺序已改'},'路线已重新排列。');
      if(l.stage===1){
        const note=farFirst?(l.contacted?'先解释为何会路过，近单顾客愿意等；两份餐都交接了。':'先送急的远单，近单顾客看见定位路过，取消了订单。'):'先送近单，近单准时交接；远单顾客在迟到后仍接了餐。';
        const cancelled=farFirst&&!l.contacted;
        return scene(note,[
          done('deliver','按这个顺序送',note,farFirst?23:25,{income:cancelled?6:12,relationship:l.contacted?1:0,orders:[{id:'near',status:cancelled?'cancelled':'delivered'},{id:'far',status:'delivered',late:!farFirst}],flags:{priority:order[0]}}),
          set('back','重新排一下',{stage:0},'你把餐签翻回骑手一面。')
        ],null,'2020 报道中的骑手先送了远单，近单被取消并遭投诉。上方是这次选择的游戏分支。');
      }
      const shelf=selectable(order.map((v,i)=>(i+1)+' · '+v+(v==='近单'?'　1.5 公里 / 45 分':'　3 公里 / 20 分')),l.pick??0,
        i=>update({pick:i},'已选'+order[i]+'。'),{type:'order',move:([f,t])=>swap(f,t)});
      return scene('两张餐签压在箱盖上。先送哪份？',[
        action('swap','交换顺序',()=>swap(0,1)),
        set('call',l.contacted?'已提前解释':'先给近单顾客解释',{contacted:true},'顾客知道你手里还有另一份餐，也知道你会经过门口。'),
        set('flip','看顾客那面',{stage:1},farFirst?'近单顾客看见定位正经过自己家。':'远单顾客看见你的定位先停在近处。')
      ],shelf,'拖动餐签或点“交换顺序”。每位顾客只能看到自己的订单。');
    }
    case 'D04':return kitchen(api,false);
    case 'D05':{
      const trips=[{inside:5,out:2},{inside:4,out:2},{inside:2,out:1}], round=Math.min(l.round||0,2),trip=trips[round],ahead=l.ahead??3,free=6-trip.inside+trip.out;
      if(l.stage===2)return scene('顾客说：“病床旁走不开，麻烦你到楼层口。”',[
        set('rejoin','重新到队尾',{stage:0,ahead:3},'从现在的队尾开始等，先前等的时间仍留下。'),
        done('arrange','约楼层口交接','和顾客约好在病区楼层口交接，手上其他单也等了这段时间。',(l.wait||0)+6,{relationship:1,flags:{hospitalHandoff:true}})]);
      return scene('第 '+(round+1)+' 趟 · 限 6 人，车厢原有 '+trip.inside+' 人，先下 '+trip.out+' 人。',[
        action('board','尝试上这一趟',()=>{
          if(ahead>=free){update({choice:'等候'},'只余 '+free+' 位，前面 '+ahead+' 位乘客先上。这一趟轮不到你。');return;}
          finish('排在前面的人先上，轮到自己后在病区交餐。等梯时间也算在其余订单上。',(l.wait||0)+2,{flags:{hospitalHandoff:true}});
        }),
        action('wait','让队首先上',()=>update({round:round+1,ahead:Math.max(0,ahead-free),wait:(l.wait||0)+3,choice:'队首先上'},'这趟让出 '+Math.min(ahead,free)+' 个队首位置。三分钟过去，下一趟快到了。')),
        set('negotiate','离队联系顾客',{stage:2,wait:(l.wait||0)+1},'离开队列，拨通顾客电话。')
      ],null,'你前面有 '+ahead+' 人。已等 '+(l.wait||0)+' 分钟；阅读时不走钟。');
    }
    case 'D06':{
      const mark=l.mark||'';
      return scene('地图画了一条穿墙的直线。你在货运入口外。',[
        action('save','记下能走的路',()=>mark==='货运入口'?finish('在自己的地图上标出货运入口，绕开封闭路段。',4,{flags:{freightGate:true}}):update({},'需要先在图上标出能通行的入口。')),
        done('walk','先走到路口看看','多走一段到路口实地看过，导航上的直线在这里走不通。',5,{flags:{sawFence:true}})
      ],selectable(['原导航直线','封闭小门','货运入口'],['原导航直线','封闭小门','货运入口'].indexOf(mark),
        i=>update({mark:['原导航直线','封闭小门','货运入口'][i]},['墙挡住了去路。','门口锁着，需重新选路。','货运入口开放，绕行约多 300 米（场景示例）。'][i])));
    }
    case 'D07':return pack(api);
    case 'D08':{
      if(!l.collar)return scene('雨棚下，虚拟工牌被雨衣领口盖住了。',[
        set('collar','掀开虚拟衣领',{collar:true,stage:1},'工牌露出来了，字还是侧着。'),
        done('report','回站说明','没有在雨中继续摆弄工牌，回到站点说明情况。',5)]);
      return scene('调整画面里这张虚拟工牌的方向。',[
        action('turn','转动工牌',()=>update({angle:((l.angle??270)+90)%360},'转过四分之一圈。')),
        action('check','确认核验',()=>l.angle===0?finish('在雨棚里整理虚拟工牌，通过了这次历史场景的核验。',3):update({},'工牌字还侧着，调正后再确认。'))
      ],null,'方向：'+(l.angle??270)+'°。2020 报道回看，全部操作只发生在虚拟人物上。');
    }
    case 'D09':{
      async function send(){
        const text=live.draft.trim();
        if(live.busy)return;
        if(!text){context.notify?.('先写一句想说的话，或选一条短句。');return;}
        live.draft='';live.busy=true;live.controller=new AbortController();api.redraw();
        let response, timeout;
        const fallback=localCustomerReply(text,l.turns||0);
        try{
          response=await Promise.race([
            context.askCustomer?.(text,live.controller.signal),
            new Promise(resolve=>{timeout=setTimeout(()=>{live.controller.abort();resolve(fallback);},14000);})
          ]);
        } catch{response=fallback;}
        finally{clearTimeout(timeout);}
        if(api.isClosed())return;
        if(typeof response!=='string')response=response?.reply;
        live.conversation=[typeof response==='string'&&response.trim()?response.slice(0,180):fallback];
        live.busy=false;update({turns:(l.turns||0)+1,stage:1,choice:'交谈'},'');
      }
      return scene(live.busy?'顾客正在看消息。你仍可结束对话。':'门口的顾客接过了外卖。',[
        action('preset','选一句短句',()=>{live.draft='汤还热吗？如果方便，能给个评价吗？';api.redraw();},live.busy),
        action('send','发送',send,live.busy),
        done('end','结束对话',(l.turns||0)?'交餐后和顾客说了几句话，把决定是否评价留给对方。':'交餐后收起手机，留给顾客自己的时间。',1,{relationship:l.turns?1:0,flags:{spokeToCustomer:!!l.turns}})
      ],{type:'input',label:'想对虚构顾客说的话',placeholder:'只写角色的话，不填真实姓名、地址或电话。',message:live.conversation.at(-1)});
    }
    case 'D10':{
      const side=l.side||'骑手';
      return scene(side+'手机显示 '+(side==='骑手'?'12:30 要求送达':'12:20 期望送达')+'。',[
        action('flip','翻到另一面',()=>update({side:side==='骑手'?'顾客':'骑手',seen:true},'同一个现在，两部手机给出的时刻不同。')),
        action('explain','解释两个时刻',()=>finish('跟顾客对过两只钟，解释了十分钟差别。对方听懂了，时限仍按单显示。',2,{relationship:1}),!l.seen),
        done('meeting','改约交接位置','和顾客约在一楼交接，先前的等待仍在订单上。',3,{flags:{metDownstairs:true}})
      ],null,'小林在采访中遇过相差十分钟的这一次。');
    }
    case 'D11':{
      const n=l.stop??19,fmt=n=>String(Math.floor(n)).padStart(2,'0')+':'+(n%1?'30':'00');
      const clue=n>19.5?'再跑一会儿，原先的饭约可能赶不上。':n>=19?'赶得及赴约，但那一单奖励还悬着。':'现在离开，修车铺还开着。';
      return scene('把收工时刻放到今晚这条线上。',[
        done('stop','按这个时间收工','选在 '+fmt(n)+' 收工。'+clue,2,{flags:{plannedStop:fmt(n)}})
      ],slider('预计收工时间',n,17,21,fmt,v=>update({stop:v},''),0.5),clue+'　饭约 19:30 · 修车铺 20:00 关门。');
    }
    case 'D13':{
      const docs=l.docs||['站点回执','账号记录','工资条'],sel=l.pick??0,dates={'工资条':'5月','站点回执':'6月','账号记录':'7月'};
      const ordered=docs.join('')==='工资条站点回执账号记录';
      const move=([from,to])=>update({docs:reordered(docs,from,to),pick:to},'单据位置已调换。');
      return scene('把三张单据按月份摆好，再看哪一段没了。',[
        action('left','往前移一格',()=>move([sel,sel-1]),sel===0),
        action('right','往后移一格',()=>move([sel,sel+1]),sel===2),
        action('ask','带资料去问',()=>finish(ordered?'把缴费、停班回执和账号缺口按月排好。站点受理了询问，理赔仍未定。':'带着现有材料去问，缺少的缴费记录仍需查找。',6,{flags:{insurancePending:true}}))
      ],selectable(docs.map(s=>dates[s]+' '+s),sel,i=>update({pick:i},''),{type:'order',move}),
      (red?'红站可查看与当前岗位对应的保障资料。':'2020 报道回看。')+' 受理询问不会直接产生赔付。');
    }
    case 'D14':{
      const index=l.minute??0;
      return scene('相同两公里，旧单限 32 分钟，新单限 30 分钟。',[
        action('mark','记下少掉的时间',()=>index>=30?finish('两张餐签对到同一起点，新时限比旧时限少了 2 分钟。',1,{flags:{comparedLimits:true}}):update({},'把指针移到新餐签的终点（30 分）再对一下。')),
        done('rest','下班再看','收好两张时间不同的餐签，打算下班再好好看看。',0)
      ],slider('对照时限',index,0,32,v=>v+' 分',v=>update({minute:v},v===30?'新餐签到终点了，旧单还剩两分钟。':'')));
    }
    case 'D15':{
      const places=['南门','北门','西门两棵树'],selected=l.gate??-1;
      return scene('楼号可能写反。你在图上标了哪一个入口？',[
        set('clue','问窗外地标',{clue:true},'住户说：“看得到两棵树，旁边是西门传达室。”'),
        action('pin','在图上落点',()=>selected===2?finish('核对住户窗外的两棵树，在自己的图上标好西门。',4,{flags:{westGate:true}}):update({},'这儿的景物对不上，可以改标，也可以先问。')),
      ],selectable(places,selected,i=>update({gate:i},'选中'+places[i]+'。')));
    }
    case 'D17':{
      const floor=l.floor??7,fmt=v=>v+' 层';
      return scene('十四楼住户等着交餐。先提议一个楼层。',[
        action('offer','提出这一层',()=>{
          if(floor<5){update({stage:1},'住户说这会儿下不了那么多层，想换个近一点的位置。');return;}
          finish('和十四楼住户约在 '+floor+' 层，双方都同意后才开始走。',Math.max(2,Math.ceil(Math.max(floor-1,14-floor)/2)),{relationship:1,flags:{sharedLanding:true,landingFloor:floor}});
        }),
        done('regular','继续原先的交接','住户暂时走不开，保留原先的楼上交接。',8)
      ],slider('交接楼层',floor,1,14,fmt,v=>update({floor:v},'')),'你从一层往上 '+(floor-1)+' 层，对方从十四层往下 '+(14-floor)+' 层。');
    }
    case 'D18':return kitchen(api,true);
    case 'D19':{
      const canned=[[[49,53],[82,62],[143,59],[164,43]],[[82,55],[105,27],[105,53]],[[112,29],[138,50],[113,50]]];
      function extraStroke(){const n=l.strokes||0;if(n>=24)return;live.lines.push(canned[n%canned.length]);update({strokes:n+1,drawing:live.lines.slice()},'在纸上留下一笔。');}
      return scene('餐箱边摊着一张纸。随手画几笔，也可以直接交餐。',[
        action('draw','用键盘补一笔',extraStroke,(l.strokes||0)>=24),
        action('give','把纸递给顾客',()=>finish('在餐签上画了一个自己的小图案，交餐时一起递了过去。',2,{flags:{drewOnPaper:true}}),!l.strokes),
        done('skip','婉拒并交餐','这单没时间画，向顾客说明后把餐交到手上。',1)
      ],{type:'ink',respond(key){if(key==='ink')update({strokes:(l.strokes||0)+1,drawing:live.lines.slice()},'这一笔留在纸上。');}});
    }
    case 'D21':{
      const rows=['送达单数','雨夜准时记录','全月单价变动'],marked=l.marked||[];
      return scene('旧班次本和工资条摊在桌上，圈出相互对应的两行。',[
        action('audit','对照两本账',()=>marked.includes(1)&&marked.includes(2)?finish('圈出雨夜记录和旧工资条的单价变动；问题带回站点，能否补发仍未定。',4,{flags:{payQuestion:true}}):update({},'先把雨夜的履约情况和后来变动的单价一起圈出来。')),
        done('later','带着疑问先走','折好旧账，准备有空时再向站点问清。',1)
      ],selectable(rows,marked,i=>update({marked:marked.includes(i)?marked.filter(j=>j!==i):[...marked,i]},'')),'历史账页 · 2020 年报道。它不替代眼前主题的当代结算规则。');
    }
    default:return null;
  }
}
