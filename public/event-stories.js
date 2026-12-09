export function storyScene(api){
  const {id,context,local:l,live,scene,action,set,done,update,finish,red}=api;
  switch(id){
    case 'D12':
      if(!l.stage)return scene('路边的同行扶住了餐箱，正朝站点的方向张望。',[
        set('check','靠边问一句',{stage:1},'“我的车走不了，能帮我跟站点说一声吗？”'),
        done('own','先交自己的单','自己的顾客也在等，这次先交餐，离开前提醒同行到路边等。',2)]);
      return scene('你已经在安全处停稳。',[
        done('contact','替他联络站点','帮同行联络到站点；这几分钟里，自己的单也还在计时。',4,{relationship:1,flags:{helpedPeer:true}}),
        done('notice','把接应位置记给他','给同行指出站点接应位置，再去处理自己的餐。',2,{relationship:1})]);
    case 'D16':{
      if(!l.stage)return scene('袋口封签完整，袋底却渗出可乐。先看看外面的情况。',[
        set('inspect','查看封签和袋底',{stage:1,choice:'看过外袋'},'没有打开餐袋。顾客也看到了袋底的渗漏。'),
        done('shop','先联系店家','向店家说明袋底渗漏，等待补送答复。',5,{flags:{replacementPending:true}})]);
      return scene('给顾客留一句交接说明，或直接商量办法。',[
        action('send','写好说明',()=>{
          if(!live.draft.trim()){context.notify?.('先写一句情况说明。');return;}
          live.draft='';update({written:true},'说明已当面出示，游戏不会保存输入原文。');
        }),
        done('replace','商量补送','顾客愿意等一份补送。等候时间和下一份餐分开记了账。',7,{flags:{replacementPending:true},relationship:1}),
        done('decline','尊重顾客拒收','保留封签，与顾客确认拒收，再联系站点跟进。',4,{flags:{drinkDeclined:true}})
      ],{type:'input',label:'虚构交接说明',placeholder:'可写下角色想说的话，不填真实资料。'});
    }
    case 'D20':{
      if(!l.stage)return scene('车已停稳，你站在车旁。两份餐都还没有交接。',[
        set('quote','摊开代步报价',{stage:1},'两单共约 12 元，短程代步约 8 元。这是本场景的样例账。'),
        set('call','问站点能否接力',{stage:2},'同班骑手有空赶来，需要在这里等几分钟。')]);
      if(l.stage===2)return scene('接应的人到车旁了，先核对他接的是哪份餐。',[
        done('handoff','确认后交接','等同伴到场，核对餐签后才把手上的一份交给他。',5,{relationship:1,flags:{peerTookOrder:true}}),
        set('quote','再看代步报价',{stage:1},'两单共约 12 元，代步约 8 元。')]);
      return scene('代步花费会从自己的账里扣掉。',[
        done('ride','花 8 元代步','花了 8 元代步赶交两份餐，把这笔支出单独记下。',7,{income:-8,flags:{paidForRide:true}}),
        set('call','改请同行接力',{stage:2},'等对方到场、接受餐签，才算交接。')]);
    }
    case 'D22':
      return scene('站长又拿出一叠招新材料。你原来安排的是送餐。',[
        done('talk','商量只做配送','把自己的配送计划给站长看，下一班再谈分工。',3,{flags:{askedDeliveryOnly:true}}),
        done('try','拨出一段时间','这一班挪出一段时间做额外工作，少接了一份本可接的单。',8),
        done('look','去打听别的站','留意起另一家站的岗位，配送经验仍在。',4,{flags:{lookingForStation:true}})
      ],null,'2020 报道回看 · 王福贵受不了拉新要求后辞职。');
    case 'D23':
      if(!l.stage)return scene('你已经坐在安全的路边，餐袋落地，交接暂停了。',[
        set('rest','坐稳，再看看情况',{stage:1},'先照顾好自己。站点知道了位置，可以稍后再处理这份餐。'),
        done('support','请站点来接应','请站点接应，先休息。餐费与配送费仍待核对。',5,{flags:{supportPending:true}})]);
      return scene('等准备好，再和顾客聊这份晚餐。',[
        done('cancelorder','商量取消','与顾客协商取消这份晚餐，先休养，费用分开核对。',3,{flags:{dinnerCancelled:true}}),
        done('reorder','商量重新下单','顾客愿意再下一单，已经翻倒的餐另记。',4,{relationship:1,flags:{dinnerReordered:true}})
      ],null,'朱大鹤实际请求取消、自费买下；重订是他事后提过的另一种设想。');
    case 'D24':
      if(!l.stage)return scene('新人第一次找这栋楼，拿着手机在两道门之间犹豫。',[
        set('mark','圈出西门入口',{stage:1},'“看见两棵树再转弯，就到门房了。”'),
        done('own','先忙自己的事','先去处理自己的订单，临走告诉新人门房有人能问。',1)]);
      return scene('地图上多了一个你认得的门。',[
        done('lead','陪着走一段','带新人绕到西门，走过的路也成了两人的共同记忆。',5,{relationship:1,flags:{guidedNewRider:true,westGate:true}}),
        done('send','把地标指给他','把西门两棵树的地标指给新人，再分开忙。',2,{relationship:1,flags:{guidedNewRider:true}})
      ]);
    case 'D25':
      return scene('午峰过去了，店员让出一张刚擦好的桌子。',[
        done('eat','在店里慢慢吃','下线吃完自己的那碗面，终于听到了小店安静下来的声音。',12,{flags:{hadLunch:true}}),
        done('pack','打包带走','把自己的面打包，留一点时间给下一份安排。',3,{flags:{packedLunch:true}}),
        done('chat','问店员忙不忙','坐下听店员说起刚才那锅面，两个人下次见面更熟了。',8,{relationship:1,flags:{knowsCook:true}})
      ]);
    case 'D26':
      return scene('家里留过的话又亮起来：“晚上一起吃饭，记得呀。”',[
        done('home','现在赴约','按原来的约定回家吃饭，暂时停下手里的新单。',10,{relationship:1,flags:{keptDinner:true}}),
        done('explain','提早说一声','提前跟家人解释会晚到，重新约了见面的时间。',2,{relationship:1,flags:{dinnerRescheduled:true}}),
        done('meet','商量碰面地点','把碰面地点换在回站的路上，给这顿饭留了位置。',4,{flags:{dinnerRescheduled:true}})
      ]);
    case 'D27':
      if(!l.stage)return scene('另一家站点的岗位说明摊在桌上。先看哪一种？',[
        set('full','看看全职岗位',{stage:1,choice:'全职'},red?'红站资料：全职签约岗位可核对劳动合同和五险一金。':'这一班按站点安排出勤，先看排班。'),
        set('flex','看看灵活岗位',{stage:1,choice:'灵活'},red?'红站资料：兼职保障另列意外险和健康医疗险，须看自身条款。':'可以灵活安排上线时间，先看本班说明。')]);
      return scene('这次读的是'+l.choice+'岗位的资料。',[
        done('trial','下班来试一班','把下一班留给'+l.choice+'岗位；街区的熟人和以前的经历仍然保留。',4,{flags:{trialRole:l.choice}}),
        done('remain','继续原来的安排','看过另一种岗位资料后，决定先留在熟悉的班次。',2)
      ],null,'岗位资料帮助选择工作，不直接裁定任何一笔保险赔付。');
    case 'D28':
      return scene('歇了一阵又路过面馆，店员还是认出了你。',[
        done('sit','以街坊身份坐坐','歇班后回到面馆，今天只想和老熟人打个招呼。',5,{relationship:1,flags:{visitedAfterBreak:true}}),
        done('online','考虑重新上线','在原来的街区重新考虑跑单。先前的经历仍随身带着。',3,{flags:{returningRider:true}}),
        done('pass','沿街继续走','沿街走过，打算把眼前的生活继续过下去。',2)
      ]);
    case 'E01':
      if(!l.stage)return scene('打烊的面馆墙上，有一条鱼影忽然摇起尾巴。',[
        set('watch','停下来看看',{stage:1},'店员举起漏勺，又轻轻动了一下手指。'),
        done('pass','接着往前走','经过打烊的面馆，墙上掠过一条小鱼影。',0)]);
      return scene('店员把身边的灯挪了挪，给你的影子留了一块地方。',[
        done('fish','也比一尾小鱼','在面馆的灯下比了一尾小鱼，手记页边留下一点影子。',1,{flags:{paperFish:true}}),
        done('watchend','看完就走','在打烊的店外看完一出短短的影子戏。',1)]);
    case 'E02':
      if(!l.stage)return scene('楼梯间窗台上停着一台叠纸做的小电梯。',[
        set('open','轻触纸门',{stage:1},'两扇小纸门慢慢分开，露出画出来的楼层灯。'),
        done('pass','轻轻走过','经过窗台，给小纸电梯留在原处。',0)]);
      return scene('窗台安安静静，小灯上画着一个“七”。',[
        done('remember','记下门的样子','把七层纸电梯的模样压进手记，纸门留在楼梯间。',1,{flags:{paperLift:true}}),
        done('close','合上纸门','轻轻合上纸门，再走下楼梯。',1)]);
    default:throw new Error('缺少场景内容 '+id);
  }
}
