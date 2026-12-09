import {drawPearl} from './pearl.js';
import {onPlot} from './parcels.js';
import {glow} from './illumination.js';
const palettes=[
 ['#e6c5a9','#b38f88','#f1d8bb','#667e73'],['#dab8a7','#b18e92','#edceba','#986052'],
 ['#eaca9f','#b4a08e','#f1ddba','#547c72'],['#c9cfb6','#92a29a','#e3e2c2','#b0765b'],
 ['#c9c6cd','#9597a2','#e3dcd5','#696f87'],['#ddb19c','#ae8884','#f0cbb1','#8e5a55']
];
function poly(c,pts,fill){c.fillStyle=fill;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fill();}
function line(c,pts,color,width){c.strokeStyle=color;c.lineWidth=width;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();}
const rect=(x,y,w,d)=>[[x,y],[x+w,y],[x+w,y+d],[x,y+d]];
const cache=new Map(),plans=new WeakMap();
export function plan(p){
 if(plans.has(p))return plans.get(p);
 const k=p.site?.kind||'housing',seed=p.seed;
 const green=['street','crossing','course'].includes(k)||(!p.site&&seed%9===0);
 let x=.055+(seed%3)*.025,y=.075+(seed%4)*.017,w=.92-x,d=.9-y,shape=rect(x,y,w,d);
 if((!p.site||p.site.name.length<=3)&&(k==='estate'||k==='office'||k==='housing')&&seed%3===1)shape=[[x,y],[x+w,y],[x+w,y+d*.67],[x+w*.72,y+d*.67],[x+w*.72,y+d],[x,y+d]];
 else if(seed%3===2)shape=[[x+w*.15,y],[x+w,y],[x+w,y+d],[x,y+d],[x,y+d*.21]];
 if(k==='school'){x=.085;y=.12;w=.82;d=.52;shape=rect(x,y,w,d);}
 const tall=k==='pearl'?245:k==='twins'?205:k==='school'?111:green?15:k==='hospital'?97:k==='shop'||k==='station'?48+(seed%3)*7:k==='garage'||k==='home'?38:59+seed%4*15;
 const out={k,x,y,w,d,shape,green,h:tall,pal:palettes[(seed+Math.floor(seed/11))%palettes.length]};plans.set(p,out);return out;
}

