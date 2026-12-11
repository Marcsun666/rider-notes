import {winterTree} from './winter.js';
import {themes} from './city.js';
import {riderImage} from './streets.js';
const cover=new Image();cover.src='/art/riverside.png';
function type(c,label,x,y,max,size,color){
 c.fillStyle=color;c.font='600 '+size+'px Fusion,"PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y,max);
}
export function frontage(canvas,mode,theme,t,winter=false){
 const {width:w,height:h}=canvas.getBoundingClientRect(),ratio=Math.min(2,devicePixelRatio||1);
 if(!w||!h)return;
 if(canvas.width!==Math.round(w*ratio)||canvas.height!==Math.round(h*ratio)){canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio);}
 const c=canvas.getContext('2d');c.setTransform(ratio,0,0,ratio,0,0);
 if(mode==='title'){
  const narrow=w/h<.95,scale=narrow?Math.max(w/335,h/395):Math.max(w/560,h/320);
  const iw=560*scale,ih=320*scale,left=narrow?-(iw-w)*.81:(w-iw)*.58,top=narrow?h-ih:(h-ih)*.55;
  const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#293f50');sky.addColorStop(.45,'#536176');sky.addColorStop(1,'#354759');
  c.fillStyle=sky;c.fillRect(0,0,w,h);c.save();c.translate(left,top);c.scale(scale,scale);c.imageSmoothingEnabled=false;
  if(cover.complete&&cover.naturalWidth)c.drawImage(cover,0,0);
  c.save();c.translate(393.5,154.8);c.transform(1,-.085,0,1,0,0);
  type(c,'桥头面馆',0,.9,108,15,'#66402f');c.restore();
  for(let i=0;i<12;i++){c.fillStyle=i%3?'#a9a999':'#8c9c98';c.fillRect((t*(i%2?1.1:-.6)+400+i*23)%203,170+i*2,4+i%5,.85);}
  for(const [x,y] of [[364,201],[425,194]])for(let i=0;i<4;i++){
   let z=(i*3+t*3.3)%14;c.globalAlpha=(1-z/15)*.60;c.fillStyle='#f1dfbb';c.fillRect(x+Math.sin(z*.4)*1.6,y-z,2,2);
  }
  c.globalAlpha=1;if(winter)winterTree(c,456,220,.78,t,.8);const bike=riderImage(theme,true);
  if(bike.complete&&bike.naturalWidth)c.drawImage(bike,370,210+Math.sin(t)*.22,62,49);
  c.restore();return;
 }
 const mobile=w<680, base=h*(mobile?.61:.66), count=mobile?1:3, sw=w/count, scale=Math.min(sw/224,h/(mobile?450:490),1.75);
 const sky=c.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#99b5b6');sky.addColorStop(.52,'#e8c8a0');sky.addColorStop(1,'#c1b298');
 c.fillStyle=sky;c.fillRect(0,0,w,h);
 for(let i=0;i<w/38+1;i++){const height=27+(i*41)%80;c.fillStyle=i%3?'#a8aaa2':'#afb0a4';c.fillRect(i*40,base-height-48,38,height+52);}
 c.fillStyle='#b7b9a7';c.fillRect(0,base-29,w,h-base+29);c.fillStyle='#879390';c.fillRect(0,base+40*scale,w,h);c.fillStyle='#d7c9ac';c.fillRect(0,base+43*scale,w,3*scale);
 const keys=mobile?[theme]:Object.keys(themes);
 keys.forEach((key,i)=>{
  const center=sw*(i+.5),selected=key===theme,p=themes[key];
  c.save();c.translate(center,base);c.scale(scale,scale);
  c.fillStyle='rgba(73,72,83,.22)';c.beginPath();c.moveTo(-92,0);c.lineTo(94,0);c.lineTo(122,22);c.lineTo(-60,22);c.fill();
  c.fillStyle='#887f79';c.fillRect(-95,-133,190,134);c.fillStyle='#dbbea0';c.fillRect(-91,-129,182,127);
  c.fillStyle='#f0d6ad';c.fillRect(-97,-137,194,5);c.fillStyle='#8d928a';c.fillRect(-90,-128,180,3);
  c.fillStyle=p.color;c.fillRect(-86,-117,172,34);type(c,p.name+' · '+p.station,0,-99,162,17,'#343e39');
  c.fillStyle='#6f817c';c.fillRect(-79,-73,158,70);c.fillStyle='#a8b7a7';c.fillRect(-74,-67,83,47);c.fillStyle='#c6c9ae';c.fillRect(-71,-64,36,19);
  c.fillStyle='#697774';c.fillRect(-34,-65,3,45);c.fillStyle='#9aa99b';c.fillRect(17,-70,53,67);c.fillStyle='#d1c4a3';c.fillRect(63,-34,3,10);
  for(let j=0;j<12;j++){c.fillStyle=j%2?'#eee2c2':p.color;c.fillRect(-89+j*15,-82,15,10);}
  c.fillStyle='#b79e84';c.fillRect(-91,-2,182,4);c.fillStyle='#c8b69b';c.fillRect(-95,2,190,4);
  const im=riderImage(key,true);c.imageSmoothingEnabled=false;if(im.complete&&im.naturalWidth)c.drawImage(im,-41,-37+Math.sin(t*1.6+i)*.45,84,66);
  if(!selected){c.fillStyle='rgba(87,83,78,.13)';c.fillRect(-97,-137,194,142);}
  c.restore();
 });
}
