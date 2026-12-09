// All world coordinates are in logical pixels. The canvas scales them with a
// nearest-neighbour pass; controls and accessible text live in the DOM.
import { drawEncounter, encounterPlate } from './art/encounters.js';
import {daylight,atmosphere} from './daylight.js';

const A = new Map();
const dirtyCanvases = new Set();
const lastFrame = new WeakMap();
const metrics = new WeakMap();
const ROOT = new URL('./art/', import.meta.url);
const teams = { yellow: '#efbd48', orange: '#ed874a', red: '#cc6159' };
const cn = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif';

function file(name, canvas) {
  if (!A.has(name)) {
    const image = new Image();
    const entry = { image, ready: false };
    A.set(name, entry);
    image.onload = () => {
      entry.ready = true;
      const waiting = [...dirtyCanvases];
      dirtyCanvases.clear();
      requestAnimationFrame(() => {
        for (const c of waiting) {
          const frame = lastFrame.get(c);
          if (frame && c.isConnected) drawScene(c, frame.state, frame.time);
        }
      });
    };
    image.onerror = () => { entry.failed = true; };
    image.src = new URL(name, ROOT).href;
  }
  const entry = A.get(name);
  if (!entry.ready && !entry.failed) dirtyCanvases.add(canvas);
  return entry.ready ? entry.image : null;
}

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, Number.isFinite(+v) ? +v : lo));
const mod = (v, n) => ((v % n) + n) % n;
const noise = (n) => mod(Math.sin(n * 12.9898 + 7.28) * 43758.5453, 1);
function rect(c, x, y, w, h, fill) {
  c.fillStyle = fill;
  c.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}