function tree(c,x,y,size,tone){
 const a=tone%2?['#a3ba88','#739681','#587f72']:['#c5b575','#a4a276','#848d69'];
 c.fillStyle='#78695b';c.fillRect(x-2,y-size*.63,4,size*.63);
 poly(c,[[x-size*.28,y-size*.61],[x-size*.2,y-size*.87],[x,y-size],[x+size*.19,y-size*.90],[x+size*.31,y-size*.64],[x+size*.12,y-size*.44],[x-size*.13,y-size*.43]],a[0]);
 poly(c,[[x,y-size*.72],[x+size*.19,y-size*.90],[x+size*.31,y-size*.64],[x+size*.12,y-size*.44],[x-size*.13,y-size*.43]],a[2]);
}
function sign(c,name,a,b,height,color,lit=false){
 const length=Math.abs(b[0]-a[0]);if(length<10)return;
 const slope=(b[1]-a[1])/(b[0]-a[0]);c.save();c.translate(a[0],a[1]);c.transform(1,slope,0,1,0,0);
 if(!lit){c.fillStyle=color;c.fillRect(0,0,length,height);}
 c.fillStyle=lit?'#cdb28c':'#e7d9b8';c.fillRect(3,2,length-6,1);c.fillRect(3,height-3,length-6,1);
 c.font='normal '+Math.min(19,(length-9)/name.length)+'px Fusion,"PingFang SC",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff0cc';c.fillText(name,length/2,height*.50,length-8);c.restore();
}
export function building(p,night){
 if(cache.has(p)){
  const art=cache.get(p);
  if(night&&!art.night){
   const sprite=document.createElement('canvas');sprite.width=art.pic.width;sprite.height=art.pic.height;
   const tint=sprite.getContext('2d');tint.drawImage(art.pic,0,0);
   tint.globalCompositeOperation='source-atop';tint.fillStyle='rgba(25,44,76,.73)';tint.fillRect(0,0,sprite.width,sprite.height);
   if(art.sign){
    tint.scale(art.density,art.density);tint.translate(-art.left,-art.top);tint.globalAlpha=.76;
    sign(tint,...art.sign,true);
   }
   art.night=sprite;
  }
  return art;
 }
 const {k,x,y,w,d,shape,green,h,pal}=plan(p),[cx,cy]=p.center;
 const points=p.boundary,minX=Math.floor(Math.min(...points.map(a=>a[0])))-6,maxX=Math.ceil(Math.max(...points.map(a=>a[0])))+7;
 const minY=Math.floor(Math.min(...points.map(a=>a[1])))-h-40,maxY=Math.ceil(Math.max(...points.map(a=>a[1])))+5;
 const left=minX,top=minY,width=maxX-minX,height=maxY-minY,density=1.6;
 const pic=document.createElement('canvas');pic.width=Math.ceil(width*density);pic.height=Math.ceil(height*density);
 const c=pic.getContext('2d');c.scale(density,density);c.translate(-left,-top);
 const P=(u,v,z=0)=>onPlot(p,u,v,z);
 let signGeometry=null;
 function shopSign(a,b,size,color){signGeometry=[p.site.name,a,b,size,color];sign(c,...signGeometry);}
 function prism(outline,base,high,colors){
  const edges=[];
  outline.forEach(([u,v],i)=>{const [nu,nv]=outline[(i+1)%outline.length],a=P(u,v,base),b=P(nu,nv,base);
   if(b[0]<a[0])edges.push({a,b,topA:P(u,v,high),topB:P(nu,nv,high),side:Math.abs(nu-u)<Math.abs(nv-v),depth:(a[1]+b[1])/2});});
  edges.sort((a,b)=>a.depth-b.depth);for(const e of edges)poly(c,[e.a,e.b,e.topB,e.topA],colors[e.side?1:0]);
  poly(c,outline.map(([u,v])=>P(u,v,high)),colors[2]);return edges;
 }
 function face(u1,v1,u2,v2,z,draw){
  const a=P(u1,v1,z),b=P(u2,v2,z),dx=b[0]-a[0],dy=b[1]-a[1];if(Math.abs(dx)<1)return;
  c.save();c.translate(...a);c.transform(Math.sign(dx),dy/Math.abs(dx),0,1,0,0);draw(Math.abs(dx));c.restore();
 }
 prism(rect(0,0,1,1),0,4,['#b5b4a2','#a3a097',green?'#bbcb9e':'#ddd1b7']);
 if(green){
  if(k==='course'){
   const course=[[.10,.18],[.72,.13],[.89,.38],[.4,.45],[.16,.61],[.79,.82]].map(v=>P(...v,6));line(c,course,'#979a91',18);line(c,course,'#d8c09c',1.6);
  }else{
   prism(rect(.06,.07,.87,.73),4,5,['#a9b790','#99a385','#adbf92']);
   for(const [u,v,size] of [[.22,.22,35],[.64,.33,47],[.36,.62,32]])tree(c,...P(u,v,5),size,p.seed+Math.round(u*100));
   prism(rect(.64,.72,.23,.10),4,10,['#ae8868','#856e61','#cda17a']);
  }
  if(p.site)shopSign(P(.08,.92,27),P(.90,.92,27),23,'#58796a');
 }else if(k==='school'){
  const front=y+d,right=x+w;
  prism(rect(.06,.66,.88,.27),4,5,['#aab38a','#a5ae8c','#b7c59d']);
  prism(shape,5,h,['#ad514c','#91484b','#d1beb0']);
  prism(shape,h-1,h+2,['#e8ddc7','#d6cec1','#e9decc']);
  prism(rect(x+.035,y+.04,w-.07,d-.08),h+2,h+3,['#c9c1af','#b4ab9d','#c5c3b8']);
  function windowBand(start,width,wing=false){
   const z=wing?92:106,step=19,panes=wing?5:3;
   for(let storey=0;storey<5;storey++){
    const top=h-z+3+storey*step;
    c.fillStyle=wing?'#e8e1ce':'#6e6260';c.fillRect(start-1,top-1,width+2,16);
    c.fillStyle='#769297';c.fillRect(start,top,width,13);
    c.fillStyle='#abbcb8';c.fillRect(start+1,top+1,width-2,7);
    c.fillStyle=wing?'#676f70':'#747c7c';c.fillRect(start,top+7,width,1);
    for(let j=1;j<panes;j++)c.fillRect(start+Math.round(width*j/panes),top,1.2,13);
    if(wing){c.fillStyle='#f2e8d5';c.fillRect(start-2,top+13,width+4,3);}
   }
  }
  face(right,front,right,y,h,len=>{windowBand(len*.14,len*.72);});
  face(x,front,right,front,h,len=>{
   windowBand(len*.26,len*.29);windowBand(len*.63,len*.31,true);
   c.fillStyle='#6c8280';c.fillRect(len*.37,h-18,len*.21,13);c.fillStyle='#ced4bf';c.fillRect(len*.47,h-18,1.4,13);
   c.fillStyle='#e7dfd0';c.fillRect(len*.60,0,2,h-7);
   c.font='normal '+Math.min(15,len*.18)+'px Fusion,"PingFang SC",sans-serif';
   c.textAlign='center';c.textBaseline='middle';c.fillStyle='#ffedc6';
   [...p.site.name].forEach((letter,i)=>c.fillText(letter,len*.125,17+16*i,len*.22));
  });
  prism(rect(.30,.64,.35,.14),4,6,['#bfb5a3','#acaa99','#d9cdb9']);
  prism(rect(.33,.63,.28,.09),18,21,['#e5dbca','#b4b1a2','#d5d7c9']);
  const [tx,ty]=P(.17,.82,5);tree(c,tx,ty,33,1);
  for(const [dx,dy] of [[-5,-23],[0,-29],[2,-18],[-7,-18],[4,-26],[-4,-27],[6,-22]]){
   c.fillStyle='#d9a8a1';c.fillRect(tx+dx,ty+dy,4,3);c.fillStyle='#f2cebd';c.fillRect(tx+dx,ty+dy,2,1.5);
  }
  for(const u of [.26,.69])prism(rect(u,.89,.048,.055),4,16,['#bb7870','#9e655e','#e2d9c4']);
  for(const [a,b] of [[.05,.26],[.738,.94]]){
   for(const z of [8,13])line(c,[P(a,.92,z),P(b,.92,z)],'#6f7970',1.3);
   for(let i=0;i<6;i++){const u=a+(b-a)*i/5;line(c,[P(u,.92,5),P(u,.92,14)],'#758177',1);}
  }
 }else if(k==='pearl'){
  drawPearl(c,P(.48,.46,2));shopSign(P(.08,.94,25),P(.92,.94,25),23,'#627c70');
 }else if(k==='twins'){
  for(const [u,v,high,antenna] of [[.10,.13,188,true],[.55,.50,182,false]]){
   const tw=.30,td=.34;prism(rect(u,v,tw,td),5,high,['#c6bdb1','#a0a2a8','#e6dac9']);
   for(let j=1;j<10;j++){const f=j/10;line(c,[P(u+tw*f,v+td,high-2),P(u+tw*f,v+td,8)],'#8e837e',1);
    line(c,[P(u+tw,v+td*f,high-2),P(u+tw,v+td*f,8)],'#84848e',1);}
   for(const z of [high*.34,high*.67])line(c,[P(u,v+td,z),P(u+tw,v+td,z),P(u+tw,v,z)],'#8f8789',2);
   if(antenna)line(c,[P(u+tw/2,v+td/2,high),P(u+tw/2,v+td/2,high+30)],'#7b7c83',2);
  }
  shopSign(P(.08,.96,25),P(.91,.96,25),23,'#68717b');
 }else{
  const visible=prism(shape,4,h,pal);
  for(const e of visible){
   const left=e.b,right=e.a,dx=right[0]-left[0],slope=(right[1]-left[1])/dx;if(dx<12)continue;
   c.save();c.translate(left[0],left[1]-(h-4));c.transform(1,slope,0,1,0,0);
   const cols=Math.max(1,Math.floor(dx/17)),rows=Math.max(1,Math.floor((h-31)/16));
   for(let f=0;f<rows;f++)for(let i=0;i<cols;i++){
    const a=(i+.18)*dx/cols,b=6+f*16,l=dx/cols*.61;
    c.fillStyle=e.side?'#687981':'#708885';c.fillRect(a,b,l,9);c.fillStyle=e.side?'#9caeab':'#bac9b5';c.fillRect(a+1,b+1,l*.42,5);c.fillStyle=pal[2];c.fillRect(a-1,b+9,l+2,1.6);
   }
   c.restore();
  }
  const left=x,right=shape.length===6?x+w*.72:x+w,front=y+d;
  face(left,front,right,front,31,length=>{c.fillStyle='#617b73';c.fillRect(3,2,length-6,25);c.fillStyle='#a0b3a0';c.fillRect(6,4,length*.40,15);c.fillStyle='#d6c5a3';c.fillRect(length*.72,11,2.2,12);});
  if(p.site)shopSign(P(left,front+.012,45),P(right,front+.012,45),22,({station:'#516c62',estate:'#716d76',hospital:'#4e7881'})[k]||pal[3]);
  if(k==='shop'||k==='garage'){const awning=rect(x,front,w,.065);prism(awning,17,20,[pal[3],pal[1],pal[2]]);for(let j=0;j<7;j+=2)prism(rect(x+w*j/7,front,w/7,.065),19,20.5,[pal[3],pal[3],pal[3]]);}
  prism(shape,h,h+3,[pal[2],pal[0],'#e9d8bf']);
  if((k==='shop'&&p.seed%4!==0||k==='home')&&shape.length===4){
   const a=P(x,y,h+4),b=P(x+w,y,h+4),d1=P(x,y+d,h+4),c1=P(x+w,y+d,h+4),l=P(x,y+d*.5,h+18),r=P(x+w,y+d*.5,h+18);
   poly(c,[a,b,r,l],'#777e80');poly(c,[l,r,c1,d1],p.seed%2?'#a67f73':'#879498');for(let i=1;i<6;i++){const f=i/6;line(c,[[l[0]*(1-f)+d1[0]*f,l[1]*(1-f)+d1[1]*f],[r[0]*(1-f)+c1[0]*f,r[1]*(1-f)+c1[1]*f]],'#727477',1);}
  }else{
   const roof=shape.map(([u,v])=>[x+w*.5+(u-x-w*.5)*.93,y+d*.5+(v-y-d*.5)*.93]);prism(roof,h+3,h+4,[pal[1],pal[2],'#b5aca6']);
   if(p.seed%3!==0)prism(rect(x+w*.18,y+d*.18,.18,.16),h+4,h+12,['#b6aea0','#9b9692','#e0d2b8']);
   if(k==='office'&&p.seed%2===0)prism(rect(x+w*.51,y+d*.1,.19,.25),h+4,h+17,['#a9ada6','#8f9c9b','#d5d3bf']);
  }
  if(k==='hospital')face(x+w,y+d,x+w,y,h-8,()=>{c.fillStyle='#eee9d5';c.fillRect(4,1,15,15);c.fillStyle='#638f80';c.fillRect(10,3,4,11);c.fillRect(6,7,11,4);});
 }
 const asset={pic,left,top,width,height,density,sign:signGeometry};if(cache.size>=90)cache.delete(cache.keys().next().value);cache.set(p,asset);return night?building(p,true):asset;
}
export function clearBuildings(){cache.clear();}

