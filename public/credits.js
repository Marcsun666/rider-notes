import {events} from './event-catalog.js';
import {sourceLinks} from './rules.js';
import {eventEvidence} from './evidence.js';
export const credits=[
 ['接单与送达时限','《收到》写朱大鹤记得同一趟路少了两分钟。原文写道：“又有两分钟从系统里消失了。”','手机同时列出取餐、送餐、等候和余量。路网、分钟数及费率均为本作模拟。','article'],
 ['信号灯与雨路','《收到》写魏莱在红灯路口见到的事故，《大雨》记录庚子在雨夜摔倒的经历。','路口相位、雨速以及闯红灯后的概率是剧情模拟。停车等灯耗去的时间和其它订单共用一只钟。','article'],
 ['吃饭、夜班与停工','《大雨》《最后一道屏障》写工作风险、长时间劳动和保障处境。','每班的疲惫、饭点、休息恢复与身体不适停工均为原创规则，数值不作医学预测。','article'],
 ['收餐人请帮忙带垃圾','《佩奇与可乐》记录额外要求与顾客评价压力。','倒垃圾、婴儿午睡和只发文字是本作虚构的日常。玩家可以拒绝帮忙，顾客说会好评也不会直接改分。','article'],
 ['越过近单去送远单','《佩奇与可乐》引述孙萍记录的双单经历。骑手说：“我先去送了远的那个。”','两笔订单能换顺序。课堂演示可以翻到顾客那一面，看到同一条路线带来的误会。','article'],
 ['窗口等餐与报备','《守门》记录了商家出餐和骑手时限之间的冲突。','到店自动见店员。报号、询问等候时间、等店员封签是原创分支。','article'],
 ['门口交接与等梯','《电梯》记录阿飞与十四楼住户商量分担楼梯。','医院排队、住户下楼对应这份采访。轻放矮凳、前台核号、走廊对白为当代虚构场景。','article'],
 ['黄色站的服务记录','美团公开资料介绍超时免罚和积分治理。','账本分开显示实际收入、准时和晚到记录。虚构站的分值与金额只用于本游戏。','yellow'],
 ['橙色站的慢出餐','上海普陀的报道提到商户慢出餐经核实后补时，服务分初始为 70。','报备后要等核实。补时 3 分钟、每单加减 1 分是本作设定。','orange'],
 ['红色站的两种岗位','2025 年签约报道分别交代全职劳动合同、五险一金及对兼职的保障安排。','两种岗位分册记班。收入公式、余量、评分与复核均为游戏规则。','red'],
 ['同时接两单','监管通报介绍平台对同时接单量等算法规则的调整。','玩家可以拒单，或者把两单的送达顺序对调。本作上限统一为两单。','common'],
 ['绕桩练习','上海普陀的技能赛包含电动车 S 弯和平稳性项目。','安全练车场采用原创路线。练习成绩单独记录。','course']
];
export const eventCredits=Object.entries(events).map(([id,e])=>[id+' '+e.title,eventEvidence[id]?.locator||e.source,(eventEvidence[id]?.fact||'')+' '+(eventEvidence[id]?.use||e.short),/原创家庭/.test(e.source)?null:'article']);
export const makers=[
 ['城市与界面','本组编写路网、建筑几何、灯光和动作逻辑。ImageGen 用于生成原创交接背景和人物帧，游戏按地点、光线和交接状态组合画面。交互参考金融时报的新闻游戏，光影构图研究了 ustwo games 的纪念碑谷。','The Uber Game','https://ig.ft.com/uber-game/','Monument Valley','https://www.monumentvalleygame.com/mv1'],
 ['两岸地标','东方明珠取三脚斜撑和大小球体。对岸双塔采用 2001 年以前纽约原世贸中心两座方柱和北塔天线。两者并置、三座桥与桂渡慢行隧道均为虚构地理。','文旅部 · 东方明珠','https://sjfw.mct.gov.cn/site/dataservice/culdetails?curId=10&id=34847','原世贸中心历史资料','https://www.911memorial.org/learn/resources/world-trade-center-history'],
 ['像素字','标题、对白和门牌采用 TakWolf 等贡献者的 Fusion Pixel。时钟、金额和缺失字形由设备字体补足。','字体与许可','/type/OFL.txt','项目主页','https://github.com/TakWolf/fusion-pixel-font'],
 ['顾客对白','OpenAI GPT-6.1 Terra Flex 生成当前订单的顾客回复。每个浏览器每天最多 10 次在线回复，站规和订单备注先在本地核对。全站每月最多 500 次模型请求；网络、服务或额度不足时使用本组对白。聊天不会写入研究库；请只输入虚构情况。','OpenAI','https://openai.com/']
];
export {sourceLinks};
