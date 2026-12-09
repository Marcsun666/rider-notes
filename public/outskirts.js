import {COLS, ROWS, RIVER, vertex} from './city.js';
import {iso, SX, SY} from './parcels.js';

const clamp = n => Math.max(0, Math.min(1, n));
const beyond = (x,y) => Math.max(-x, x-COLS+1, -y, y-ROWS+1, 0);
const riverDistance = y => Math.max(RIVER-y, y-RIVER-1, 0);
const smooth = n => {const t=clamp(n);return t*t*(3-2*t);};
const cells = new Map(), trees = new Map();

function noise(x,y,n) {
  let a = Math.imul(x,73856093) ^ Math.imul(y,19349663) ^ Math.imul(n,83492791);
  a = Math.imul(a^(a>>>16),0x45d9f3b);
  return ((a^(a>>>16))>>>0)/4294967296;
}
export function heightAt(x,y) {
  const foothills = smooth((beyond(x,y)-.45)/3.0)*smooth(riverDistance(y)/2.4);
  const ridge = .5+.5*Math.cos(x*.63-y*.7+.8*Math.sin(y*.57));
  const spine = .5+.5*Math.sin(x*.71+y*.55);
  return foothills*(42+ridge*117+spine*62);
}
function ground(x,y) {
  const p=vertex(x,y),z=heightAt(x,y);
  return {p:iso(p.x,p.y,z),z};
}
function polygon(c,pts,fill) {
  c.fillStyle=fill;c.beginPath();c.moveTo(...pts[0]);
  for(let i=1;i<pts.length;i++)c.lineTo(...pts[i]);
  c.closePath();c.fill();
}
function face(points,dx,dy,tint) {
  const h=points.reduce((s,v)=>s+v.z,0)/points.length;
  // Olive floodplain gives way to blue-green high ridges; the two slopes catch different light.
  const high=clamp(h/142),base=[163-54*high,181-33*high,138+4*high];
  const palette=[];
  for(let i=0;i<9;i++){
    const shade=(dx*(i-4)/4+dy*.66)*.44+tint;
    palette.push('rgb('+base.map(v=>Math.round(v+Math.max(-36,Math.min(27,shade)))).join(',')+')');
  }
  return {points:points.map(v=>v.p),palette};
}
function treeArt(kind) {
  if(trees.has(kind))return trees.get(kind);
  const sprite=document.createElement('canvas');sprite.width=38;sprite.height=54;
  const c=sprite.getContext('2d');
  const p=(pts,fill)=>polygon(c,pts,fill);
  const dark=['#536f60','#4f7163','#5f7961','#6b7960'][kind%4];
  const mid=['#769071','#6e8c75','#85976e','#90966b'][kind%4];
  const lit=['#a1ad82','#91a88b','#abb480','#b4b181'][kind%4];
  c.fillStyle='#6e6c54';c.fillRect(18,32,4,19);c.fillStyle='#948764';c.fillRect(18,34,1,15);
  if(kind<2){
    for(const [top,base,half] of [[17,42,15],[9,32,12],[2,23,9]]){
      p([[18,top],[18+half,base-4],[21,base],[4+15-half,base-2]],mid);
      p([[18,top],[18+half,base-4],[21,base],[17,base-1],[21,base-6]],dark);
      c.fillStyle=lit;c.fillRect(15,top+9,3,2);c.fillRect(12,base-6,4,1);
    }
  }else{
    p([[4,22],[8,13],[12,12],[13,7],[23,5],[27,11],[32,14],[36,24],[33,33],[25,38],[14,39],[4,33],[2,27]],dark);
    p([[3,22],[9,14],[15,13],[15,8],[22,7],[27,12],[27,19],[31,22],[28,29],[18,32],[9,30],[4,33],[2,27]],mid);
    c.fillStyle=lit;c.fillRect(8,18,5,2);c.fillRect(16,11,6,2);c.fillRect(5,24,3,1);c.fillRect(20,23,4,2);
  }
  trees.set(kind,sprite);return sprite;
}

