import {winterTree} from './winter.js';
import {signal} from './conditions.js';
import {makeTraffic,advanceCar} from './traffic.js';
import {bridgeSpans,onBridge,drawBridgeDeck,drawBridgeBack,drawBridgeFront} from './bridges.js';
import {visibility,lampPool,headlight,glow} from './illumination.js';
import {parcels,onPlot,iso as project,SY} from './parcels.js';
import {plan,building,clearBuildings,paintFacadeLight} from './buildings.js';
import {daylight,atmosphere} from './daylight.js';
import {drawOutskirts} from './outskirts.js';
import {COLS,ROWS,RIVER,BRIDGES,TUNNEL,isTunnel,vertex,bank,nodes,node,neighbor,intersection,position,themes} from './city.js';

function poly(c,points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
function line(c,pts,color,width=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function nightColor(rgb,night,amount=.73){return 'rgba('+rgb+','+night*amount+')';}
function car(c,x,y,key,id,headlights){
 const u={d:[1,0],s:[0,1],a:[-1,0],w:[0,-1]}[key],v=[-u[1],u[0]];
 const P=(a,b,h)=>project(x+u[0]*a+v[0]*b,y+u[1]*a+v[1]*b,h);
 const face=(list,fill)=>poly(c,list.map(q=>P(...q)),fill);
 const paint=['#bb7864','#7a9290','#d8b37b'][id%3],front=v[0]+v[1]>0?.042:-.042;
 for(const a of [-.073,.073]){const [px,py]=P(a,front,2);c.fillStyle='#53575a';c.beginPath();c.ellipse(px,py,3.3,4,-.35,0,2*Math.PI);c.fill();}
 face([[-.11,front,3],[.115,front,3],[.11,front,9],[-.10,front,9]],paint);
 face([[.115,-.042,3],[.115,.042,3],[.11,.042,9],[.11,-.042,9]],'#918477');
 face([[-.10,-.042,9],[.11,-.042,9],[.11,.042,9],[-.10,.042,9]],paint);
 face([[-.074,front,9],[-.043,front*.77,15],[.035,front*.77,15],[.067,front,9]],'#688184');
 face([[.035,-.034,15],[.035,.034,15],[.067,.042,9],[.067,-.042,9]],'#aac1ba');
 face([[-.043,-.034,15],[.035,-.034,15],[.035,.034,15],[-.043,.034,15]],'#d7c6ab');
 for(const b of [-.03,.03]){const [px,py]=P(.114,b,7);if(headlights)glow(c,px,py,7,.62,'255,226,167');c.fillStyle=headlights?'#fff0b8':'#e3d9b5';c.fillRect(px-1,py-1,3,2);}
}
function boat(c,x,y,t,lamps){
 const [px,py]=project(x,y);c.save();c.translate(px,py+Math.sin(t)*1.2);
 poly(c,[[-36,-5],[12,-6],[36,1],[23,7],[-23,7]],'#536f74');
 poly(c,[[-34,-7],[9,-9],[34,0],[19,3],[-27,1]],'#e2d0ab');
 c.fillStyle='#bc8770';c.fillRect(-10,-16,28,11);c.fillStyle='#e4d9bb';c.fillRect(-13,-18,31,3);
 c.fillStyle='#526f75';for(let i=0;i<4;i++)c.fillRect(-7+i*6,-14,4,5);
 if(lamps>.02){glow(c,3,-11,25,lamps*.58,'255,196,120',.6);c.fillStyle='rgba(255,216,147,'+lamps+')';for(let i=0;i<4;i++)c.fillRect(-7+i*6,-14,4,5);}
 c.restore();
}
const riderPictures=new Map();
export function riderImage(theme){
 const key=theme+'-r';if(!riderPictures.has(key)){
  const im=new Image();im.src='/art/scooter-'+key+'.png';riderPictures.set(key,im);
 }return riderPictures.get(key);
}
export function createStreet(canvas){
 let w=0,h=0,dpr=1,camera=null,paintTime=0;const c=canvas.getContext('2d',{alpha:false});
 function resize(){
  const box=canvas.getBoundingClientRect();if(!box.width||!box.height)return;
  w=box.width;h=box.height;dpr=Math.min(2,devicePixelRatio||1);
  if(canvas.width===Math.round(w*dpr)&&canvas.height===Math.round(h*dpr))return;
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);camera=null;
 }
 const obs=new ResizeObserver(resize);obs.observe(canvas);resize();
 document.fonts?.ready.then(clearBuildings);
 const lightCache=new Map(),traffic=makeTraffic();
 const footprints=parcels.filter(plot=>!plan(plot).green).map(plot=>{
  const base=plan(plot).shape.map(([u,v])=>onPlot(plot,u,v));
  return {center:plot.center,edges:base.map((a,i)=>[a,base[(i+1)%base.length]])};
 });
 function wallsNear(o,radius){
  const walls=[];for(const f of footprints)if(Math.hypot(f.center[0]-o[0],f.center[1]-o[1])<radius+130)walls.push(...f.edges);
  return walls;
 }
 function draw({p,theme,route=null,focus=null,phone=false,winter=false,minute=720,trafficMinute=minute,weather='clear'},time){
  const sky=daylight(minute,weather),pos=position(p),spanAt=onBridge(p.at,p.to,p.t);
  const r=spanAt?spanAt.span.point(0,spanAt.t):project(pos.x,pos.y);const zoom=Math.max(.82,Math.min(1.19,w/1110));
  const mobile=w<720,anchorX=w*(phone?(mobile?.26:.395):.49),anchorY=h*(phone&&mobile?.65:h<540?.50:.48);
  const goal=[r[0]-anchorX/zoom,r[1]-anchorY/zoom],dt=Math.min(.15,Math.max(0,time-paintTime));paintTime=time;
  if(!camera||Math.hypot(camera[0]-goal[0],camera[1]-goal[1])>580)camera=goal;
  else {const gain=1-Math.exp(-dt*10);camera=camera.map((n,i)=>n+(goal[i]-n)*gain);}
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#c3c9aa';c.fillRect(0,0,w,h);
  c.scale(zoom,zoom);c.translate(-camera[0],-camera[1]);
  drawOutskirts(c,camera[0],camera[1],w/zoom,h/zoom,sky);
  if(sky.night>.001){c.fillStyle=nightColor('23,43,67',sky.night);c.fillRect(camera[0],camera[1],w/zoom,h/zoom);}
  const visible=(x,y,margin=175)=>{const [sx,sy]=project(x,y);return sx>camera[0]-margin&&sx<camera[0]+w/zoom+margin&&sy>camera[1]-margin&&sy<camera[1]+h/zoom+margin;};
  const W=(x,y)=>project(x,y);
  const border=(x,south)=>{const v=bank(x,south);return W(v.x,v.y);};
  const reach=Math.ceil((w/zoom+h/zoom)/144)+3,ends=Array.from({length:COLS+reach*2},(_,i)=>i-reach);
  const north=ends.map(x=>border(x,false)),south=ends.map(x=>border(x,true));
  poly(c,[...north,...south.slice().reverse()],sky.overcast?'#789ca2':'#83b6b3');
  if(sky.night>.001)poly(c,[...north,...south.slice().reverse()],nightColor('17,43,65',sky.night,.87));
  for(let x=-1;x<COLS+1;x++)for(let i=0;i<8;i++){
   const u=x+((time*.035+i*.293)%1),v=bank(u,false),y=v.y+.09+(i*.173)%1.45;if(!visible(v.x,y))continue;
   line(c,[W(v.x,y),W(v.x+.052+(i%3)*.035,y)],'rgba('+(i%3?'173,207,196':'105,157,166')+','+(.82-sky.night*.57)+')',1.6);
  }
  if(sky.dusk>.02||sky.lamps>.02){
   c.save();c.beginPath();const water=[...north,...south.slice().reverse()];water.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
   for(let x=0;x<COLS-1;x++){
    const v=bank(x+.25,false);if(!visible(v.x,v.y,240))continue;
    const [px,py]=W(v.x,v.y),tone=x%5===0?'237,154,185':x%4===1?'166,215,223':'255,204,145';
    const power=sky.lamps*(.67+.30*(x%3)/2)+sky.dusk*.24;
    glow(c,px,py+17,25,power*.48,tone,1.38);
    for(let j=0;j<16;j++){const off=Math.sin(x+j*3+time*1.24)*2.1,len=1.4+(j%4)*1.7+Math.sin(j+x+time)*1.1;
     const y=py+4+j*(2.15+(x%3)*.41),a=power*(1-j/17);
     line(c,[[px+off-len,y],[px+off+len,y]],'rgba('+tone+','+a+')',1+j%3*.4);}
   }c.restore();
  }
  for(const pts of [north,south]){
   line(c,pts,'#819b83',4);
   const quay=pts.slice(reach,reach+COLS);line(c,quay,'#72928c',8);line(c,quay.map(([x,y])=>[x,y-2]),'#e0cbaa',4);
  }
  const boatBank=bank(((time*.055+9)%(COLS+2))-1,false);boat(c,boatBank.x,boatBank.y+.83,time,sky.lamps);const ferry=bank((COLS*2.6-time*.075)%COLS,false);boat(c,ferry.x,ferry.y+1.16,time+2,sky.lamps);
  const segments=[],junctions=[];
  for(const id of nodes){const A=node(id),u=vertex(A.x,A.y);if(!visible(u.x,u.y,350))continue;
   if(visible(u.x,u.y,45)&&intersection(id))junctions.push({id,u,point:W(u.x,u.y)});
   for(const key of ['s','d']){const k=neighbor(id,key);if(k===null||isTunnel(id,k)||onBridge(id,k,0))continue;const B=node(k),v=vertex(B.x,B.y);segments.push([W(u.x,u.y),W(v.x,v.y)]);}
  }
  for(const [color,width,shade] of [['#aca49b',35,'34,48,66'],['#e4d8be',31,'46,62,76'],['#948e99',24,'36,44,67']]){
   c.beginPath();for(const [v,u] of segments){c.moveTo(...v);c.lineTo(...u);}c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
   if(sky.night>.001){c.strokeStyle=nightColor(shade,sky.night,.81);c.stroke();}
  }
  c.lineCap='butt';c.setLineDash([9,17]);const dash='rgba(197,189,173,'+(1-sky.night*.59)+')';for(const [v,u] of segments)line(c,[v,u],dash,1.2);c.setLineDash([]);
  const selected=parcels.filter(p=>{
   const [x,y]=p.center;return x>camera[0]-155&&x<camera[0]+w/zoom+155&&y>camera[1]-120&&y<camera[1]+h/zoom+plan(p).h+90;
  });
  for(const plot of selected){
   const {shape,h,green}=plan(plot),base=shape.map(([u,v])=>onPlot(plot,u,v)),dx=h*sky.dx,dy=h*sky.dy;
   if(green||sky.direct<.01)continue;
   c.fillStyle='rgba(65,54,86,'+(.06+.24*sky.direct)*sky.direct+')';c.beginPath();
   for(let i=0;i<base.length;i++){const a=base[i],b=base[(i+1)%base.length];if((b[0]-a[0])*dy-(b[1]-a[1])*dx>=0)continue;
    c.moveTo(...a);c.lineTo(...b);c.lineTo(b[0]+dx,b[1]+dy);c.lineTo(a[0]+dx,a[1]+dy);c.closePath();}
   c.fill();
  }
  if(sky.lamps>.012){
   for(const {id,point} of junctions){if(id%3)continue;
    const o=[point[0]-12,point[1]-3],radius=72;
    if(!lightCache.has(id))lightCache.set(id,visibility(o,radius,wallsNear(o,radius)));
    lampPool(c,o,radius,lightCache.get(id),sky.lamps*.94);
   }
   if(!spanAt&&!isTunnel(p.at,p.to)){
    const k=p.face||'d',dir={w:[0,-1],a:[-1,0],s:[0,1],d:[1,0]}[k];
    const ahead=W(pos.x+dir[0]*.09,pos.y+dir[1]*.09);
    headlight(c,ahead,W(pos.x+dir[0],pos.y+dir[1]),70,wallsNear(ahead,70),sky.lamps*.67);
   }
  }
  for(const span of bridgeSpans.values())drawBridgeDeck(c,span);
  if(route&&route.path.length>1){
   const trace=[r,...route.path.slice(1).map(i=>{const n=node(i),v=vertex(n.x,n.y);return W(v.x,v.y);})];
   for(let i=1;i<trace.length;i++){
    const a=route.path[i-1],b=route.path[i],start=onBridge(a,b,0);
    let points=[trace[i-1],trace[i]];
    if(start){
     const from=i===1&&spanAt?.span===start.span?spanAt.t:start.t,to=1-start.t;
     points=Array.from({length:13},(_,j)=>start.span.point(0,from+(to-from)*j/12,.5));
    }
    c.setLineDash(isTunnel(a,b)?[5,7]:[]);line(c,points,'rgba(36,86,77,.6)',6);line(c,points,'#cce6bd',3);
   }
   c.setLineDash([]);
  }
  for(const span of bridgeSpans.values())drawBridgeBack(c,span,sky.night);
  const objects=selected.map(plot=>({depth:plot.center[1]/SY,paint(){
   const art=building(plot,sky.night>.001),[x,y]=plot.center;
   const coversRider=y>r[1]+6&&y-r[1]<plan(plot).h+25&&Math.abs(x-r[0])<52;
   c.globalAlpha=coversRider?.63:1;
   if(sky.night<.999)c.drawImage(art.pic,art.left,art.top,art.width,art.height);
   if(art.night&&sky.night>.001){const opacity=c.globalAlpha;c.globalAlpha*=sky.night;c.drawImage(art.night,art.left,art.top,art.width,art.height);c.globalAlpha=opacity;}
   paintFacadeLight(c,plot,sky);c.globalAlpha=1;
   if(winter&&(plot.site?.kind==='station'||plan(plot).green&&plot.seed%3===0)){
    const [tx,ty]=onPlot(plot,.83,.93);winterTree(c,tx,ty,.78,time,sky.lamps);
   }
  }}));
  for(const southBank of [false,true])for(let ix=0;ix<COLS-1;ix++){
   for(const offset of [0,.5]){
    const x=ix+offset;if([...BRIDGES.keys(),TUNNEL].some(cross=>Math.abs(x+.25-cross)<.32))continue;
    const v=bank(x,southBank),q=bank(x+.5,southBank);if(!visible(v.x,v.y))continue;
    objects.push({depth:v.x+v.y,paint(){
     const a=W(v.x,v.y),b=W(q.x,q.y);line(c,[[a[0],a[1]-1],[a[0],a[1]-7]],'#717f79',2.2);
     line(c,[[a[0],a[1]-7],[b[0],b[1]-7]],'#9aa490',1.6);
     if(!southBank&&!offset&&sky.lamps>.03){
      const mid=bank(ix+.25,false),[x,y]=W(mid.x,mid.y);
      line(c,[[x,y],[x,y-12]],'#6d716b',2);glow(c,x,y-12,7,sky.lamps*.82);
      c.fillStyle='rgba(255,233,186,'+sky.lamps+')';c.fillRect(x-1.5,y-13,3,2);
     }
    }});
   }
  }
  if(sky.direct>.03)for(const x of BRIDGES.keys()){for(const south of [false,true]){const v=bank(x,south),base=project(v.x,v.y);line(c,[base,[base[0]+46*sky.dx,base[1]+46*sky.dy]],'rgba(66,57,81,'+(.24*sky.direct)+')',5);}}
  for(const span of bridgeSpans.values()){
   // The rail can cover the wheels, but the deck is always under the rider.
   const depth=spanAt?.span===span?pos.x+pos.y+.04:span.point(0,.5)[1]/SY;
   objects.push({depth,paint:()=>drawBridgeFront(c,span,sky.night)});
  }
  for(const {id,u,point} of junctions){
   const [px,py]=point,ns=signal(id,'w',trafficMinute),ew=signal(id,'d',trafficMinute);
   objects.push({depth:u.x+u.y+.10,paint(){
    if(id%3===0){
     const lx=px-12,ly=py-3;line(c,[[lx-4,ly],[lx-4,ly-29],[lx,ly-31]],'#697675',2);
     line(c,[[lx-1,ly-31],[lx+4,ly-31]],sky.lamps>.16?'#ffdfa8':'#b3b3a0',2.6);
     if(winter){line(c,[[lx-5,ly-24],[lx-2,ly-21],[lx+2,ly-23]],'#446657',3);c.fillStyle='#d9a366';c.fillRect(lx-3,ly-22,2,2);c.fillStyle='#a84c47';c.fillRect(lx-6,ly-24,3,3);}
     if(sky.lamps>.04){glow(c,lx+1,ly-30,18,sky.lamps*.92);glow(c,lx+1,ly-29,36,sky.lamps*.25);
      c.fillStyle='rgba(255,246,209,'+sky.lamps+')';c.fillRect(lx,ly-32,4,2);}
    }
    for(const [x,y,color,side] of [[px-12,py-2,ew.color,1],[px+12,py-2,ns.color,-1]]){
     c.save();c.translate(Math.round(x),Math.round(y));c.transform(side,-.43*side,0,1,0,0);
     c.fillStyle='#737970';c.fillRect(0,-17,2,17);
     poly(c,[[-4,-25],[3,-25],[5,-23],[-2,-23]],'#64746a');
     c.fillStyle='#435954';c.fillRect(-3,-24,7,13);c.fillStyle='#344b47';c.fillRect(4,-23,2,12);
     const [offset,tint]=color==='green'?[15,'#a7deab']:color==='amber'?[19,'#ffd383']:[23,'#ef8b74'];
     c.fillStyle=tint;c.fillRect(-2,-offset,5,3);c.restore();
    }
   }});
   if(id%3===1){
    const f=ew.cycle%2===0?ew.walk:1-ew.walk;
    const x=px-15+f*28,y=py-5+f*11,walk=ew.walk>0&&ew.walk<1?Math.sin(time*5+id)*1.3:0;
    objects.push({depth:u.x+u.y+.06,paint(){line(c,[[x-1,y-4],[x-2-walk,y]],'#566164',2);line(c,[[x+1,y-4],[x+2+walk,y]],'#566164',2);c.fillStyle=id%2?'#ad766a':'#6c8586';c.fillRect(x-2.5,y-10,5,7);c.fillStyle='#c7aa89';c.fillRect(x-2,y-14,4,4);}});
   }
  }
  for(const vehicle of traffic){
   const {x,y,key}=advanceCar(vehicle,trafficMinute);
   if(visible(x,y,40))objects.push({depth:x+y,paint:()=>car(c,x,y,key,vehicle.id,sky.night>.4)});
  }
  for(const row of [RIVER,RIVER+1]){const v=vertex(TUNNEL,row);objects.push({depth:v.x+v.y+.03,paint(){
   const [px,py]=W(v.x,v.y);c.save();c.translate(px,py);poly(c,[[-19,0],[-19,-14],[-10,-26],[13,-26],[20,-17],[20,0]],'#7d827a');poly(c,[[-12,0],[-12,-12],[-6,-18],[8,-18],[13,-11],[13,0]],'#394f55');line(c,[[-9,-14],[6,-17]],'#f5d99d',2);c.restore();
  }});}
  const underground=isTunnel(p.at,p.to)&&p.t>.08&&p.t<.92;
  objects.push({depth:pos.x+pos.y+.02,paint(){
   if(underground){const [x,y]=r;c.strokeStyle='#f7e6b0';c.setLineDash([4,3]);c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.stroke();c.setLineDash([]);return;}
   const im=riderImage(theme);
   c.save();c.translate(...r);c.fillStyle='rgba(39,48,61,.22)';c.beginPath();c.ellipse(0,2,18,5,0,0,Math.PI*2);c.fill();
   if(sky.direct>.01)poly(c,[[-15,1],[15,-2],[15+17*sky.dx,12*sky.dy],[-15+17*sky.dx,13*sky.dy]],'rgba(59,61,88,'+(.27*sky.direct)+')');
   c.strokeStyle='#fbf2ce';c.lineWidth=2.3;c.beginPath();c.ellipse(0,2,22,8,0,0,Math.PI*2);c.stroke();
   if(im.complete&&im.naturalWidth){c.imageSmoothingEnabled=false;if(p.face==='a'||p.face==='s')c.scale(-1,1);c.drawImage(im,-25,-35,50,39);c.imageSmoothingEnabled=true;}
   else{c.fillStyle=themes[theme].color;c.fillRect(-6,-16,12,15);}c.restore();
  }});
  objects.sort((i,j)=>i.depth-j.depth).forEach(o=>o.paint());
  if(focus!=null){
   const n=node(focus),v=vertex(n.x,n.y),[x,y]=project(v.x,v.y);c.save();c.translate(x,y-8+Math.sin(time*3)*2);
   poly(c,[[0,0],[-6,-9],[0,-13],[6,-9]],'#fff0b6');c.strokeStyle='#536253';c.lineWidth=1;c.stroke();c.restore();
  }
  atmosphere(c,camera[0],camera[1],w/zoom,h/zoom,sky,.84,false);
  if(weather==='rain'&&!winter){
   c.setTransform(dpr,0,0,dpr,0,0);c.beginPath();
   for(let i=0;i<Math.min(105,w/9);i++){const x=(i*181.9-time*85+w*700)%w,y=(i*111.7+time*260)%h;c.moveTo(x,y);c.lineTo(x-2,y+7);}
   c.lineWidth=1;c.strokeStyle='rgba(213,228,225,.48)';c.stroke();
  }
 }
 return {draw,resize};
}