function poly(c, vertices, fill) {
  c.fillStyle = fill; c.beginPath();
  vertices.forEach(([x,y],i) => i ? c.lineTo(Math.round(x), Math.round(y)) : c.moveTo(Math.round(x),Math.round(y)));
  c.closePath(); c.fill();
}
function stroke(c, vertices, color, width = 1) {
  c.strokeStyle = color; c.lineWidth = width; c.beginPath();
  vertices.forEach(([x,y],i) => i ? c.lineTo(Math.round(x)+.5, Math.round(y)+.5) : c.moveTo(Math.round(x)+.5,Math.round(y)+.5));
  c.stroke();
}
function text(c,x,y,s,size=8,color='#f8e9bb',align='left') {
  c.fillStyle=color; c.font='600 '+size+'px '+cn; c.textAlign=align; c.fillText(s,Math.round(x),Math.round(y)); c.textAlign='left';
}
function blend(a,b,t) {
  const col = [1,3,5].map(i => {
    const z=parseInt(a.slice(i,i+2),16), k=parseInt(b.slice(i,i+2),16);
    return Math.round(z+(k-z)*t);
  });
  return '#'+col.map(value=>value.toString(16).padStart(2,'0')).join('');
}
function shade(c,x,y,w,h,color,alpha) {
  c.save(); c.globalAlpha=alpha; rect(c,x,y,w,h,color); c.restore();
}
function disk(c,x,y,r,color) {
  for(let dy=-r;dy<=r;dy++){
    const half=Math.floor(Math.sqrt(r*r-dy*dy)); rect(c,x-half,y+dy,half*2+1,1,color);
  }
}
function tree(c,x,y,k=1,dark=false) {
  c.save(); c.translate(Math.round(x),Math.round(y)); c.scale(k,k);
  rect(c,12,21,4,24,dark?'#564d49':'#80705c');
  poly(c,[[2,9],[9,9],[9,3],[17,3],[17,0],[25,0],[25,5],[31,5],[31,13],[34,13],[34,20],[30,20],[30,25],[19,25],[19,30],[10,30],[10,25],[2,25],[-2,21],[-2,14],[2,14]],dark?'#3d615f':'#60866c');
  poly(c,[[1,14],[5,14],[5,8],[11,8],[11,5],[22,5],[22,2],[25,2],[25,8],[20,8],[20,11],[11,11],[11,16],[5,16],[5,20],[0,20]],dark?'#617767':'#95a47a');
  rect(c,16,13,6,2,dark?'#71826b':'#a9b082');rect(c,21,10,4,2,dark?'#687d6c':'#98a77d');rect(c,10,21,6,2,dark?'#496a61':'#75926f');
  c.restore();
}
function trackStand(c,x,y,scale) {
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  rect(c,-32,-29,63,3,'#6a7666');rect(c,-30,-28,4,27,'#8d8a71');rect(c,27,-28,3,27,'#8d8a71');
  poly(c,[[-36,-29],[-29,-38],[25,-38],[36,-29]],'#b97854');
  for(let i=0;i<6;i++)rect(c,-28+i*10,-38,5,9,'#dba873');
  rect(c,-30,-23,57,11,'#667d68');text(c,-1,-15,'站后练习场',7,'#ead9aa','center');
  rect(c,-22,-7,42,3,'#8d7059');rect(c,-20,-4,2,4,'#786c56');rect(c,16,-4,2,4,'#786c56');
  rect(c,-15,-12,5,5,'#d8d4aa');rect(c,-14,-11,3,3,'#8fbbb0');
  c.restore();
}
function rearScooter(c,x,y,scale,s,t,practice){
  const a=teams[s.theme]||teams.yellow,edge='#364e50',shine='#c0c8a8';
  const warm=s.theme==='red'?'#e58a70':s.theme==='orange'?'#fac185':'#f4d67a';
  const bounce=(s.speed||0)>.42?Math.round(Math.sin(t*13)*.52):0;
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  const r=(x,y,w,h,col)=>rect(c,x,y,w,h,col),p=(points,color)=>poly(c,points,color);
  r(-16,-2,33,3,'#7d897a');
  p([[-6,-21],[6,-21],[7,-17],[7,-5],[4,0],[-4,0],[-7,-4],[-7,-17]],'#303e43');
  r(-3,-18,5,16,'#526363');for(let j=0;j<3;j++)r(-3+j%2,-13+j*4,4,1,'#748178');
  c.translate(0,bounce);
  // Mirrors are anchored to the handlebars. The rider's knees remain on
  // either side of the step-through body, with both feet on its platforms.
  stroke(c,[[-16,-36],[-19,-46],[-23,-48]],edge,1.5);
  stroke(c,[[16,-36],[19,-46],[23,-48]],edge,1.5);
  r(-27,-50,7,4,edge);r(-26,-49,4,1,shine);r(21,-50,7,4,edge);r(23,-49,4,1,shine);
  stroke(c,[[-20,-36],[-12,-33],[12,-33],[20,-36]],edge,2.2);
  p([[-10,-36],[11,-36],[15,-25],[13,-16],[7,-13],[-7,-13],[-15,-18]],'#607e75');
  r(-13,-16,27,3,'#4c675f');r(-6,-16,12,2,'#9cb6a2');
  p([[-10,-35],[-13,-29],[-13,-17],[-9,-17],[-7,-29],[8,-29],[10,-17],[14,-17],[14,-29],[10,-35]],'#485d62');
  r(-15,-19,8,3,'#385052');r(8,-19,8,3,'#385052');
  p([[-9,-48],[-6,-51],[6,-51],[10,-48],[13,-44],[12,-31],[-12,-31],[-13,-43]],edge);
  p([[-9,-47],[-4,-50],[6,-50],[10,-46],[10,-33],[-10,-33]],a);
  r(-8,-45,2,7,warm);r(-8,-35,17,2,'#acaa81');
  p([[-10,-46],[-14,-44],[-16,-39],[-20,-38],[-19,-35],[-13,-36],[-9,-41]],a);
  p([[10,-46],[14,-44],[16,-40],[20,-38],[19,-35],[13,-37],[9,-41]],a);
  r(-20,-38,3,3,'#a37559');r(18,-38,3,3,'#a37559');
  r(-5,-52,10,4,'#6f6557');
  p([[-8,-53],[-8,-59],[-6,-63],[-3,-65],[3,-65],[7,-63],[9,-60],[9,-54],[6,-51],[-5,-51]],edge);
  p([[-7,-55],[-7,-59],[-4,-63],[4,-63],[7,-60],[7,-55]],a);
  r(-4,-62,7,1,warm);r(-7,-54,15,2,'#778478');r(-5,-52,10,1,'#5d655d');
  p([[-15,-31],[-12,-34],[13,-34],[16,-31],[16,-17],[13,-14],[-13,-14],[-15,-17]],edge);
  r(-14,-30,29,14,a);r(-12,-32,25,2,warm);r(-14,-29,28,2,'#72755f');
  r(-12,-27,2,9,warm);r(12,-27,2,10,'#85866a');r(-5,-24,10,2,'#ffdfa2');
  r(-13,-16,26,2,'#526a63');r(-9,-13,18,2,'#98a596');r(-5,-13,9,2,'#c67860');
  r(-6,-10,12,5,'#455653');r(-4,-9,8,2,'#dfcf9f');
  if(practice){r(-14,-41,4,4,'#d6dcb8');r(-14,-39,3,2,'#8cb8b0');}
  c.restore();
}
function npc(c,x,ground,uniform,phase=0,scale=1,hat=false) {
  c.save();c.translate(Math.round(x),Math.round(ground));c.scale(scale,scale);
  const bob=phase?Math.round(Math.sin(phase*2)*.6):0;
  const stride=phase?Math.round(Math.sin(phase)*2):0;
  rect(c,-1,-2,10,2,'#65746b');
  rect(c,1,-9+bob,3,7,'#384b57');rect(c,5,-9+bob,3,6,'#495a60');
  rect(c,1+stride,-3,4,2,'#31444d');rect(c,5-stride,-3,5,2,'#34464d');
  rect(c,0,-18+bob,8,10,uniform);rect(c,-1,-17+bob,2,7,uniform);
  rect(c,7,-16+bob,2,5,uniform);rect(c,-1,-11+bob,2,3,'#bc896d');rect(c,7,-12+bob,2,3,'#cd9b79');
  rect(c,2,-25+bob,5,7,'#d09c7b');rect(c,2,-19+bob,4,2,'#be8a6b');rect(c,1,-26+bob,6,3,hat?uniform:'#51474b');
  rect(c,hat?0:1,-24+bob,hat?9:2,2,hat?'#695c48':'#51474b');rect(c,6,-22+bob,2,1,'#705550');
  c.restore();
}
function ambience(c,w,h,t,rain=false,night=false) {
  if(!rain){
    for(let i=0;i<(night?7:4);i++){
      const x=mod(i*w*.283+t*(i%2?2.4:3.1),w+22)-11;
      const y=h*(.09+noise(i+5)*.16)+Math.sin(t*.8+i*.6)*2;
      if(night)rect(c,x,y,1,1,i%2?'#efd390':'#f0e2b2');
      else {const flap=Math.sin(t*4+i)>0?1:-1;stroke(c,[[x-3,y-flap],[x,y+1],[x+3,y-flap]],'#718382',1);}
    }
    return;
  }
  for(let i=0;i<Math.min(72,w/5);i++){
    const x=mod(noise(i+17)*w-t*15,w), y=mod(noise(i+421)*(h+23)+t*(54+(i%5)*11),h+12)-6;
    stroke(c,[[x,y],[x-2,y+5]],i%3===0?'#bfcec2':'#a4b9b2');
  }
}
function screenWorld(c,w,h,t,state,canvas) {
  const img=file('riverside.png',canvas);
  const mobile=w/h<1.04;
  const scale=mobile?Math.max(w/345,h/405):Math.max(w/560,h/320);
  const iw=560*scale, ih=320*scale;
  const left=mobile?-(iw-w)*.77:(w-iw)*.58, top=mobile?h-ih:(h-ih)*.58;
  rect(c,0,0,w,h,'#485363');
  if(top>0){
    for(let y=0;y<top;y+=3)rect(c,0,y,w,3,blend('#384a60','#526176',y/top));
    for(let i=0;i<16;i++)if(i%3!==0)rect(c,noise(i+2)*w,noise(i+87)*top,1,1,i%2?'#79868b':'#9b9d98');
  }
  if(img)c.drawImage(img,Math.round(left),Math.round(top),Math.ceil(iw),Math.ceil(ih));
  else { sky(c,w,h,.54,0,true); }
  c.save();c.translate(Math.round(left),Math.round(top));c.scale(scale,scale);
  // Reflections, steam from the restaurant and a visitor beneath its awning.
  for(let i=0;i<13;i++){
    const x=mod(7+i*21+t*(i%2?1:-.7),206), y=169+(i*11)%28;
    rect(c,x,y,4+i%6,1,Math.sin(t*1.15+i)>0?'#a0a492':'#71868a');
  }
  steam(c,363,201,t,1.1,'#e9d2a5');
  steam(c,423,194,t+.8,.8,'#e1c8a1');
  const bx=372+Math.sin(t*.2)*.4;
  bike(c,canvas,bx,255,.7,state.theme||'yellow',true);
  const passer=mod(t*2.1,355)-45; if(passer<296)npc(c,passer,247-passer*.13,'#8d7264',t*1.8,.87);
  c.restore();
  ambience(c,w,h,t,false,true);
}
function steam(c,x,y,time,scale=1,col='#e9e4ca') {
  c.save();c.translate(x,y);c.scale(scale,scale);
  for(let i=0;i<3;i++){const f=mod(time*.45+i*.36,1), xx=Math.sin(time*.8+i*2+f*7)*2.5;
    c.globalAlpha=(1-f)*.72;stroke(c,[[xx-1,-f*14],[xx+1,-f*14-2],[xx+1,-f*14-4],[xx+3,-f*14-6]],col,1);}
  c.restore();
}
function bike(c,canvas,x,ground,scale,team,occupied) {
  const image=file('scooter-'+(teams[team]?team:'yellow')+(occupied?'-r':'')+'.png',canvas);
  const bw=Math.round(110*scale),bh=Math.round(86*scale);
  if(image)c.drawImage(image,Math.round(x),Math.round(ground-bh+2*scale),bw,bh);
  else {rect(c,x+3*scale,ground-14*scale,54*scale,5*scale,'#557879');disk(c,x+11*scale,ground-5*scale,4,'#30454b');disk(c,x+50*scale,ground-5*scale,4,'#30454b');}
}
function sky(c,w,h,horizon,scroll,night,solar) {
  const line=Math.ceil(h*horizon),n=solar?.night??Number(night),warm=solar?.dusk??0;
  const top=blend('#8dbcc8','#243454',n),rim=blend(blend('#e4dfbc','#e8ad93',warm),'#657389',n);
  const grad=c.createLinearGradient(0,0,0,line);grad.addColorStop(0,top);grad.addColorStop(1,rim);
  c.fillStyle=grad;c.fillRect(0,0,w,line);
  if(solar&&!solar.overcast&&solar.altitude>-.5){
   const x=w*(.50+.33*solar.east),y=line*(.98-.88*Math.max(0,solar.up));const r=Math.max(4,line*.057);
   const halo=c.createRadialGradient(x,y,0,x,y,r*4);halo.addColorStop(0,'rgba(255,223,158,.64)');halo.addColorStop(1,'rgba(255,219,158,0)');c.fillStyle=halo;c.fillRect(x-r*4,y-r*4,r*8,r*8);
   disk(c,x,y,r,'#fff1c2');
  }else if(n>.65&&!(solar?.overcast)){
   const x=w*(.50-(solar?.east??-.65)*.28),y=line*(.91-Math.max(0,-(solar?.up??-.75))*.69);
   disk(c,x,y,Math.max(3,line*.043),'#e9e5d2');
   for(let j=0;j<15;j++)rect(c,noise(j+4)*w,noise(j+42)*line*.56,1,1,'rgba(239,235,209,'+(n*.65)+')');
  }else if(!solar)disk(c,w*.75,line*.43,Math.max(7,Math.round(line*.105)),'#ffe2a9');
  for(let i=-1;i<w/50+2;i++){
    const xx=i*53-mod(scroll*.035,53), yy=line*(.19+noise(i+13)*.25);
    rect(c,xx,yy,20+i%5,2,night?'#bc938b':'#e7d7b6');rect(c,xx+5,yy-2,8,2,night?'#b08c87':'#dfd5b9');
  }
  for(const [distance,palette] of [[.09,night?'#817a87':'#b0c4b8'],[.17,night?'#636c7c':'#8ca9ac']]){
    const step=22;const first=Math.floor(scroll*distance/step);
    for(let n=-1;n<Math.ceil(w/step)+2;n++){
      const j=n+first,xx=n*step-mod(scroll*distance,step), bh=12+Math.round(noise(j+distance*337)*line*.32);
      rect(c,xx,line-bh,22,bh,palette);rect(c,xx+3,line-bh-2,12,2,palette);
      for(let k=0;k<5;k++){const yy=line-bh+5+k*6;if(yy<line-3&&noise(j*23+k)>.3)rect(c,xx+6+((j+k)%3)*3,yy,3,2,night?'#b89780':'#c5d0b5');}
    }
  }
}

