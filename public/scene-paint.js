import {daylight,atmosphere} from './daylight.js';
import {sites} from './city.js';
const textures=new Map();
function texture(name){
 if(!textures.has(name)){const im=new Image();im.src='/art/handoffs/'+name;textures.set(name,im);}
 return textures.get(name);
}
const shopGroups=[
 [/生煎|桥头面/,0],[/饼|酥/,5],[/豆坊|豆花/,6],[/馄饨|笋面/,7],[/糖水|赤豆/,8],[/糕|糕团/,9],
 [/茶室|茶社/,10],[/烧麦|包/,11],[/砂锅|锅/,12],[/鱼丸/,13],[/食堂/,14],[/饭馆/,15],[/小笼|锅贴/,16],[/点心/,1],[/茶摊/,2],[/小炒/,3],[/便当/,4]
];
const hallGroups={hospital:[4,15,16],office:[3,13,14,16],estate:[0,1,2,5,6,7,8,9,10,11,12]};
export function scenePlate(site,shop){
 if(shop)return shopGroups.find(([exp])=>exp.test(site.name))?.[1]??(site.id%17);
 const list=hallGroups[site.kind]||hallGroups.estate,peers=sites.filter(s=>s.kind===site.kind);
 return list[Math.max(0,peers.findIndex(s=>s.id===site.id))%list.length];
}
const counterY=[.598,.68,.66,.65,.64,.67,.70,.68,.68,.62,.66,.67,.65,.68,.62,.66,.69];
const doors={0:[.552,.182,.145,.58],1:[.665,.185,.16,.56],2:[.664,.247,.156,.57],5:[.644,.238,.17,.57],6:[.652,.245,.16,.57],7:[.683,.225,.17,.60],8:[.625,.18,.18,.63],9:[.29,.29,.14,.52],10:[.63,.2,.17,.61],11:[.61,.20,.23,.6],12:[.56,.23,.25,.57]};
export function paintHandoff(canvas,info,t){
 const {site,shop,theme,finished,quiet,desk,variant,minute,weather}=info,plate=scenePlate(site,shop),im=texture((shop?'shop-':'hall-')+plate+'.webp');
 const rect=canvas.getBoundingClientRect();if(!rect.width||!rect.height)return;
 const mobile=rect.width/rect.height<.93,W=mobile?266:Math.max(440,Math.min(610,Math.round(rect.width/2))),H=Math.round(W*rect.height/rect.width);
 if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 if(!im.complete||!im.naturalWidth){c.fillStyle='#777965';c.fillRect(0,0,W,H);return;}
 const sky=daylight(minute,weather),rain=weather==='rain',scale=mobile?Math.max(W/(im.width*.68),H*.76/im.height):Math.max(W/im.width,H/im.height);
 const iw=Math.round(im.width*scale),ih=Math.round(im.height*scale),ox=Math.round((W-iw)*(mobile?.52:.50)),oy=mobile?Math.round((H-ih)*.54):Math.round((H-ih)*.42);
 const X=v=>Math.round(ox+iw*v),Y=v=>Math.round(oy+ih*v);
 if(oy>0)c.drawImage(im,0,0,im.width,2,ox,0,iw,oy+1);
 c.drawImage(im,ox,oy,iw,ih);
 if(oy+ih<H)c.drawImage(im,0,im.height-3,im.width,3,ox,oy+ih,iw,H-oy-ih);
 const bob=Math.sin(t*2.15);
 function shadow(x,y,ww){c.fillStyle='rgba(32,37,40,.29)';c.beginPath();c.ellipse(x+ww*(.17+sky.dx*.22*sky.direct),y,ww*(1+.14*sky.dusk),Math.max(2,ww*.16),.08,0,Math.PI*2);c.fill();}
 function actor(id,center,feet,height,clipBottom){
  const a=texture('actor-'+id+'.png');if(!a.complete||!a.naturalWidth)return;
  const heightPx=Math.round(height),width=Math.round(height*a.width/a.height),xx=Math.round(center-width*.5),yy=Math.round(feet-height+bob*.45);
  c.save();if(clipBottom!=null){c.beginPath();c.rect(0,0,W,clipBottom);c.clip();}
  if(quiet&&id<=3){
   const head=Math.floor(a.height*.29),offset=Math.round(heightPx*.29);
   c.drawImage(a,0,head,a.width,a.height-head,xx,yy+offset,width,heightPx-offset);
   c.translate(xx+width*.42,yy+offset);c.rotate(.13);c.drawImage(a,0,0,a.width,head,-width*.42,-offset,width,offset+1);
  }else c.drawImage(a,xx,yy,width,heightPx);c.restore();
 }
 const d=doors[plate],counter=shop||desk||!d;
 const fy=Y(shop?.86:.83),riderX=X(!counter&&d?Math.min(.40,d[0]-.105):mobile?.41:.40),actorHeight=ih*(shop?.46:.51);
 if(counter){
  const counterTop=Y(shop?counterY[plate]:.64),workX=X(shop?.62:.68);
  if(shop||desk||!info.waiting)actor(shop?(site.id%2?5:4):7,workX,counterTop+actorHeight*.40,actorHeight*.88,counterTop);
  if(shop){for(let i=0;i<5;i++){const z=(t*4+i*3)%18;c.fillStyle='rgba(249,232,195,'+((1-z/18)*.45)+')';c.fillRect(X(.73)+Math.round(Math.sin(z*.24)*2),counterTop-z-3,2,2);}}
 }else if(!quiet&&!info.waiting){
  const [x,y,w,h]=d,left=X(x),top=Y(y),pw=iw*w,ph=ih*h,open=Math.min(.56,.25+(1-Math.cos(t*.65))*.08+(finished?.09:0));
  c.fillStyle='#413d34';c.fillRect(left,top,pw*open,ph);
  c.drawImage(im,im.width*x,im.height*y,im.width*w,im.height*h,Math.round(left+pw*open),top,Math.round(pw*(1-open)),Math.round(ph));
  const recipientX=left+pw*.21;shadow(recipientX,top+ph,pw*.24);actor(6,recipientX,top+ph,Math.min(ph*.92,actorHeight),null);
 }
 shadow(riderX,fy+1,ih*.07);const rider=rain&&shop?3:({yellow:0,orange:1,red:2})[theme];actor(rider,riderX,fy,actorHeight,null);
 function bag(x,y){
  const size=Math.max(8,Math.round(ih*.052)),left=Math.round(x),top=Math.round(y-size);
  c.strokeStyle='#856344';c.lineWidth=1.4;c.beginPath();c.moveTo(left+size*.23,top+2);c.quadraticCurveTo(left+size*.32,top-size*.55,left+size*.70,top+1);c.stroke();
  c.fillStyle='#d1a76d';c.beginPath();c.moveTo(left+1,top);c.lineTo(left+size*.84,top+1);c.lineTo(left+size,top+size);c.lineTo(left,top+size);c.closePath();c.fill();
  c.fillStyle='#93714b';c.beginPath();c.moveTo(left+size*.78,top+1);c.lineTo(left+size*.91,top+2);c.lineTo(left+size,top+size);c.lineTo(left+size*.70,top+size);c.closePath();c.fill();
  c.fillStyle='#ecdbc1';c.fillRect(left+size*.33,top+2,Math.max(2,size*.18),size*.37);
 }
 if(shop){bag(X(finished?.47:.61),finished?fy-actorHeight*.52:Y(counterY[plate]));}
 else if(quiet&&finished){const stool=plate===0?[.758,.658]:plate===1?[.505,.683]:plate===2?[.885,.695]:[.89,.69];bag(X(stool[0]),Y(stool[1]));}
 else if(!finished)bag(riderX+actorHeight*.12,fy-actorHeight*.48);
 if(info.door==='recycling'&&!shop&&!finished&&d){
  const x=X(d[0]+d[2]*.88),y=Y(d[1]+d[3]),r=ih*.025;
  c.fillStyle='#52645a';c.beginPath();c.moveTo(x-r*.25,y-r*1.7);c.lineTo(x+r*.3,y-r*1.65);c.lineTo(x+r,y-r*.3);c.lineTo(x+r*.57,y);c.lineTo(x-r*.65,y);c.lineTo(x-r,y-r*.44);c.closePath();c.fill();
  c.fillStyle='#98a891';c.fillRect(x-r*.27,y-r*1.64,r*.56,2);c.fillRect(x-r*.48,y-r*.84,2,r*.43);
 }
 // The same light wash crosses characters, parcels and scenery after compositing.
 atmosphere(c,0,0,W,H,sky,shop?.55:.61);
 if(sky.dusk>.02){
  const litSide=sky.morning?0:W;
  const glow=c.createRadialGradient(litSide,Y(.48),0,litSide,Y(.48),iw*.73);
  glow.addColorStop(0,'rgba(255,207,142,'+(.17*sky.dusk)+')');glow.addColorStop(1,'rgba(255,210,145,0)');
  c.fillStyle=glow;c.fillRect(0,0,W,H);
 }
 if(sky.night>.05){const lamp=c.createRadialGradient(X(shop?.59:.65),Y(.30),1,X(shop?.59:.65),Y(.30),ih*.43);lamp.addColorStop(0,'rgba(255,208,129,'+(.23*sky.night)+')');lamp.addColorStop(1,'rgba(255,203,124,0)');c.fillStyle=lamp;c.fillRect(0,0,W,H);}
 if(rain){
  if(shop){c.strokeStyle='#c5d8db8a';c.lineWidth=1;for(let i=0;i<23;i++){const x=(i*47+t*12)%W,y=(i*29+t*110)%(H*.86);if(x>W*.13&&x<W*.92&&y<H*.68)continue;c.beginPath();c.moveTo(x,y);c.lineTo(x-1,y+5);c.stroke();}}
  const floor=c.createLinearGradient(0,Y(.83),0,Y(.99));floor.addColorStop(0,'#a4c2bc35');floor.addColorStop(1,'#89acae00');c.fillStyle=floor;c.fillRect(X(.37),Y(.83),iw*.18,ih*.16);
 }
}
