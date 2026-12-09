export const pickups = [
 {key:'counter',quote:'餐封好了，就在我手边。你报一下取餐号。',action:'报号，接过餐袋',extra:0},
 {key:'stove',quote:'这一锅还在灶上，得比单子上多等四分钟。你先把车停好。',action:'在窗口等这一锅',extra:4},
 {key:'shelf',quote:'架子上有两袋一样的。麻烦看一下取餐号。',action:'核对架上的餐签',extra:0},
 {key:'seal',quote:'袋口再压一道封签。我怕汤在路上漏。',action:'等店员压好封签',extra:2},
 {key:'steam',quote:'堂食和外卖挤在一口锅里。你这份还要多等六分钟。',action:'等店员装盒',extra:6}
];
export const handoffs = {
 recycling:{quote:'门口这袋干垃圾能顺手带下楼吗？我给你五星。要是赶时间就算啦。',action:'说声不方便，把餐递过去',note:'当面交餐，婉拒了额外请求'},
 meeting:{quote:'我还在开会，不方便接电话。放前台，发文字就行。',action:'和前台核对餐号，留下餐袋',note:'前台已经收餐，等你给顾客留个信'},
 bell:{quote:'家里老人在午睡。到门口轻轻发个消息，我出来拿。',action:'发消息，在门边等一会儿',note:'等住户出门接餐'},
 gate:{quote:'门禁刚换过，我已经穿鞋下来了。劳驾在门廊等我。',action:'推车停稳，在门廊等',note:'和下楼的住户碰面'},
 change:{quote:'我刚才写错单元了。你能先读一下门边的楼号吗？',action:'对照手机和门牌，再交餐',note:'核对门牌后交接'},

 door:{quote:'来了，我接一下。门口窄，你把袋子递给我就行。',action:'递给门内的顾客',note:'当面交给收餐人'},
 quiet:{quote:'孩子刚睡，别敲门。放门旁的矮凳上，发个消息就好。',action:'把餐放在门旁矮凳',note:'餐放好了，屋里很安静'},
 desk:{quote:'我在开会，已经跟前台说好了。核对一下尾号，麻烦了。',action:'和前台核对取餐号',note:'按约交给前台'},
 downstairs:{quote:'门禁得刷卡，你在单元门口等我一下。我正下来。',action:'在门口等顾客下楼',note:'在单元门口当面交接'},
 ward:{quote:'这层家属要在交接台取餐。我到走廊口了，袋上几号？',action:'在交接台核对取餐号',note:'在门诊交接台交餐'},
 lift:{quote:'我在楼上，电梯刚过去。你上来的时候我给你开门。',action:'等电梯到收餐楼层',note:'等梯上楼，当面交餐'}
};
const printedNotes={door:'请当面交给我。',recycling:'到了单元门口我来接。',ward:'请到门诊交接台，报一下餐号。',change:'到了先核对一下单元号。'};
export const orderNote=door=>printedNotes[door]||handoffs[door]?.quote||'当面交接。';
export function counterWait(order,arrival) {
 const pickup=pickups.find(p=>p.key===order.pickup)||pickups[0];
 const remaining=['counter','shelf'].includes(pickup.key)?0:Math.max(0,Math.ceil((order.readyAt??arrival+order.prep)-arrival));
 return {minutes:remaining+pickup.extra,extra:pickup.extra};
}
export function selectDoor(kind,rng=Math.random){
 const pool=kind==='office'?['desk','meeting','desk','downstairs']:kind==='hospital'?['ward','downstairs','desk']:['door','quiet','quiet','lift','downstairs','recycling','bell','gate','change'];
 return pool[Math.floor(rng()*pool.length)];
}
export function handoffMinutes(order){
 return order.handoff+(order.door==='lift'?2:order.door==='downstairs'?1:0);
}