// Window positions use the same facade grid as the daylight sprites. Cache geometry, not the hour.
const surfaces=new WeakMap();
export function paintFacadeLight(c,plot,sky){
 const spec=plan(plot);
 if(spec.green)return;
 const power=sky.lamps;
 if(spec.k==='pearl'){
  if(power>.02){
   const [x,y]=onPlot(plot,.48,.46,2);
   for(const [z,r] of [[70,21.5],[166,14],[196,5.5]]){
    glow(c,x,y-z,r*2.15,power*.62,'237,117,170',.89);
    c.save();c.translate(x,y-z);c.strokeStyle='rgba(255,186,185,'+power*.86+')';c.lineWidth=1.6;
    for(const h of [-.34,.16]){
     const rim=r*Math.sqrt(1-h*h);
     c.beginPath();c.ellipse(0,-r*h,rim*1.414,rim*.707,0,0,Math.PI);c.stroke();
    }c.restore();
   }
   glow(c,x,y-245,7,power,'255,138,123');c.fillStyle='rgba(255,222,192,'+power+')';c.fillRect(x-.9,y-245,1.8,2);
  }return;
 }
 if(spec.k==='twins'){
  if(power>.02)for(const [u,v,h] of [[.10,.13,188],[.55,.50,182]]){
   for(let level=0;level<14;level++)for(let col=0;col<6;col++){
    if((level*13+col*7+(v>.4?4:0))%11>6)continue;
    const lit=col%3===1?'199,221,219':'255,215,156';c.strokeStyle='rgba('+lit+','+(.68*power)+')';
    c.lineWidth=2.4;const z=13+level*11;
    for(const side of [0,1]){
     const a=side?onPlot(plot,u+.30,v+.34*(col+.2)/6,z):onPlot(plot,u+.30*(col+.2)/6,v+.34,z);
     const b=side?onPlot(plot,u+.30,v+.34*(col+.75)/6,z):onPlot(plot,u+.30*(col+.75)/6,v+.34,z);
     c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();
    }
   }
   const tip=onPlot(plot,u+.15,v+.17,h+(v<.4?30:0));glow(c,...tip,5,power*.78,'255,153,135');
  }return;
 }
 if(spec.k==='school')return;
 let faces=surfaces.get(plot);
 if(!faces){
  faces=[];
  const {shape,h}=spec;
  for(let j=0;j<shape.length;j++){
   const a=onPlot(plot,...shape[j],4),b=onPlot(plot,...shape[(j+1)%shape.length],4);
   const w=a[0]-b[0];if(w<12)continue;
   const windows=[],cols=Math.max(1,Math.floor(w/17)),rows=Math.max(1,Math.floor((h-31)/16));
   for(let row=0;row<rows;row++)for(let i=0;i<cols;i++){
    const seed=(plot.seed*47+j*71+row*23+i*31)%103;
    if(seed%4!==0&&!(plot.site&&row===rows-1&&h<68))windows.push({x:(i+.18)*w/cols+1,y:7+row*16,w:w/cols*.59,seed});
   }
   faces.push({x:b[0],y:b[1]-(h-4),w,h:h-4,slope:(a[1]-b[1])/w,windows,side:shape[j][0]===shape[(j+1)%shape.length][0]});
  }
  surfaces.set(plot,faces);
 }
 for(const f of faces){
  c.save();c.translate(f.x,f.y);c.transform(1,f.slope,0,1,0,0);
  const incidence=f.side?sky.east:-sky.north;
  if(sky.direct>.01){c.fillStyle=incidence>0?'rgba(255,219,165,'+(sky.direct*incidence*(.07+.12*sky.dusk))+')':'rgba(65,76,112,'+(sky.direct*-incidence*.15)+')';c.fillRect(0,0,f.w,f.h);}
  if(power>.02)for(const win of f.windows){
   const alpha=Math.min(1,Math.max(0,(power-win.seed/170)*3));
   if(!alpha)continue;
   const tone=win.seed%5===0?'172,208,218':win.seed%3?'255,216,148':'247,173,113';
   glow(c,win.x+win.w*.46,win.y+3,win.w*.97,alpha*.52,tone,.86);
   c.fillStyle='rgba('+tone+','+alpha*(.69+.28*(win.seed%7)/6)+')';c.fillRect(win.x,win.y,win.w,6);
   c.fillStyle='rgba(255,242,203,'+alpha*.65+')';c.fillRect(win.x+.8,win.y+1,Math.max(1,win.w*.31),4);
   c.fillStyle='rgba(91,78,72,'+alpha*.55+')';c.fillRect(win.x+win.w*.49,win.y,.8,6);
  }
  c.restore();
 }
 if(power>.02&&['shop','garage','station'].includes(spec.k)){
  const front=spec.y+spec.d,left=onPlot(plot,spec.x,front,31),right=onPlot(plot,spec.x+spec.w,front,31),len=right[0]-left[0];
  if(len>14){
   c.save();c.translate(...left);c.transform(1,(right[1]-left[1])/len,0,1,0,0);
   glow(c,len*.31,16,len*.39,power*.48,'255,187,111',.56);
   const g=c.createLinearGradient(0,6,0,22);g.addColorStop(0,'rgba(255,234,171,'+power*.92+')');g.addColorStop(1,'rgba(248,171,97,'+power*.62+')');
   c.fillStyle=g;c.fillRect(6,5,len*.40,14);c.fillStyle='rgba(102,86,65,'+power*.78+')';c.fillRect(6+len*.2,5,1.4,14);
   c.restore();
  }
 }
}