export function edgeCell(x,y) {
  if((x>=0&&x<COLS-1&&y>=0&&y<ROWS-1)||y===RIVER)return null;
  const key=x+','+y;if(cells.has(key))return cells.get(key);
  const a=ground(x,y),b=ground(x+1,y),d=ground(x,y+1),e=ground(x+1,y+1);
  const tint=(noise(x,y,1)-.5)*8;
  const faces=[face([a,b,d],b.z-a.z,d.z-a.z,tint),face([b,e,d],e.z-d.z,e.z-b.z,tint+1)];
  const grove=[],rise=heightAt(x+.5,y+.5);
  const density=rise>100?5:9+Math.floor(7*noise(x,y,4));
  for(let i=0;i<density;i++){
    const u=.06+.87*noise(x,y,3*i+7),v=.06+.87*noise(x,y,3*i+8);
    if(beyond(x+u,y+v)<.48||riverDistance(y+v)<.25)continue;
    const mix=(A,B,D)=>A+(B-A)*u+(D-A)*v;
    const point=[0,1].map(k=>u+v<=1?mix(a.p[k],b.p[k],d.p[k]):
      e.p[k]+(d.p[k]-e.p[k])*(1-u)+(b.p[k]-e.p[k])*(1-v));
    const variety=noise(x,y,3*i+9),z=heightAt(x+u,y+v);
    const kind=z>100?Math.floor(variety*2):Math.floor(variety*5);
    grove.push({point,kind,scale:.58+variety*.63,depth:u+v});
  }
  // A broken stone crest sits on the hillside; its footing follows the same triangular terrain.
  let crag=null;
  if(beyond(x+.5,y+.5)>1.9&&riverDistance(y+.5)>1.3&&noise(x,y,59)>.53){
    const px=(b.p[0]+d.p[0])/2,py=(b.p[1]+d.p[1])/2;
    const span=35+noise(x,y,60)*35,high=32+noise(x,y,61)*56;
    const foot=[[px-span,py],[px-span*.49,py+10],[px+span*.29,py+13],[px+span,py-3]];
    const peak=[px-span*.10,py-high],ridge=[px+span*.34,py-high*.66];
    crag=[[foot[0],foot[1],peak],[foot[1],foot[2],ridge,peak],[foot[2],foot[3],ridge],[foot[0],[px-span*.49,py-high*.51],peak]];
  }
  grove.sort((a,b)=>a.depth-b.depth);
  const xy=[a,b,d,e].map(v=>v.p);
  const result={faces,grove,crag,bounds:[Math.min(...xy.map(p=>p[0]))-30,Math.min(...xy.map(p=>p[1]))-95,Math.max(...xy.map(p=>p[0]))+30,Math.max(...xy.map(p=>p[1]))+18]};
  cells.set(key,result);return result;
}

export function drawOutskirts(c,left,top,w,h,sky) {
  const right=left+w,bottom=top+h,light=Math.round(clamp((sky.dx/1.12+1)/2)*8);
  // Inverse isometric projection, with room above each visible slope for its crown.
  const x0=Math.floor((left/SX+top/SY)/2)-2,x1=Math.ceil((right/SX+(bottom+320)/SY)/2)+2;
  const y0=Math.floor((top/SY-right/SX)/2)-4,y1=Math.ceil(((bottom+320)/SY-left/SX)/2)+2;
  if(x0>=0&&x1<COLS-1&&y0>=0&&y1<ROWS-1)return;
  c.save();c.imageSmoothingEnabled=false;c.lineWidth=.8;c.lineJoin='round';
  for(let sum=x0+y0;sum<=x1+y1;sum++)for(let x=Math.max(x0,sum-y1);x<=Math.min(x1,sum-y0);x++){
    const cell=edgeCell(x,sum-x);if(!cell)continue;
    const [l,t,r,b]=cell.bounds;if(r<left||l>right||b<top||t>bottom)continue;
    for(const f of cell.faces){const color=f.palette[light];polygon(c,f.points,color);c.strokeStyle=color;c.stroke();}
    const rocks=cell.crag,rockColor=sky.dx>0?['#9cae94','#7e9589','#637e77','#aab69b']:['#83988b','#99a995','#a6b29d','#758e81'];
    if(rocks)rocks.forEach((pts,i)=>polygon(c,pts,rockColor[i]));
    for(const {point:[px,py],scale,kind,depth} of cell.grove){
      if(rocks&&depth<1.14)continue;
      if(sky.direct>.02){
        const dx=scale*19*sky.dx,dy=scale*19*sky.dy;
        polygon(c,[[px-3,py],[px+3,py+1],[px+dx+5,py+dy+2],[px+dx-5,py+dy]],'rgba(49,72,65,'+sky.direct*.21+')');
      }
      c.drawImage(treeArt(kind),Math.round(px-19*scale),Math.round(py-51*scale),Math.round(38*scale),Math.round(54*scale));
    }
  }
  c.restore();
}
