// A local 2D visibility polygon. Each light casts toward nearby building corners and a round perimeter.
const tau=Math.PI*2;
const halos=new Map();
export function glow(c,x,y,radius,opacity,tint='255,201,125',flatten=1){
 if(opacity<.005)return;
 if(!halos.has(tint)){
  const sprite=document.createElement('canvas');sprite.width=sprite.height=64;
  const ctx=sprite.getContext('2d'),r=ctx.createRadialGradient(32,32,0,32,32,32);
  for(const [offset,a] of [[0,.92],[.12,.74],[.37,.34],[.7,.075],[1,0]])r.addColorStop(offset,'rgba('+tint+','+a+')');
  ctx.fillStyle=r;ctx.fillRect(0,0,64,64);halos.set(tint,sprite);
 }
 c.save();c.globalAlpha*=opacity;c.drawImage(halos.get(tint),x-radius,y-radius*flatten,radius*2,radius*2*flatten);c.restore();
}
function cross(ax,ay,bx,by){return ax*by-ay*bx;}
export function visibility(origin,radius,segments,extraAngles=[]){
 const [ox,oy]=origin,angles=Array.from({length:24},(_,i)=>i*tau/24).concat(extraAngles);
 for(const [a,b] of segments)for(const v of [a,b]){
  const angle=Math.atan2(v[1]-oy,v[0]-ox);angles.push(angle-.001,angle+.001);
 }
 return angles.sort((a,b)=>((a+tau)%tau)-((b+tau)%tau)).map(a=>{
  const dx=Math.cos(a),dy=Math.sin(a);let reach=radius;
  for(const [p,q] of segments){
   const sx=q[0]-p[0],sy=q[1]-p[1],den=cross(dx,dy,sx,sy);if(Math.abs(den)<.00001)continue;
   const px=p[0]-ox,py=p[1]-oy,t=cross(px,py,sx,sy)/den,u=cross(px,py,dx,dy)/den;
   if(t>.01&&t<reach&&u>=0&&u<=1)reach=t;
  }
  return [ox+reach*dx,oy+reach*dy];
 });
}
export function lampPool(c,origin,radius,corners,opacity){
 c.save();c.beginPath();corners.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.clip();
 const g=c.createRadialGradient(...origin,0,...origin,radius);g.addColorStop(0,'rgba(255,211,138,'+opacity+')');g.addColorStop(.45,'rgba(255,202,122,'+opacity*.55+')');g.addColorStop(1,'rgba(250,204,134,0)');
 c.fillStyle=g;c.fillRect(origin[0]-radius,origin[1]-radius,radius*2,radius*2);c.restore();
}

// Directional lamps emit into the visible sector. sample offsets include both sides of every occluding corner.
export function headlight(c,origin,target,radius,walls,power){
 const dx=target[0]-origin[0],dy=target[1]-origin[1],heading=Math.atan2(dy,dx),half=.32;
 const boundary=visibility(origin,radius,walls,[heading-half,heading,heading+half]);
 const inside=boundary.map(point=>{
  const a=Math.atan2(point[1]-origin[1],point[0]-origin[0])-heading;
  return {point,a:Math.atan2(Math.sin(a),Math.cos(a))};
 }).filter(v=>Math.abs(v.a)<=half+.00001).sort((a,b)=>a.a-b.a);
 if(inside.length<2)return;
 lampPool(c,origin,radius,[origin,...inside.map(v=>v.point)],power);
}
