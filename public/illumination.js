// A local 2D visibility polygon. Each light casts toward nearby building corners and a round perimeter.
const tau=Math.PI*2;
function cross(ax,ay,bx,by){return ax*by-ay*bx;}
export function visibility(origin,radius,segments){
 const [ox,oy]=origin,angles=Array.from({length:24},(_,i)=>i*tau/24);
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