const districtNames={
 hospital:['住院楼','门诊药房','门卫室','健康路'],station:['配送站','车棚','夜班食堂','派送站'],
 park:['河畔茶摊','报刊亭','小公园','临河书屋'],mall:['佳禾商场','办公楼','取餐口','咖啡'],
 repair:['老周修车','配件铺','家常面','修车行'],home:['春和里','社区门岗','老街面馆','居民楼'],
 kitchen:['桥头面馆','家常小菜','粮油铺','菜市场'],street:['桥头面馆','日杂店','修车铺','老街书屋'],
};
function districtKey(name=''){
  const s=String(name);
  if (/医院|hospital/.test(s))return 'hospital';
  if (/商|mall|plaza/.test(s))return 'mall';
  if (/修|repair/.test(s))return 'repair';
  if (/站|station|depot/.test(s))return 'station';
  if (/公园|park|河/.test(s))return 'park';
  if (/住宅|家里|home|house|residen/.test(s))return 'home';
  if (/厨|面|饭|kitchen|restaurant|shop/.test(s))return 'kitchen';
  return 'street';
}
const blocks=new Map();
function facade(n,key,night) {
  const idx=mod(n,8), id=key+'|'+night+'|'+idx;
  if(blocks.has(id))return blocks.get(id);
  const v=document.createElement('canvas');v.width=94;v.height=106;
  const c=v.getContext('2d');c.imageSmoothingEnabled=false;
  const y=10+Math.floor(noise(idx*4+7)*17), wall=['#ceaa89','#bdac95','#c3b79b','#bca092'][idx%4];
  rect(c,4,y,84,99-y,wall);rect(c,84,y+3,7,99-y,'#988a79');rect(c,2,y-2,88,3,'#80796f');
  rect(c,4,y+2,80,1,'#e0c5a1');rect(c,8,y-6,26,4,'#a79b82');
  if(idx%3===1){rect(c,59,y-11,12,9,'#a69a88');rect(c,58,y-11,14,2,'#d0b59a');}
  for(let row=0;row<2;row++)for(let col=0;col<4;col++){
    const x=9+col*19,yy=y+7+row*14;rect(c,x,yy,13,10,'#716f65');rect(c,x+1,yy+1,11,8,night&&((row+col+idx)%4===1)?'#e0ac73':'#93a59a');
    rect(c,x+3,yy+1,2,7,'#b7b9a0');rect(c,x+6,yy+1,1,8,'#727e73');rect(c,x-1,yy+10,15,1,'#897d68');
  }
  rect(c,5,57,81,15,'#746553');
  const aw=['#aa6252','#728d74','#8d795e','#648781'][idx%4]; rect(c,7,58,77,11,aw);
  text(c,46,66,districtNames[key][idx%4],8,'#fff0cd','center');
  rect(c,3,72,85,4,'#8c7159');
  for(let i=3;i<87;i+=6){rect(c,i,71,4,4,idx%2?'#a9ac83':'#d6a27c');}
  rect(c,7,77,77,23,'#626d60');for(let i=10;i<81;i+=18){
    rect(c,i,78,14,20,night?'#d3a577':'#acb5a0');rect(c,i+2,81,5,12,night?'#ebc58c':'#bdc5a9');
    rect(c,i,91,15,1,'#82816a');rect(c,i+8,86,4,4,'#a69375');
  }
  rect(c,3,100,85,2,'#987e68');rect(c,1,102,89,2,'#b39c7c');
  if(idx%2===0){rect(c,71,y+30,12,6,'#aab1a0');for(let j=0;j<3;j++)rect(c,73,y+31+j*2,7,1,'#818b80');}
  if(key==='hospital'&&idx%4===0){rect(c,12,59,6,7,'#f5e4d0');rect(c,14,60,2,5,'#ae5e57');rect(c,13,61,4,2,'#ae5e57');}
  blocks.set(id,v);return v;
}
function street(c,w,h,s,t,canvas,scroll,clearY) {
  const key=districtKey(s.district), night=!!s.night;
  sky(c,w,h,.50,scroll,night);
  const offset=Math.max(0,h*.858-clearY);
  const ground=h*.69-offset, sz=clamp(h/235,.85,1.5), space=90*sz;
  const first=Math.floor(scroll/space), left=-mod(scroll,space);
  for(let i=-1;i<w/space+2;i++){const j=i+first,x=left+i*space;
    c.drawImage(facade(j,key,night),Math.round(x),Math.round(ground-104*sz),Math.ceil(94*sz),Math.ceil(106*sz));
    if(mod(j,3)===1)npc(c,x+69*sz,ground+3*sz,mod(j,2)?'#b6846e':'#849b94',t+noise(j),sz*.62);
  }
  rect(c,0,ground+4,w,h-ground,'#abae9e');rect(c,0,ground+4,w,5*sz,'#cebea0');rect(c,0,ground+9*sz,w,2*sz,'#859285');
  const road=h*.864-offset;
  for(let i=-1;i<w/(60*sz)+2;i++){const x=i*60*sz-mod(scroll*1.25,60*sz);rect(c,x,road+5*sz,26*sz,1.5*sz,'#dad6ba');}
  for(let i=-1;i<w/(122*sz)+2;i++){const x=i*122*sz-mod(scroll*1.02,122*sz);
    tree(c,x+5,ground-32*sz,.87*sz,night); if(mod(i+first,3)===0){rect(c,x+43,ground-14*sz,2*sz,18*sz,'#756f5d');rect(c,x+39,ground-20*sz,10*sz,8*sz,'#a59c7f');}
  }
  for(let i=0;i<4;i++)npc(c,mod(i*125+t*(i%2?2:-1.3)-scroll*.98,w+40)-10,ground+7*sz,i%2?'#8f7b84':'#667f89',t*(i%2?2:1.5)+i,.68*sz);
  const scale=clamp(h/220,.72,1.55);const x=w*.46-48*scale+(s.steer||0)*6;
  rect(c,x+8*scale,road-1,93*scale,3*scale,'#809083');
  bike(c,canvas,x,road+Math.sin(scroll*.16)*(s.speed||0)*.6,scale,s.theme,true);
  rect(c,0,h*.96,w,2,'#83957d');rect(c,0,h*.96+2,w,h*.04,'#b7ae96');
  if(night)shade(c,0,0,w,h,'#3d4362',.14);
  ambience(c,w,h,t,s.weather==='rain',night);
}

