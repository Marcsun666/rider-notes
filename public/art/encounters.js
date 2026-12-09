// Painted environments are separate from live props. Stage, queue, orders and
// route data drive the props; opening/closing a panel never awards an outcome.
const ink='#2d4e46', cream='#f6e6c6', clay='#a95e50', mint='#658e7e', gold='#efc375';
const focus={
 D03:[135,63],D04:[111,49],D05:[112,53],D06:[185,64],D07:[140,65],D08:[143,64],D09:[124,53],
 D10:[145,55],D11:[141,62],D12:[131,64],D13:[143,68],D14:[142,63],D15:[145,51],D16:[148,68],
 D17:[126,56],D18:[136,52],D19:[158,54],D20:[127,58],D21:[156,59],D22:[140,60],D23:[156,66],
 D24:[133,64],D25:[109,58],D26:[145,59],D27:[145,62],D28:[144,61],E01:[159,52],E02:[174,73]
};
export const encounterPlate = id => Object.hasOwn(focus,id);
const frames=new WeakMap();

function sticker(e,x,y,s,size=6,color=ink) {e.text(e.c,x,y,String(s),size,color);}
function pulse(e,x,y,rad=3,col=clay){
 const a=Math.floor((e.t*2)%2); e.stroke(e.c,[[x-rad-a,y],[x,y-rad-a],[x+rad+a,y],[x,y+rad+a],[x-rad-a,y]],col,1);
}
function timepiece(e,x,y,t){
 const a=t*Math.PI/30;
 e.stroke(e.c,[[x,y],[x+Math.sin(a)*8,y-Math.cos(a)*8]],clay,1);
}
function ticket(e,x,y,w,h,head,body,selected=false){
 const {c,rect,text}=e; rect(c,x+1,y+2,w,h,'#a18d6b');rect(c,x,y,w,h,selected?'#edcc9b':cream);
 rect(c,x+3,y+2,9,1,selected?clay:mint);text(c,x+4,y+h*.47,head,5.4,ink);text(c,x+4,y+h*.83,body,5.5,'#64715a');
}
function parcel(e,x,y,cup=false){
 if(cup){e.poly(e.c,[[x,y],[x+8,y],[x+7,y+9],[x+2,y+9]],'#ad7055');e.rect(e.c,x-1,y-1,10,2,'#efe1bb');}
 else {e.rect(e.c,x,y,21,9,'#ba936b');e.rect(e.c,x-1,y-1,23,3,'#edcf99');e.rect(e.c,x+8,y+2,4,5,'#d2ad73');}
}
function lift(e,l,f){
 const {c,rect,poly,text,npc,stroke,t}=e;
 rect(c,0,0,300,140,'#c4d2bd');rect(c,0,68,300,27,'#86a89a');rect(c,0,92,300,48,'#b9bdab');
 for(let i=0;i<9;i++)stroke(c,[[80+i*23,92],[i*46-24,140]],'#9da997',1);
 for(const y of [99,110,125])rect(c,0,y,300,1,'#9eac9c');
 for(const x of [7,252]){rect(c,x,13,42,43,'#82998a');rect(c,x+2,16,38,37,'#c6d5bb');rect(c,x+20,15,2,39,'#879e8c');rect(c,x,54,42,3,'#9a9b83');}
 rect(c,57,12,85,83,'#536e61');rect(c,61,17,77,76,'#869a87');rect(c,66,20,67,72,'#496757');
 const wait=Number(l.wait)||0, ahead=Math.max(0,Number(l.ahead??3));
 const arrival=[{inside:5,out:2},{inside:4,out:2},{inside:2,out:1}][Math.min(2,Number(l.round)||0)];
 const cycle=e.mod(t*.137+wait*.31,1);
 const open=l.stage===2?.12:Math.min(1,cycle/.18,(1-cycle)/.15);
 const riderColors=['#849988','#9d8a74','#898798','#648a84','#adc094'];
 for(let i=0;i<arrival.inside;i++){
   if(i>=arrival.out||cycle<=.32)npc(c,72+i*11,88+(i%2)*2,riderColors[i],0,.81);
 }
 const panel=31*(1-Math.min(1,open));if(panel>1){rect(c,66,21,panel,71,'#afbdab');rect(c,133-panel,21,panel,71,'#a1b49f');}
 if(cycle>.32&&cycle<.9)for(let i=0;i<arrival.out;i++){
   const walk=Math.min(1,(cycle-.32)/.39);
   npc(c,72+i*11+walk*(60-i*5),88+(i%2)*2+walk*(15+i*2),riderColors[i],t*2,.81);
 }
 rect(c,82,7,36,12,'#354c3e');text(c,100,16,(4+wait%4)+' ↑',8,gold,'center');
 rect(c,147,46,5,13,'#667e6c');rect(c,148,48,2,2,gold);
 rect(c,171,17,62,23,'#dfe3c9');text(c,176,25,'外科楼',5.8,ink);text(c,176,35,'队前 '+ahead+' 人',6,'#5b7867');
 for(let i=0;i<Math.min(ahead,5);i++){const x=142+i*16+(1-f)*3; npc(c,x,96+i*2,['#78948c','#9f8e74','#a17d70'][i%3],.05*Math.sin(t+i),1.05);}
 npc(c,Math.min(226,146+ahead*16)+(l.stage===2?18:0),104,e.teams[e.s.theme]||'#d4b25a',Math.sin(t*.5)*.15,1.07,true);
}
function livingProps(e,id,l,fx){
 const {c,rect,text,stroke,poly,disk,t,mod,clamp,steam,npc}=e;
 const tick=Number(l.progress??e.s.tick)||0,stage=Number(l.stage??e.s.stage)||0;
 switch(id){
 case 'D03': {
   const far=l.order?.[0]==='远单';const path=far?[[54,94],[81,94],[81,55],[172,55],[172,33],[195,33]]:[[54,94],[81,94],[81,55],[147,55],[147,68]];
   const leg=Math.floor(mod(t*.58,path.length-1)),frac=mod(t*.58,1);const q=path[leg],z=path[leg+1];
   disk(c,q[0]+(z[0]-q[0])*frac,q[1]+(z[1]-q[1])*frac,2,gold);
   ticket(e,14,52,61,21,'近单 · 1.5 公里','还剩 45 分',!far);ticket(e,160,79,78,23,'远单 · 3 公里','还剩 20 分',far);
   break;}
 case 'D04':
 case 'D18': {
   const x=id==='D04'?106:142; steam(c,x,41,t,1.55,'#fff1c9');steam(c,x+14,43,t+1.2,1.25);
   if(id==='D04'){text(c,46,20,'取餐口',7,cream,'center');for(let i=0;i<5;i++){const y=66-Math.sin(t*6+i)*3;poly(c,[[78+i*13,67],[82+i*13,y-2],[86+i*13,67]],i%2?'#daa25c':'#c9774c');} ticket(e,210,54,70,35,l.report?'到店记录':'本店出餐',l.report||['刚下锅','在烧汤','收味中','可取餐'][l.heat||0]);}
   else {sticker(e,110,22,'老街面馆',7,cream);ticket(e,172,67,43,22,'餐签',l.first||'待核对');}
   if((l.heat||0)>=3)parcel(e,x+4,54);break;}
 case 'D05':lift(e,l,fx);break;
 case 'D06':{
   text(c,174,38,'货运入口',5,cream,'center');sticker(e,218,60,'街区图',5,cream);
   const open=l.mark==='货运入口';const pos=mod(t*.30,1);disk(c,216+pos*(open?56:28),90-pos*(open?21:16),2,open?mint:clay);break;}
 case 'D07':{
   sticker(e,23,34,'汤杯朝上');Object.entries(l.placements||{}).forEach(([item,it])=>{const i=it.index;parcel(e,89+(i%4)*20,65+Math.floor(i/4)*9-(i%4)*2+(1-fx)*3,item==='汤杯');});
   for(let i=0;i<13;i++){const x=mod(i*25-t*5,300),y=mod(i*13+t*25,67);stroke(c,[[x,y],[x-2,y+4]],'#d0ded2');}break;}
 case 'D08':{
   sticker(e,44,37,'停车棚',6);const a=(l.angle??270)*Math.PI/180;
   c.save();c.translate(143,76);c.rotate(l.collar?a:Math.sin(t*1.5)*.08);rect(c,-5,-7,10,14,cream);rect(c,-3,-4,6,3,mint);rect(c,-3,1,5,1,clay);c.restore();
   text(c,214,64,l.collar?'工牌已露出':'整理衣领',6,ink,'center');break;}
 case 'D09':{
   sticker(e,151,30,'602',5);sticker(e,183,42,'顾客',5,clay);sticker(e,183,51,l.turns?'听到了，谢谢。':'刚收到。',6);
   sticker(e,186,79,'骑手',5,mint);const dots='·'.repeat(1+Math.floor(t*1.5)%3);sticker(e,186,88,l.turns?'递过餐袋':dots,6);parcel(e,82+(stage?6:0),83);break;}
 case 'D10':{
   for(const [x,who,when] of [[90,'顾客 · 期望','12:20'],[205,'骑手 · 要求','12:30']]){
     text(c,x,31,who,6,cream,'center');text(c,x,96,when,9,who[0]==='顾'?mint:clay,'center');timepiece(e,x,62,t);
     if((l.side||'骑手')[0]===who[0])rect(c,x-16,99,32,1,clay);
   }break;}
 case 'D11':{
   sticker(e,32,31,'本周结算',7);sticker(e,176,35,'约好一起吃饭',6);sticker(e,176,51,'19:30',8,clay);
   const stop=l.stop??19, x=86+(stop-17)*37;poly(c,[[x-3,88],[x+3,88],[x,94]],clay);disk(c,x,98,Math.floor(t*1.3)%2?2:1,clay);break;}
 case 'D12':{
   npc(c,136+Math.sin(t*.4)*2,90,'#879991',.2*Math.sin(t),.72);sticker(e,209,70,'同行',5,clay);sticker(e,209,81,stage?'谢谢，等一会儿。':'能联系站点吗？',5.5);break;}
 case 'D13':{
   (l.docs||['站点回执','账号记录','工资条']).forEach((v,i)=>{const x=23+83*i;ticket(e,x,66+(i===(l.pick||0)?-3:0),75,32,v,{'工资条':'五月','站点回执':'六月','账号记录':'七月'}[v],i===(l.pick||0));});
   rect(c,94+mod(t*6,56),47,9,1,'#9ab2a1');break;}
 case 'D14':{
   sticker(e,61,64,'同一段两公里',6);sticker(e,61,77,'上次');sticker(e,61,91,'这次');
   sticker(e,199,77,'32 分',7,mint);sticker(e,199,91,'30 分',7,clay);
   const x=84+(l.minute||0)*3.45;rect(c,x,69,1,27,clay);disk(c,x,96,1+Math.floor(t)%2,clay);break;}
 case 'D15':{
   text(c,151,20,'春和里 · 楼栋图',6,cream,'center');const gate=l.gate??1,xx=[111,152,188][gate]||152;
   pulse(e,xx,68,2,mint);break;}
 case 'D16':{
   const f=mod(t*.55,1);rect(c,133,80+f*16,1.7,2,'#a4805a');sticker(e,161,36,stage?'先和店里联系。':'袋底怎么湿了？',5.5);break;}
 case 'D17':{
   const floor=l.floor??7;sticker(e,204,57,'约 '+floor+' 层',6);const x=59+(floor-1)*9.7,y=93-(floor-1)*5.7;
   npc(c,x,y,'#698e7e',Math.sin(t)*.17,.46,true);break;}
 case 'D19':{
   sticker(e,49,45,'顾客留言',5.6);sticker(e,49,57,'画个小图案？',5.7);const lines=l.drawing||[];
   for(const points of lines)if(points.length>1)stroke(c,points.map(v=>[128+v[0]*.31,38+v[1]*.47]),'#546e65',1);
   const b=Math.sin(t*1.8)*2;stroke(c,[[183+b,73-b],[205+b,51-b]],'#c89d60',2);break;}
 case 'D20':{
   ticket(e,165,55,101,46,'门诊楼 · 西门小区',stage===2?'等同行来接力':'餐还在箱里');npc(c,235-mod(t*1.8,35),90,'#8b8b76',t*1.1,.64);break;}
 case 'D21':{
   sticker(e,25,33,'班次本',6.5);sticker(e,127,27,'工资条',7);
   ['单量','准时','单价'].forEach((v,i)=>{sticker(e,126,53+i*13,v);sticker(e,207,53+i*13,['本月','雨夜','待核'][i]);});
   const selected=Number(l.row??2);pulse(e,185,50+clamp(selected,0,2)*13,2,clay);break;}
 case 'D22':{
   ticket(e,91,57,83,36,'站点额外工作','招揽新用户',stage>0);const page=Math.floor(mod(t*.6,2));rect(c,155,60,2+page,2,'#d3ae83');break;}
 case 'D23':{
   ticket(e,22,58,75,37,'交接暂停',stage?'先安顿自己':'餐费另记');const lights=Math.floor(t*1.3)%2;rect(c,225,73,2,2,lights?gold:'#a6b69d');break;}
 case 'D24': {
   sticker(e,86,20,'社区楼栋索引',6,cream);const p=mod(t*.33+(stage?.35:0),1);
   disk(c,65+p*104,72-Math.sin(p*Math.PI)*18,2,clay);break;}
 case 'D25':{
   steam(c,79,65,t,1.6);steam(c,150,65,t+.7,1.25);sticker(e,199,40,'阳春面',7,clay);break;}
 case 'D26':{
   steam(c,127,82,t,1.22);timepiece(e,173,31,t);break;}
 case 'D27':{
   sticker(e,35,27,'配送站',6.2,cream);sticker(e,198,27,'站点接待',6.2,cream);const x=l.choice==='全职'?116:154;
   pulse(e,x,64,2,mint);break;}
 case 'D28':{
   text(c,174,51,'老街面馆',5.3,cream,'center');npc(c,24+mod(t*2,72),102,'#888777',t*1.6,.75);break;}
 case 'E01':{
   const dx=Math.round(Math.sin(t*2+.8)*2);poly(c,[[144,53],[124+dx,43],[128+dx,56],[124+dx,65],[146,58]],'#675d50');
   steam(c,59,87,t,.8,'#b9a780');break;}
 case 'E02':{
   const opening=stage?1:.05+Math.sin(t*1.5)*.025;
   rect(c,165,72,28,22,'#8da291');rect(c,165,72,Math.max(1,13*(1-opening)),22,'#dacda6');rect(c,193-Math.max(1,13*(1-opening)),72,Math.max(1,13*(1-opening)),22,'#e3d3aa');
   disk(c,181,77,1,stage?gold:'#869580');break;}
 }
}

