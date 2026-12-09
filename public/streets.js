import {signal,intersection} from './conditions.js';
import {makeTraffic,advanceCar} from './traffic.js';
import {visibility,lampPool} from './illumination.js';
import {parcels,onPlot} from './parcels.js';
import {plan,building,clearBuildings} from './buildings.js';
import {daylight} from './daylight.js';
import {COLS,ROWS,RIVER,BRIDGES,TUNNEL,isTunnel,vertex,bank,nodes,node,byNode,neighbor,landY,position,themes} from './city.js';

const SX=144,SY=72;
const project=(x,y,z=0)=>[(x-y)*SX,(x+y)*SY-z];
function poly(c,points,fill){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();}
function line(c,pts,color,width=1){
 c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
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
 for(const b of [-.03,.03]){const [px,py]=P(.114,b,7);c.fillStyle=headlights?'#fff0b8':'#e3d9b5';c.fillRect(px-1,py-1,3,2);}
}
function boat(c,x,y,t){
 const [px,py]=project(x,y);c.save();c.translate(px,py+Math.sin(t)*1.2);
 poly(c,[[-36,-5],[12,-6],[36,1],[23,7],[-23,7]],'#536f74');
 poly(c,[[-34,-7],[9,-9],[34,0],[19,3],[-27,1]],'#e2d0ab');
 c.fillStyle='#bc8770';c.fillRect(-10,-16,28,11);c.fillStyle='#e4d9bb';c.fillRect(-13,-18,31,3);
 c.fillStyle='#526f75';for(let i=0;i<4;i++)c.fillRect(-7+i*6,-14,4,5);c.restore();
}
function bridge(c,column){
 const near=vertex(column,RIVER),far=vertex(column,RIVER+1),dx=far.x-near.x,dy=far.y-near.y,len=Math.hypot(dx,dy),main=column===10;
 const P=(side,f,z=0)=>project(near.x+dx*f+dy/len*side,near.y+dy*f-dx/len*side,z);
 const metal=main?'#a75550':column===4?'#758f80':'#698b88',rim=main?'#e3a27f':'#bdc7a9';
 const thickness=.104;
 for(const f of [.09,.91])poly(c,[P(-thickness,f,-1),P(thickness,f,-1),P(thickness,f+.055,-12),P(-thickness,f+.055,-12)],'#91978a');
 poly(c,[P(-thickness,0,0),P(thickness,0,0),P(thickness,1,0),P(-thickness,1,0)],'#a49a98');
 line(c,[P(0,0,1),P(0,1,1)],'#cfbb9c',1);
 for(const side of [-thickness,thickness]){
  line(c,[P(side,0,1),P(side,1,1)],metal,4);line(c,[P(side,.015,8),P(side,.985,8)],rim,2);
  for(let i=0;i<=15;i++){let f=i/15;line(c,[P(side,f,2),P(side,f,8)],metal,1.5);}
  if(main){
   for(const f of [.18,.82]){
    poly(c,[P(side-.012,f,0),P(side+.012,f,0),P(side+.012,f,49),P(side-.012,f,49)],metal);
    line(c,[P(side-.01,f,47),P(side-.01,f,0)],rim,1.4);
    for(const sign of [-1,1])for(const v of [.40,.74,1])line(c,[P(side,f,47*v),P(side,Math.max(.01,Math.min(.99,f+sign*.22*v)),8)],rim,1.55);
   }
  }else if(column===4){
   const arc=Array.from({length:17},(_,i)=>P(side,i/16,8+Math.sin(i*Math.PI/16)*19));line(c,arc,metal,4);
   for(let i=1;i<8;i++)line(c,[P(side,i/8,8),P(side,i/8,8+Math.sin(i*Math.PI/8)*19)],rim,2);
  }else{
   for(let i=0;i<8;i++)line(c,[P(side,i/8,8),P(side,(i+.5)/8,21),P(side,(i+1)/8,8)],metal,3);
  }
 }
 if(main)for(const f of [.18,.82])line(c,[P(-thickness,f,46),P(thickness,f,46)],metal,4);
}
const riderPictures=new Map();
export function riderImage(theme,left=false){
 const key=theme+'-r';if(!riderPictures.has(key)){
  const im=new Image();im.src='/art/scooter-'+key+'.png';riderPictures.set(key,im);
 }return riderPictures.get(key);
}
export function createStreet(canvas){
 let w=0,h=0,dpr=1,camera=null,paintTime=0;const c=canvas.getContext('2d',{alpha:false});
 function resize(){
  const box=canvas.getBoundingClientRect();w=Math.max(1,box.width);h=Math.max(1,box.height);dpr=Math.min(2,devicePixelRatio||1);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);camera=null;
 }
 const obs=new ResizeObserver(resize);obs.observe(canvas);resize();
 document.fonts?.ready.then(clearBuildings);
 const lightCache=new Map(),traffic=makeTraffic();
 function draw({p,theme,route=null,focus=null,phone=false,minute=720,weather='clear'},time){
  const sky=daylight(minute);const pos=position(p),r=project(pos.x,pos.y);const zoom=Math.max(.82,Math.min(1.19,w/1110));
  const mobile=w<720,anchorX=w*(phone?(mobile?.26:.395):.49),anchorY=h*(phone&&mobile?.65:h<540?.50:.48);
  const goal=[r[0]-anchorX/zoom,r[1]-anchorY/zoom],dt=Math.min(.15,Math.max(0,time-paintTime));paintTime=time;
  if(!camera||Math.hypot(camera[0]-goal[0],camera[1]-goal[1])>580)camera=goal;
  else {const gain=1-Math.exp(-dt*10);camera=camera.map((n,i)=>n+(goal[i]-n)*gain);}
  c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='#c3c9aa';c.fillRect(0,0,w,h);
  c.scale(zoom,zoom);c.translate(-camera[0],-camera[1]);
  const visible=(x,y,margin=175)=>{const [sx,sy]=project(x,y);return sx>camera[0]-margin&&sx<camera[0]+w/zoom+margin&&sy>camera[1]-margin&&sy<camera[1]+h/zoom+margin;};
  const W=(x,y)=>project(x,y);
  const border=(x,south)=>{const v=bank(x,south);return W(v.x,v.y);}, ends=Array.from({length:COLS+4},(_,i)=>i-2);
  const north=ends.map(x=>border(x,false)),south=ends.map(x=>border(x,true));
  poly(c,[...north,...south.slice().reverse()],'#81b6b5');
  for(let x=-1;x<COLS+1;x++)for(let i=0;i<8;i++){
   const u=x+((time*.035+i*.293)%1),v=bank(u,false),y=v.y+.09+(i*.173)%1.45;if(!visible(v.x,y))continue;
   line(c,[W(v.x,y),W(v.x+.052+(i%3)*.035,y)],i%3?'#a5c9bf':'#73a8ac',1.6);
  }
  for(const pts of [north,south]){line(c,pts,'#72928c',8);line(c,pts.map(([x,y])=>[x,y-2]),'#e0cbaa',4);}
  const boatBank=bank(((time*.055+9)%(COLS+2))-1,false);boat(c,boatBank.x,boatBank.y+.83,time);const ferry=bank((COLS*2.6-time*.075)%COLS,false);boat(c,ferry.x,ferry.y+1.16,time+2);
  const segments=[],junctions=[];
  for(const id of nodes){const A=node(id),u=vertex(A.x,A.y);if(!visible(u.x,u.y,350))continue;
   if(visible(u.x,u.y,45)&&intersection(id))junctions.push({id,u,point:W(u.x,u.y)});
   for(const key of ['s','d']){const k=neighbor(id,key);if(k===null||isTunnel(id,k))continue;const B=node(k),v=vertex(B.x,B.y);segments.push([W(u.x,u.y),W(v.x,v.y)]);}
  }
  for(const [color,width] of [['#aca49b',35],['#e4d8be',31],['#948e99',24]]){
   c.beginPath();for(const [v,u] of segments){c.moveTo(...v);c.lineTo(...u);}c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.stroke();
  }
  c.lineCap='butt';c.setLineDash([9,17]);for(const [v,u] of segments)line(c,[v,u],'#c5bdad',1.2);c.setLineDash([]);
  const selected=parcels.filter(p=>{
   const [x,y]=p.center;return x>camera[0]-155&&x<camera[0]+w/zoom+155&&y>camera[1]-120&&y<camera[1]+h/zoom+plan(p).h+90;
  });
  for(const plot of selected){
   const {shape,h}=plan(plot),base=shape.map(([u,v])=>onPlot(plot,u,v)),dx=h*sky.dx,dy=h*sky.dy;
   c.fillStyle='rgba(65,54,86,'+(.09+.17*sky.light)+')';c.beginPath();
   for(let i=0;i<base.length;i++){const a=base[i],b=base[(i+1)%base.length];if((b[0]-a[0])*dy-(b[1]-a[1])*dx>=0)continue;
    c.moveTo(...a);c.lineTo(...b);c.lineTo(b[0]+dx,b[1]+dy);c.lineTo(a[0]+dx,a[1]+dy);c.closePath();}
   c.fill();
  }
  if(sky.night>.02){
   for(const {id,point} of junctions){if(id%3)continue;
    const o=[point[0]-12,point[1]-3],radius=54;
    if(!lightCache.has(id)){
     const edges=[];for(const plot of parcels){if(Math.hypot(plot.center[0]-o[0],plot.center[1]-o[1])>148)continue;
      const spec=plan(plot);if(spec.green)continue;const base=spec.shape.map(([u,v])=>onPlot(plot,u,v));for(let j=0;j<base.length;j++)edges.push([base[j],base[(j+1)%base.length]]);}
     lightCache.set(id,visibility(o,radius,edges));
    }
    lampPool(c,o,radius,lightCache.get(id),sky.night*.82);
   }
  }
  if(route&&route.path.length>1){
   const trace=[r,...route.path.slice(1).map(i=>{const n=node(i),v=vertex(n.x,n.y);return W(v.x,v.y);})];
   for(let i=1;i<trace.length;i++){c.setLineDash(isTunnel(route.path[i-1],route.path[i])?[5,7]:[]);line(c,[trace[i-1],trace[i]],'rgba(36,86,77,.6)',6);line(c,[trace[i-1],trace[i]],'#cce6bd',3);}c.setLineDash([]);
  }
  const objects=selected.map(plot=>({depth:plot.center[1]/SY,paint(){
   const art=building(plot),[x,y]=plot.center;
   const coversRider=y>r[1]+6&&y-r[1]<plan(plot).h+25&&Math.abs(x-r[0])<52;
   c.globalAlpha=coversRider?.63:1;c.drawImage(art.pic,art.left,art.top,art.width,art.height);c.globalAlpha=1;
  }}));
  for(const southBank of [false,true])for(let ix=0;ix<COLS-1;ix++){
   for(const offset of [0,.5]){
    const x=ix+offset;if([...BRIDGES.keys(),TUNNEL].some(cross=>Math.abs(x+.25-cross)<.32))continue;
    const v=bank(x,southBank),q=bank(x+.5,southBank);if(!visible(v.x,v.y))continue;
    objects.push({depth:v.x+v.y,paint(){
     const a=W(v.x,v.y),b=W(q.x,q.y);line(c,[[a[0],a[1]-1],[a[0],a[1]-7]],'#717f79',2.2);
     line(c,[[a[0],a[1]-7],[b[0],b[1]-7]],'#9aa490',1.6);
    }});
   }
  }
  for(const x of BRIDGES.keys()){for(const south of [false,true]){const v=bank(x,south),base=project(v.x,v.y);line(c,[base,[base[0]+46*sky.dx,base[1]+46*sky.dy]],'rgba(66,57,81,.22)',5);}}
  for(const x of BRIDGES.keys())objects.push({depth:x+(landY(RIVER)+landY(RIVER+1))/2,paint:()=>bridge(c,x)});
  for(const {id,u,point} of junctions){
   const [px,py]=point,ns=signal(id,'w',minute),ew=signal(id,'d',minute);
   objects.push({depth:u.x+u.y+.10,paint(){
    for(const [x,y,green] of [[px-11,py-3,ew.green],[px+11,py+1,ns.green]]){
     c.fillStyle='#737970';c.fillRect(x,y-15,2,16);c.fillStyle='#435954';c.fillRect(x-2,y-20,6,10);
     c.fillStyle=green?'#a7deab':'#e98772';c.fillRect(x-1,y-(green?15:19),4,3);}
   }});
   if(id%3===1){
    const f=ew.green?.16:Math.min(.92,(minute+(id*7%13)/10)%2.6/2.6);
    const x=px-15+f*28,y=py-5+f*11,walk=Math.sin(time*5+id)*1.3;
    objects.push({depth:u.x+u.y+.06,paint(){line(c,[[x-1,y-4],[x-2-walk,y]],'#566164',2);line(c,[[x+1,y-4],[x+2+walk,y]],'#566164',2);c.fillStyle=id%2?'#ad766a':'#6c8586';c.fillRect(x-2.5,y-10,5,7);c.fillStyle='#c7aa89';c.fillRect(x-2,y-14,4,4);}});
   }
  }
  for(const vehicle of traffic){
   const {x,y,key}=advanceCar(vehicle,minute);
   if(visible(x,y,40))objects.push({depth:x+y,paint:()=>car(c,x,y,key,vehicle.id,sky.night>.4)});
  }
  for(const row of [RIVER,RIVER+1]){const v=vertex(TUNNEL,row);objects.push({depth:v.x+v.y+.03,paint(){
   const [px,py]=W(v.x,v.y);c.save();c.translate(px,py);poly(c,[[-19,0],[-19,-14],[-10,-26],[13,-26],[20,-17],[20,0]],'#7d827a');poly(c,[[-12,0],[-12,-12],[-6,-18],[8,-18],[13,-11],[13,0]],'#394f55');line(c,[[-9,-14],[6,-17]],'#f5d99d',2);c.restore();
  }});}
  const underground=isTunnel(p.at,p.to)&&p.t>.08&&p.t<.92;
  objects.push({depth:pos.x+pos.y+.02,paint(){
   if(underground){const [x,y]=r;c.strokeStyle='#f7e6b0';c.setLineDash([4,3]);c.beginPath();c.arc(x,y,8,0,Math.PI*2);c.stroke();c.setLineDash([]);return;}
   const im=riderImage(theme,p.face==='a'||p.face==='s');
   c.save();c.translate(...r);poly(c,[[-17,1],[17,-2],[17+19*sky.dx,10*sky.dy],[-17+19*sky.dx,13*sky.dy]],'rgba(67,56,92,.27)');
   c.strokeStyle='#fbf2ce';c.lineWidth=2.3;c.beginPath();c.ellipse(0,2,22,8,0,0,Math.PI*2);c.stroke();
   if(im.complete&&im.naturalWidth){c.imageSmoothingEnabled=false;if(p.face==='a'||p.face==='s')c.scale(-1,1);c.drawImage(im,-25,-35,50,39);c.imageSmoothingEnabled=true;}
   else{c.fillStyle=themes[theme].color;c.fillRect(-6,-16,12,15);}c.restore();
  }});
  objects.sort((i,j)=>i.depth-j.depth).forEach(o=>o.paint());
  if(focus!=null){
   const n=node(focus),v=vertex(n.x,n.y),[x,y]=project(v.x,v.y);c.save();c.translate(x,y-8+Math.sin(time*3)*2);
   poly(c,[[0,0],[-6,-9],[0,-13],[6,-9]],'#fff0b6');c.strokeStyle='#536253';c.lineWidth=1;c.stroke();c.restore();
  }
  if(sky.dusk>.01){c.fillStyle='rgba(242,162,105,'+(.18*sky.dusk)+')';c.fillRect(camera[0],camera[1],w/zoom,h/zoom);}
  if(sky.night>.01){
   c.fillStyle='rgba(30,40,76,'+(.54*sky.night)+')';c.fillRect(camera[0],camera[1],w/zoom,h/zoom);
   for(const plot of selected){const spec=plan(plot);if(!plot.site||spec.green||['pearl','twins'].includes(spec.k))continue;
    const [xx,yy]=onPlot(plot,spec.x+.07,spec.y+spec.d,spec.h-9),[xx2,yy2]=onPlot(plot,spec.x+.17,spec.y+spec.d,spec.h-9);
    c.save();c.globalAlpha=sky.night*.78;c.transform(1,(yy2-yy)/(xx2-xx),0,1,xx,yy);c.fillStyle='#f6d298';c.fillRect(1,0,6,5);c.fillRect(10,0,5,5);c.restore();}
   for(const x of BRIDGES.keys()){const u=vertex(x,RIVER),v=vertex(x,RIVER+1);for(let y=u.y+.05;y<v.y-.05;y+=.30){const [xx,yy]=project(u.x+.105,y,9);
    c.fillStyle='rgba(255,219,159,'+sky.night+')';c.fillRect(xx-1.5,yy-1.5,3,3);}}
   for(let i=0;i<18;i++){const q=9.8+(i%5)*.13+Math.sin(time+i)*.024,v=bank(q,false).y+.17+(i%13)*.10;line(c,[W(q,v),W(q+.07,v)],'rgba(229,230,212,'+(.62*sky.night)+')',2);}
  }
  if(weather==='rain'){
   c.setTransform(dpr,0,0,dpr,0,0);c.fillStyle='rgba(69,91,112,.17)';c.fillRect(0,0,w,h);c.beginPath();
   for(let i=0;i<Math.min(105,w/9);i++){const x=(i*181.9-time*85+w*700)%w,y=(i*111.7+time*260)%h;c.moveTo(x,y);c.lineTo(x-2,y+7);}
   c.lineWidth=1;c.strokeStyle='rgba(213,228,225,.48)';c.stroke();
  }
 }
 return {draw,resize};
}