function road(c,w,h,s,t,canvas,practice,clearY) {
  const progress=clamp(s.progress??0,0,1), lane=clamp(s.lane??s.steer??0,-1,1);
  const scroll=progress*16;
  const skyline=h*.34, bottom=Math.min(h*.99,clearY);
  const sun=daylight(s.minute??720,s.weather);
  sky(c,w,h,.36,scroll*45,sun.night>.5,sun);
  const bend=Number.isFinite(s.sceneInfo?.curve)?clamp(s.sceneInfo.curve,-1,1):Math.sin(progress*Math.PI*3+.27)*.72;
  const roadY=z=>skyline+(bottom-skyline)*z*z;
  const half=z=>w*(.035+.47*z*z);
  const center=z=>w*.5+Math.sin((1-z)*Math.PI*.72)*bend*w*.21
    -(s.view==='first'?lane*w*.40*z*z:0);
  rect(c,0,skyline,w,h-skyline,practice?'#a9ad8b':'#b1b28d');
  // The near end of the measured course is aligned with the visible wheel;
  // extrapolate the asphalt closer to the camera under the controls.
  const bands=Math.max(54,Math.ceil(54*Math.sqrt((h-skyline)/(bottom-skyline))));
  for(let i=0;i<bands;i++){
    const z=i/54, zz=(i+1)/54, top=roadY(z), bot=roadY(zz)+1;
    const x=center(z),xx=center(zz),a=half(z),b=half(zz);
    const band=Math.floor((1/(z+.075)+progress*110)*1.55)%2;
    const curb=s.duel?(band?'#ce8267':'#ebdfbf'):(band?'#ede0b7':'#a8997d');
    poly(c,[[x-a*1.07,top],[x+a*1.07,top],[xx+b*1.07,bot],[xx-b*1.07,bot]],curb);
    poly(c,[[x-a,top],[x+a,top],[xx+b,bot],[xx-b,bot]],s.duel?(band?'#777e7d':'#7a817f'):(band?'#9b9f92':'#999d90'));
  }
  const key=districtKey(practice?'公园':s.district);
  const fixedRoadObjects=[];
  for(let j=0;j<15;j++){
    const z=mod((j*.071+progress*2.7),1); if(z<.1)continue;
    fixedRoadObjects.push({z,side:j%2?-1:1,j});
  }
  fixedRoadObjects.sort((a,b)=>a.z-b.z);
  if(practice){
    const horizonY=skyline+h*.06;
    for(let i=0;i<20;i++){
      const p=i*w/19,yy=horizonY+Math.cos(i*.42)*2;
      rect(c,p,yy-6,2,7,'#80977d');
      if(i<19)stroke(c,[[p,yy-4],[p+w/19, horizonY+Math.cos((i+1)*.42)*2-4]],'#a3b394',1);
    }
  }
  for(const item of fixedRoadObjects){
    const z=item.z, side=item.side, edge=center(z)+side*half(z)*1.17, yy=roadY(z);
    const sc=.12+z*1.12;
    if(!practice&&item.j%3!==0){
      c.drawImage(facade(item.j,key,false),Math.round(edge-(side<0?89:1)*sc),Math.round(yy-100*sc),Math.ceil(91*sc),Math.ceil(101*sc));
    } else if(practice&&item.j%7===0)trackStand(c,edge+side*21*sc,yy,sc*.91);
    else tree(c,edge-15*sc,yy-43*sc,sc*.93,false);
  }
  if(s.duel){
    // Marshals' boards, the lap gantry and the rail all touch the same projected road.
    for(const side of [-1,1])for(let j=1;j<=20;j++){
      const z=j/21,last=(j-1)/21,x=center(z)+side*half(z)*1.18,xx=center(last)+side*half(last)*1.18;
      const base=roadY(z),prev=roadY(last),hh=2+z*z*12,hp=2+last*last*12;
      rect(c,x,base-hh,1+z,hh,'#575f5b');
      poly(c,[[xx,prev-hp],[x,base-hh],[x,base-hh*.5],[xx,prev-hp*.5]],j%3?'#87978d':'#beb79e');
      stroke(c,[[xx,prev-hp],[x,base-hh]],'#d6ceb5',1+z);
    }
    for(const mark of [50,100,150]){
      const distance=mark/176-progress;if(distance<.015||distance>.53)continue;
      const z=1-distance/.53,xx=center(z)-half(z)*1.26,yy=roadY(z),k=.25+z*z;
      rect(c,xx,yy-19*k,2*k,19*k,'#485c58');rect(c,xx-19*k,yy-31*k,29*k,14*k,'#354d4a');
      rect(c,xx-19*k,yy-31*k,4*k,14*k,'#ddab65');text(c,xx-3*k,yy-20*k,String(mark),Math.max(5,10*k),'#fff0cb','center');
    }
    const distance=1-progress;
    if(distance<.64){
      const z=1-distance/.64,xx=center(z),yy=roadY(z),a=half(z)*1.09,hh=9+z*z*73,th=3+z*z*11;
      for(const side of [-1,1]){
        const u=xx+side*a;rect(c,u-1,yy-hh,2+z*4,hh,'#4e6863');
        stroke(c,[[u,yy-hh*.15],[u+side*7*z,yy-hh*.5],[u,yy-hh*.82]],'#acbaaa',1+z);
      }
      rect(c,xx-a,yy-hh-th,a*2,th,'#3d5a54');
      for(let j=0;j<14;j++)for(let k=0;k<2;k++)if((j+k)%2===0)rect(c,xx-a+j*a*2/14,yy-hh-th+k*th/2,a*2/14,Math.max(1,th/2),'#ece3c6');
    }
    if(s.countdown||s.seconds<1.2){
      const cx=w*.5,cy=skyline*.68;
      rect(c,cx-28,cy-9,56,18,'#334b47');rect(c,cx-28,cy-9,56,2,'#b3ba9f');
      for(let j=0;j<3;j++)disk(c,Math.round(cx-17+j*17),Math.round(cy),5,!s.countdown?'#a8db9a':j<4-s.countdown?'#eb9276':'#69756b');
    }
  }
  if(practice){
    const ob=s.sceneInfo?.obstacles;
    const obstacles=Array.isArray(ob) ? ob : Array.from({length:15},(_,i)=>({progress:(i+.6)/15,lane:i%2?.57:-.57,type:i===13?'stop':'cone'}));
    const sorted=obstacles.map(o=>({o,dist:Number(o.progress)-progress})).filter(a=>a.dist>=-.015&&a.dist<.45).sort((a,b)=>b.dist-a.dist);
    for(const {o,dist} of sorted){
      const z=1-clamp(dist/.45,0,1), yy=roadY(z),xx=center(z)+half(z)*clamp(o.lane??0,-1,1)*.82, sz=1+z*z*10;
      if(o.type==='finish'){
        for(let j=0;j<12;j++)for(let row=0;row<2;row++)rect(c,xx-half(z)+2*half(z)*j/12,yy+row*sz*.28,2*half(z)/12+1,Math.max(1,sz*.28),((j+row)%2)?'#f1e5c8':'#4c5c59');
        continue;
      }
      if(o.type==='stop'){
        const width=half(z)*.61,depth=sz*1.4, line=Math.max(1,sz*.21);
        stroke(c,[[xx-width*.8,yy-depth],[xx+width*.8,yy-depth],[xx+width,yy],[xx-width,yy],[xx-width*.8,yy-depth]],'#f8e3a2',line);
        if(z>.35)text(c,xx,yy-line*2,'停',Math.max(6,sz*.94),'#f7e2a6','center');
        continue;
      }
      if(o.type==='ease'){
        const pole=xx-sz*1.3;
        rect(c,pole,yy-sz*2.6,Math.max(1,sz*.2),sz*2.6,'#697868');
        poly(c,[[pole,yy-sz*4],[pole+sz,yy-sz*3],[pole,yy-sz*2],[pole-sz,yy-sz*3]],'#f2c973');
        stroke(c,[[pole+sz*.3,yy-sz*3.35],[pole-sz*.25,yy-sz*3],[pole+sz*.25,yy-sz*2.7]],'#695a46',Math.max(1,sz*.14));
        continue;
      }
      poly(c,[[xx,yy-sz*2],[xx+sz*.75,yy],[xx-sz*.75,yy]],'#b86749');
      rect(c,xx-sz*.28,yy-sz*.83,sz*.55,Math.max(1,sz*.33),'#eee2bf');rect(c,xx-sz,yy,sz*2,Math.max(1,sz*.24),'#795b4b');
      if(o.passSide&&z>.25){
        const sign=o.passSide==='left'?-1:1,arrow=xx+sign*sz*2.1;
        stroke(c,[[arrow-sign*sz*.55,yy-sz*.11],[arrow+sign*sz*.40,yy-sz*.11]],'#f3ddb0',Math.max(1,sz*.18));
        stroke(c,[[arrow,yy-sz*.44],[arrow+sign*sz*.47,yy-sz*.11],[arrow,yy+sz*.25]],'#f3ddb0',Math.max(1,sz*.18));
      }
      if(o.type==='gate'){const tx=center(z)-half(z)*clamp(o.lane??0,-1,1)*.82;rect(c,tx,yy-sz*2,sz*.5,sz*2,'#8f8466');}
    }
  } else {
    for(let k=0;k<9;k++){const z=mod(k/9+progress*1.6,1);if(z<.11)continue;const x=center(z),yy=roadY(z);rect(c,x,yy,Math.max(1,z*2),Math.max(1,z*7),'#e6d8b5');}
  }
  const controlX=w*.5+lane*w*.40;
  if(s.duel){
    for(let j=0;j<14;j++){const z=mod(j/14+progress*2.1,1);rect(c,center(z),roadY(z),Math.max(1,z*2),Math.max(1,z*5),'#eadab5');}
    const delta=s.peerProgress-progress;
    if(delta>=-.036&&delta<.5){
      const z=1-clamp(delta/.50,0,1),sc=clamp(h/286,.67,1.5)*(.16+z*z*.75);
      rearScooter(c,center(z)+half(z)*s.peerLane*.82,roadY(z),sc,{...s,theme:s.theme==='red'?'orange':'red',speed:s.peerDone?0:.7},t,true);
    }
  }
  if(s.view==='first'){
    const scale=clamp(h/230,.75,1.65);const yy=Math.min(h*.91,clearY-13*scale);const yaw=(s.steer||0)*6;
    c.save();c.translate(Math.round(w/2+yaw),Math.round(yy)); c.scale(scale,scale);
    stroke(c,[[-62,14],[-48,3],[-36,6],[-21,12],[20,12],[36,5],[50,5],[60,12]],'#374b4b',5);
    stroke(c,[[-59,12],[-47,3],[-34,7]],'#a1afa0',1.3);stroke(c,[[33,6],[50,4],[59,10]],'#b8bbaa',1);
    poly(c,[[-23,11],[22,10],[32,30],[-31,30]],'#698982');rect(c,-10,14,20,6,'#bdc09f');
    stroke(c,[[48,5],[53,-7],[60,-9]],'#364c4d',2);rect(c,58,-13,12,6,'#50675f');rect(c,60,-12,8,3,'#b3c5b5');
    if(practice){rect(c,-38,-3,12,12,'#d9dfca');rect(c,-37,2+Math.round(Math.abs(lane)*2),10,4,'#70a9ac');}
    c.restore();
  } else {
    rearScooter(c,controlX,Math.min(h*.90,clearY),clamp(h/179,.78,1.84),s,t,practice);
  }
  atmosphere(c,0,skyline,w,h-skyline,sun,.64);
  if(sun.night>.04){

    if(s.view==='first')poly(c,[[w*.43,bottom],[w*.57,bottom],[center(.57)+half(.57)*.5,roadY(.57)],[center(.57)-half(.57)*.5,roadY(.57)]],'rgba(251,228,163,.14)');
  }
  if(s.weather==='rain')ambience(c,w,h,t,true,sun.night>.5);
}
function themeScreen(c,w,h,s,t,canvas) {
  const names=['美困','逃宝闪购','东京外卖'], keys=['yellow','orange','red'];
  sky(c,w,h,.49,0,false);
  const narrow=w/h<1.1, space=w/3;
  const base=narrow?h*.62:h*.73,bh=Math.min(h*.43,w*.63);
  rect(c,0,h*.47,w,h*.53,'#aab99e');
  for(let j=-1;j<7;j++)tree(c,w*(j*.19)+2,base-bh*.86,.62+(j%3)*.1,false);
  rect(c,0,base,w,h-base,'#b4ad96');rect(c,0,base-2,w,5,'#879786');
  for(let i=0;i<12;i++)rect(c,(i+.4)*w/12,base+bh*.39,Math.max(2,w*.035),1,'#d8cdb0');
  keys.forEach((key,i)=>{
    const x=i*space+space*.055,bw=space*.89,y=base-bh;
    rect(c,x,y,bw,bh,'#9d9580');rect(c,x+2,y+2,bw-4,bh-4,'#c7b89c');
    rect(c,x-1,y-2,bw+3,3,'#84816d');rect(c,x+3,y-4,bw-6,2,'#b5ac91');
    rect(c,x+7,y+bh*.22,bw-14,bh*.76,'#718577');
    for(let j=0;j<3;j++){const dx=x+8+j*bw*.265;rect(c,dx,y+bh*.31,bw*.22,bh*.56,j===2?'#95a895':'#b7bda0');rect(c,dx+bw*.10,y+bh*.31,1,bh*.51,'#899788');}
    rect(c,x+4,y+4,bw-8,bh*.18,teams[key]);text(c,x+bw/2,y+bh*.14,names[i],clamp(space*.074,8,14),key==='red'?'#f9e4c6':'#38473d','center');
    const aw=y+bh*.23;rect(c,x+3,aw,bw-6,3,'#6b7e70');
    for(let j=0;j<8;j++)rect(c,x+3+j*(bw-5)/8,aw+2,(bw-6)/8-1,3,j%2?'#d4bc90':'#a0a68c');
    rect(c,x+bw*.71,y+bh*.49,bw*.10,bh*.14,'#d8d1af');
    rect(c,x+bw*.72,y+bh*.52,bw*.05,1,'#889782');rect(c,x+bw*.72,y+bh*.56,bw*.06,1,'#889782');
    const scale=Math.min(space/135,h/208),ground=base+bh*.13;
    rect(c,x+bw*.17,ground-1,bw*.64,2,'#9b9d86');bike(c,canvas,x+bw*.5-54*scale,ground,scale,key,true);
    if(key===s.theme){rect(c,x+bw*.22,ground+3,bw*.57,1,'#d1a050');}
  });
  ambience(c,w,h,t);
}
function repair(c,w,h,s,t,canvas) {
  const info=s.sceneInfo?.local??s.sceneInfo?.localState??s.sceneInfo??{};
  const checks=info.checks??[];
  sky(c,w,h,.56,0,false); const ground=h*.81;
  rect(c,0,h*.08,w,h*.72,'#bdb29b');rect(c,0,h*.58,w,h*.22,'#8e9b89');rect(c,0,ground,w,h-ground,'#ad9d85');
  rect(c,w*.06,h*.18,w*.21,h*.34,'#817b67');
  for(let i=0;i<7;i++){const x=w*.075+i*w*.024;rect(c,x,h*.22+(i%2)*3,2,17,'#b7bca8');rect(c,x-2,h*.22+(i%2)*3,6,3,'#c4c7b1');}
  rect(c,w*.35,h*.18,w*.33,h*.35,'#799485');rect(c,w*.36,h*.19,w*.31,h*.32,'#c7d5b9');rect(c,w*.51,h*.19,3,h*.32,'#8da18c');
  rect(c,w*.055,h*.59,w*.24,5,'#7f6b53');rect(c,w*.07,h*.59+4,3,h*.23,'#756851');rect(c,w*.26,h*.59+4,3,h*.23,'#756851');
  const sc=Math.min(w/212,h/123); bike(c,canvas,w*.25,ground+.5,sc,s.theme,false);
  npc(c,w*.68,ground,'#8d816f',Math.sin(t*1.1)*.7,sc*1.65);
  if(checks.includes(1)){
    c.save();c.globalAlpha=.42;
    poly(c,[[w*.25+sc*88,ground-sc*45],[w*.25+sc*133,ground-sc*50],[w*.25+sc*133,ground-sc*34]],'#ffe4a3');c.restore();
  }
  if(checks.includes(2)){
    rect(c,w*.25+sc*49,ground-sc*21,sc*11,sc*5,'#526358');
    for(let i=0;i<3;i++)rect(c,w*.25+sc*(50+i*3),ground-sc*20,2*sc,2*sc,'#e7ce82');
  }
  if(checks.includes(0))stroke(c,[[w*.25+sc*72,ground-sc*52],[w*.25+sc*77,ground-sc*49]],'#f3ca8e',sc);
  text(c,w*.74,h*.28,'修车铺',clamp(w/33,11,17),'#5f6757');
}
function journal(c,w,h,s,t,canvas) {
  screenWorld(c,w,h,t*.55,s,canvas);shade(c,0,0,w,h,'#322b35',.31);
  const x=w*.73,y=h*.68;rect(c,x-22,y-13,46,28,'#b4906e');rect(c,x-19,y-15,40,25,'#ded1ad');
  for(let i=0;i<4;i++)rect(c,x-14,y-10+i*5,17+(i%2)*6,1,'#ab9c7d');
}
function sizing(canvas,sharp=false) {
  const bounds=canvas.getBoundingClientRect();
  const cw=Math.max(1,bounds.width||canvas.clientWidth||canvas.width||600),ch=Math.max(1,bounds.height||canvas.clientHeight||canvas.height||320);
  const pixels=sharp?Math.min(1.7,globalThis.devicePixelRatio||1):Math.min(1,Math.min(740/cw,450/ch));
  const w=Math.max(1,Math.round(cw*pixels)),h=Math.max(1,Math.round(ch*pixels));
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}
  return {w,h};
}
export function drawScene(canvas,state={},time=0) {
  if(!canvas||typeof canvas.getContext!=='function')return;
  const { w,h }=sizing(canvas,state.screen==="event"&&encounterPlate(state.id));
  const c=canvas.getContext('2d',{alpha:false});if(!c)return;
  const t=Number.isFinite(time)?time:0;
  lastFrame.set(canvas,{state,time:t});c.imageSmoothingEnabled=false;
  const id=String(state.id||''), screen=state.screen||'street';
  let safeGround=h*.98;
  const dock=canvas.ownerDocument?.getElementById('dock');
  if((screen==='street'||id==='D02')&&dock&&!dock.hidden){
    const top=canvas.getBoundingClientRect(), sheet=dock.getBoundingClientRect();
    if(top.height>0&&sheet.height>0)safeGround=clamp((sheet.top-top.top)/top.height*h-3,h*.43,h*.98);
  }
  const old=metrics.get(canvas)||{t,travel:0,location:''},dt=clamp(t-old.t,0,.10);
  old.t=t;
  const location=screen+'|'+id+'|'+state.district;
  if(old.location!==location){old.travel=0;old.location=location;}
  old.travel+=dt*clamp(state.speed??0,0,1)*41;
  metrics.set(canvas,old);
  const scroll=old.travel+clamp(state.progress??0,0,1)*330;
  const env={c,w,h,s:state,t,canvas,file:(f)=>file(f,canvas),rect,poly,stroke,text,shade,steam,npc,bike,tree,clamp,mod,noise,disk,teams,ambience,sky};
  if(screen==='title')screenWorld(c,w,h,t,state,canvas);
  else if(screen==='theme'||id==='T00')themeScreen(c,w,h,state,t,canvas);
  else if(screen==='journal')journal(c,w,h,state,t,canvas);
  else if(id==='B03')road(c,w,h,state,t,canvas,true,safeGround);
  else if(screen==='event'&&id==='D01'){
    c.save();
    if(state.view==='first'){c.translate(Math.round(-w*.12),Math.round(-h*.10));c.scale(1.23,1.23);}
    repair(c,w,h,state,t,canvas);c.restore();
  }
  else if(screen==='event'&&id==='D02'){
    const info=state.sceneInfo?.local??state.sceneInfo?.localState??state.sceneInfo??{};
    const stage=Number(info.stage??state.stage??0);
    road(c,w,h,{...state,progress:.38,speed:0},t,canvas,false,safeGround);
    rect(c,w*.64,h*.18,3,h*.30,'#60726c');rect(c,w*.48,h*.18,w*.16,3,'#64776f');rect(c,w*.47,h*.185,13,32,'#344943');
    for(let i=0;i<3;i++)disk(c,w*.47+6,h*.185+6+i*9,3,stage===0&&i===0?'#fc866b':stage>0&&i===2?'#a8dc89':'#58695d');
    for(let i=0;i<8;i++)poly(c,[[w*(.29+i*.05),h*.58],[w*(.315+i*.05),h*.58],[w*(.299+i*.055),h*.64],[w*(.266+i*.055),h*.64]],'#d9d8bc');
    rect(c,w*.17,h*.72,w*.65,2,'#f0dfb5');
    if(stage===1){
      const px=w*(.28+mod(t*.055,1)*.43),g=h*.615;
      npc(c,px,g,'#917a71',t*2.3,.86);
      stroke(c,[[px+7,g-11],[px+15,g-8],[px+21,g-2]],'#566e60',1);
      rect(c,px+12,g-8,10,5,'#ac977c');disk(c,px+13,g,2,'#52645a');disk(c,px+22,g,2,'#52645a');
    }
  }
  else if(screen==='event'&&encounterPlate(id)){drawEncounter(env,id);atmosphere(c,0,0,w,h,daylight(state.minute??720,state.weather),.46);}
  else if(state.view==='first')road(c,w,h,state,t,canvas,false,safeGround);
  else street(c,w,h,state,t,canvas,scroll,safeGround);
}
