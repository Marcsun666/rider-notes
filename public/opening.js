import {designTeam,contributor,specialThanks} from './credits.js';
import {el,button} from './ui.js';

export function teamRoll(){
 const list=el('dl','team-roll');
 for(const [name,role] of designTeam)list.append(el('dt','',name),el('dd','',role));
 return list;
}
export function openPrologue(host,ready){
 let page=0,seconds=0;
 function show(){
  host.replaceChildren();host.classList.add('opening-sheet');
  const actions=el('div','actions');
  if(page===0){
   host.append(el('h2','','你在站房里醒来。'),el('p','copy','昨晚还在家里，一睁眼，你竟穿进了苏河边的配送站。窗外有人支起电动车，桌上那张骑手工牌写着你的名字。'));
   actions.append(button('拿起工牌',()=>{page=1;show();},'action primary'),button('跳过片头',ready));
  }else{
   host.append(el('h2','','今天，你是一名外卖骑手。'),el('p','copy','手机响了。选一个阵营出车，去店里报餐号，再把餐送到约好的地方。两单一起催时，先送谁由你定。'),
    el('h3','','设计团队'),teamRoll());
   host.append(el('p','',contributor.join(' · ')));const thanks=el('p','thanks');thanks.append(el('span','','特别鸣谢'),el('strong','',specialThanks));host.append(thanks);
   actions.append(button('选择我的阵营 →',ready,'action primary'));
  }
  host.append(actions);
 }
 show();
 return {tick(dt){seconds+=dt;if(page===0&&seconds>=6){page=1;show();}},get seconds(){return seconds;}};
}

// A station bench, a paper dispatch slip and a vibrating phone. Use the same pixel grid as the shop scenes.
export function drawOpening(canvas,t,reduced){
 const box=canvas.getBoundingClientRect(),w=480,h=Math.max(190,Math.min(760,Math.round(w*box.height/Math.max(1,box.width))));
 if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 const r=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(a),Math.round(b));};
 const floor=Math.floor(h*.65),top=Math.max(9,floor-141);
 r(0,0,w,h,'#8b9685');r(0,top-9,w,4,'#b9b69b');r(0,floor,w,h-floor,'#7c7d70');
 for(let i=0;i<5;i++)r(0,floor+5+i*i*5,w,1,'#909183');
 r(16,top,222,floor-top-16,'#525f5a');r(21,top+5,212,floor-top-26,'#bbcac0');
 const sill=floor-21;
 c.save();c.beginPath();c.rect(21,top+5,212,sill-top-4);c.clip();
 for(let i=0;i<10;i++){
  const x=14+i*26,height=23+(i*23)%43;r(x,sill-height,24,height,i%2?'#b2a799':'#9aafa7');
  for(let y=sill-height+5;y<sill-5;y+=10){r(x+4,y,5,5,'#718a85');r(x+14,y,4,5,'#ead4b0');}
 }
 r(21,sill-7,212,8,'#788c80');const x=22+(t*8)%185;r(x,sill-8,13,4,'#ad7762');
 c.restore();r(123,top+2,5,sill-top,'#566960');r(20,sill,214,4,'#e0cba2');r(12,sill+5,230,6,'#69786a');
 r(280,top+5,111,73,'#726f60');r(282,top+7,107,69,'#a58f6f');
 for(const [x,y,a,b] of [[292,14,27,34],[324,19,23,27],[355,12,26,42]]){
  r(x,top+y,a,b,'#dfd2af');r(x+3,top+y+6,a-7,2,'#9f9b87');r(x+4,top+y+12,a-12,2,'#aaa58d');r(x+a/2,top+y,2,3,'#9a6452');
 }
 const by=floor-9;r(249,by,194,8,'#806d58');r(252,by,189,3,'#c8aa82');r(261,by+8,6,18,'#5c675d');r(427,by+8,6,18,'#5c675d');
 const px=305+(reduced?0:Math.round(Math.sin(t*38))*Number(t%3<.65));
 r(px,by-5,21,5,'#3c514e');r(px+2,by-5,16,2,'#e0c99a');
 r(356,by-8,24,7,'#d1c2a0');r(358,by-8,17,2,'#b59577');
 const beam=c.createLinearGradient(40,top,260,floor);beam.addColorStop(0,'#ffe8b644');beam.addColorStop(1,'#ffe8b603');
 c.fillStyle=beam;c.beginPath();c.moveTo(21,top+5);c.lineTo(130,top+5);c.lineTo(310,h);c.lineTo(110,h);c.fill();
 if(!reduced&&t<1.45){const v=Math.max(0,1-t/1.45)**2*h*.5;r(0,0,w,v,'#293738');r(0,h-v,w,v+1,'#293738');}
}