export function drawEncounter(e,id){
 const {c,w,h,t,s,canvas,file,rect,sky}=e;
 const image=file('places/'+id+'.png');const [fx,fy]=focus[id];
 const info=s.sceneInfo??{};
 const local=info.local??info.localState??info;
 const key=String(id)+'|'+(local.stage??s.stage??0)+'|'+(local.progress??s.tick??0)+'|'+(local.choice??s.choice??'');
 let frame=frames.get(canvas);
 if(!frame||frame.key!==key){frame={key,start:t};frames.set(canvas,frame);}
 const response=e.clamp((t-frame.start)*2.1,0,1);
 if(!image){sky(c,w,h,.68,0,false);rect(c,0,h*.68,w,h*.32,'#a39177');return;}
 // A wide shot locates the rider; first person moves the camera toward the
 // physical object. Keep that object above the bottom choice sheet on mobile.
 const first=s.view==='first', portrait=w/h<1.08;
 const zoom=first?1.14:1, scale=Math.max(w/300,h*(portrait?.36:.79)/140)*zoom;
 const iw=300*scale,ih=140*scale;
 const x=Math.round(Math.min(0,Math.max(w-iw,w*.5-fx*scale)));
 const desired=Math.round(h*(portrait?.43:.45)-fy*scale);
 const y=Math.min(Math.round(h*.23),Math.max(Math.min(0,h-ih),desired));
 // Extend the same wall/floor colors above or below the frame, keeping every
 // resolution full bleed without stretching the players or street furniture.
 if(y>0)c.drawImage(image,0,0,300,1,x,0,Math.ceil(iw),y+1);
 const end=Math.floor(y+ih);
 if(end<h)c.drawImage(image,0,139,300,1,x,end,Math.ceil(iw),h-end+1);
 c.save();c.translate(x,Math.round(y));c.scale(scale,scale);
 c.drawImage(image,0,0,300,140);livingProps(e,id,local,response);
 c.restore();
}
