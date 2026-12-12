import {lines} from './script.js';
import {episodes,weekdays} from './network.js';
const speech=t=>lines(t.replaceAll('|','\n'));
function proof(title,marks,role,exchange,carry,privateLine,extra,mark,minutes,answer){
 return {title,marks,role,exchange:speech(exchange),carry,privateLine,extra:{say:extra,mark,minutes,turns:speech(answer)}};
}
export const proofs={
 counter:proof('窗口的那张票',['slip','board-photo','cook-trust'],'cook','cook>这张你还留着？边上缺一小口。我们打印机少了颗齿，我认得。|rider>我怕把今天等的都算到你身上。|cook>对一下餐号。上回我几点出锅是一回事，今天这锅得另记。','这锅汤刚封好。来，我签个时间，这一联搁我抽屉里。','周立衡把那张旧票收回工牌套，没往群里发。','请店员用前后两联核对这一次封餐','slip',2,'cook>拿着吧。你问这锅几点好的，我回头还能翻到。|scene>纸上终于多了一项能在店里复核的时间。'),
 gate:proof('票背的入口图',['gate-map','shared-stairs','lobby'],'rookie','rookie>这道门我见过。你图上有一条虚线。|rider>那条虚线是上回有人开门我才画的。今天谁值班，我还没见着。|rookie>那我先到正门去看，等我回话再带人进。','我去问。等我给你回电话，你再带他走，省得白绕。','你收起图。这一次得等物业开自己的那扇门。','按旧图去正门，等搭档亲口确认','gate-map',2,'rookie>我看见值班的人了，他让我们走访客登记口。|scene>绕行有了来处，这次省下的是找门的工夫。'),
 clock:proof('两端的钟',['clocks-copy','guest-trust','called'],'guest','guest>上回我给你看的换班时间，你手机里还存着吗？|rider>在。我想让下一班知道，催你的人也在等别人接手。|guest>你就照我说的写。同事几点能吃，要问他本人。','你可以念我那张的时刻。我给接班的人再打一次电话。','顾明康把自己的那一联装进口袋。这次只当面讲。','让顾明康念出自己那一端的约定','clocks-copy',2,'guest>这是我能出来的点。你看看你那边还剩几分钟？|scene>两人当面听见同一个餐号有两个截止时刻。'),
 shift:proof('签过字的换班联',['shift-pact','transfer','relay-note'],'rookie','rookie>等一下，你手里那联下面有我的字。我当时只说能接一段。|rider>现在这段还算吗？|rookie>等我看一眼箱子。我上回说行，不等于今天还能塞得下。','箱底空出来了。我今天愿意再接一段，交接点我自己写。','你把名单推回去。口头约定不能空着人的位置再签一遍。','重新取得搭档同意，按换手联分开记两段','shift-pact',3,'rookie>我接了这一段。下一段要是谁也来不了，你就老实写空着。|scene>名字下面是他今天重新写的钟点。'),
 memory:proof('有人见过的那一段',['slip','witness','shift-copy','badge-time'],'mentor','mentor>你找到的纸边上有个名字。他那天是在场，可不见得愿意替我们认整条路。|rider>我问他亲眼见到哪一段。|mentor>行，让他先说，咱俩听着。','我愿意再听他讲一遍，只把那段夹进我的本子。','你把姓名折进纸里面。他还可以自己决定给谁看。','请在场的人核对他真正看见的一段','witness',4,'mentor>前面那行我没看见。这一行我在场，能认。|scene>两段话的界限比填满一页更清楚。'),
 family:proof('周五的渡船票',['family-call','rest'],'family','family>我当时在电话里说过几点走。你还给记在纸上了？|rider>写在派单本后面，翻过去就是。|family>那开晚班的人要是问，你就翻给他看。人家也好早点找人替你。','你跟接班的说一声，七点十分我就得上船。人家也好早点来。','留在你自己的纸上吧。你要怎么答应晚班，由你开口。','按船班说清自己还能接多少工夫','family-call',3,'family>你这么说我就懂了。赶得上咱一道吃，我到点也得上船。|scene>这回留给旁人的时间有了一个边。')
};
const groups={tickets:'counter',sort:'counter',map:'gate',lift:'gate',pair:'clock',clocks:'clock',dispatch:'shift',relay:'shift',archive:'memory',badge:'memory',timeline:'gate',pay:'shift',fare:'family'};
export const proofFor=e=>proofs[groups[e.work]];
export function priorProof(s){
 if(s.day<2)return null;const e=episodes[s.episode],kind=groups[e.work],p=proofs[kind];
 const record=s.history.findLast(h=>h.day<s.day&&p.marks.includes(h.mark));
 return record?{...p,kind,record,origin:weekdays[record.day-1]+'在'+record.place+'，你选过「'+record.label+'」。'}:null;
}
