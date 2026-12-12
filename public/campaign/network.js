// Each arrow is a playable assignment on the following day. The two destinations
// within an assignment are selected in conversation; some orders visit both.
const rows = [
 ['window',1,'守面馆窗口','cook',1,'沿河站','桥头面馆','棉纺设计院','春和里','tickets','pot counter','守门'],
 ['towers',1,'跟师傅跑楼群','mentor',3,'桥头面馆','棉纺设计院','海棠护理院','锦棉新村','lift','stairs pair','电梯'],
 ['river',1,'替新人顶沿河班','rookie',5,'棉纺站','北岸轮渡','江畔车行','白兰新邨','map','badge relay','大雨'],
 ['pot',2,'空餐袋','cook',1,'沿河站','桥头面馆','仁济门诊楼','惠民坊','tickets','clocks sample','守门'],
 ['counter',2,'守着叫号机','cook',1,'棉纺站','丰年小炒','沿河站','海棠便当','sort','penny extra','守门'],
 ['stairs',2,'七楼碰头','mentor',3,'小满食堂','东浦公馆','北岸康复楼','梧桐邮局','lift','freight sample','电梯'],
 ['pair',2,'先送哪一袋','guest',4,'沿河站','桥头面馆','海棠护理院','春和里','pair','clocks extra','佩奇与可乐',true],
 ['badge',2,'湿工牌','rookie',5,'沿河站','北岸轮渡','小满食堂','锦棉新村','badge','penny missing','微笑行动'],
 ['relay',2,'桥下那辆车','mentor',5,'老吴馄饨','北岸轮渡','老周修车铺','海棠护理院','relay','missing freight','大雨'],
 ['clocks',3,'两部手机','guest',4,'棉纺站','桥头面馆','海棠护理院','锦棉新村','clocks','call backdoor','佩奇与可乐',true],
 ['sample',3,'同一路少了两分钟','chief',6,'沿河站','桥头面馆','春和里','春和里','timeline','teach blank','收到'],
 ['freight',3,'一部货梯','guest',3,'桥头面馆','棉纺设计院','北岸康复楼','杏花公寓','lift','cover teach','电梯'],
 ['penny',3,'差一毛钱','chief',6,'海棠便当','沿河站','春和里','北岸轮渡','pay','cover desk','游戏'],
 ['extra',3,'第十三张单','chief',0,'海棠护理院','沿河站','北岸康复楼','海棠便当','dispatch','desk call','大雨'],
 ['missing',3,'缺席的人','mentor',7,'棉纺站','老周修车铺','海棠护理院','石库门弄堂','archive','blank backdoor','最后一道屏障'],
 ['call',4,'电话那一头','guest',4,'白玉豆坊','仁济门诊楼','江南菜场','棉纺站','clocks','windowseat lastorder','佩奇与可乐'],
 ['teach',4,'把近路教给谁','rookie',2,'沿河站','棉纺设计院','北岸轮渡','仁济门诊楼','map','trainee split','导航'],
 ['cover',4,'谁来顶班','rookie',0,'小满食堂','棉纺站','锦棉新村','北岸康复楼','dispatch','split ferry','游戏'],
 ['desk',4,'坐到调度席','chief',6,'石库门弄堂','沿河站','海棠护理院','梧桐邮局','dispatch','lastorder trainee','大雨'],
 ['blank',4,'账上空的一格','mentor',7,'棉纺站','老周修车铺','仁济门诊楼','沿河站','archive','trace ferry','最后一道屏障'],
 ['backdoor',4,'面馆的后门','cook',1,'北岸康复楼','桥头面馆','棉纺设计院','惠民坊','tickets','windowseat trace','守门'],
 ['trainee',5,'带新人重跑旧路','rookie',2,'沿河站','桥头面馆','春和里','春和里','timeline','','无限游戏'],
 ['lastorder',5,'替站长派最后一单','chief',6,'石库门弄堂','沿河站','仁济门诊楼','江南菜场','dispatch','','大雨'],
 ['windowseat',5,'从顾客的窗前看回来','guest',4,'北岸康复楼','桥头面馆','春和里','海棠护理院','clocks','','佩奇与可乐',true],
 ['split',5,'两个人分一个晚班','rookie',0,'棉纺站','江畔车行','仁济门诊楼','石库门弄堂','relay','','游戏'],
 ['trace',5,'陪师傅走一遍空白的路','mentor',7,'棉纺站','北岸轮渡','仁济门诊楼','沿河站','archive','','最后一道屏障'],
 ['ferry',5,'末班船开以前','family',7,'海棠护理院','桥头面馆','北岸轮渡','白兰新邨','fare','','无限游戏']
];
export const weekdays=['周一','周二','周三','周四','周五'];
export const starts=['window','towers','river'];
export const episodes=Object.fromEntries(rows.map(([id,day,title,role,art,origin,via,a,b,work,edges,source,pair=false])=>[id,{id,day,title,role,art,origin,via,ends:[a,b],work,next:edges?edges.split(' '):[],source,pair}]));
export const dayStarts=[7*60,11*60+6,11*60+35,15*60+40,17*60+44];
export const sources={
 '收到':'朱大鹤记得，同样距离的订单有一天少给了两分钟。',
 '守门':'出餐快慢由后厨和订单队伍决定，两端仍在催骑手。',
 '导航':'受访者描述路线穿过围墙或与实际可行道路不合。',
 '电梯':'阿飞讲过货梯排队，也与住在十四楼的顾客各走过七层。',
 '佩奇与可乐':'顾客期望时刻、骑手截止时刻，以及顾客看到的定位可能让双方误解。',
 '大雨':'庚子遇到过雨天积单与后续降薪，站长也说明了人工改派和整站考核。',
 '微笑行动':'报道记录抽查时雨衣挡住工牌、骑手需要停车拍照的处境。',
 '游戏':'按量、准时率、积分周期发放的奖励影响骑手什么时候肯歇一会儿。',
 '最后一道屏障':'石沉在受伤离岗后遇到账号和缴费记录查找困难。',
 '无限游戏':'孙萍讨论骑手赶出的较短用时怎样回到算法，影响下一批订单。'
};
export const articleURL='https://www.peopleapp.com/rmharticle/30019329152';
