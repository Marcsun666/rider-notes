import {BRIDGES,COLS,RIVER,vertex} from './city.js';
import {iso} from './parcels.js';
import {glow} from './illumination.js';

const halfWidth=.135;

function makeSpan(column){
 const north=vertex(column,RIVER),south=vertex(column,RIVER+1);
 const dx=south.x-north.x,dy=south.y-north.y,length=Math.hypot(dx,dy);
 const nx=dy/length,ny=-dx/length,rise=column===10?12:column===4?9:7;
 function point(side,t,above=0){
  // The surface meets both streets at grade. The road, wheel contact and lamps use this curve.
  const height=16*rise*t*t*(1-t)*(1-t);
  return iso(north.x+t*dx+side*nx,north.y+t*dy+side*ny,height+above);
 }
 return {column,point,nearSide:nx+ny>0?halfWidth:-halfWidth};
}
export const bridgeSpans=new Map([...BRIDGES.keys()].map(col=>[col,makeSpan(col)]));
export function onBridge(a,b,t){
 if(a==null||b==null||Math.abs(a-b)!==COLS||Math.floor(Math.min(a,b)/COLS)!==RIVER)return null;
 const span=bridgeSpans.get(a%COLS);
 return span?{span,t:a<b?t:1-t}:null;
}
function path(c,points,color,width){
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.strokeStyle=color;c.lineWidth=width;c.stroke();
}
function fill(c,points,color){
 c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
 c.closePath();c.fillStyle=color;c.fill();
}
function rail(c,span,side,night){
 const {point:P,column}=span,main=column===10,metal=main?'#a75550':column===4?'#758f80':'#698b88',rim=main?'#e3a27f':'#bdc7a9';
 const edge=z=>Array.from({length:17},(_,i)=>P(side,i/16,z));
 path(c,edge(1),metal,3);path(c,edge(8),rim,1.8);
 for(let i=0;i<=16;i++)path(c,[P(side,i/16,1),P(side,i/16,8)],metal,1.5);
 if(main){
  for(const t of [.18,.82]){
   path(c,[P(side,t,0),P(side,t,49)],metal,3.4);
   path(c,[P(side-.009,t,1),P(side-.009,t,47)],rim,1);
   for(const dir of [-1,1])for(const portion of [.45,.72,1]){
    const end=Math.min(.99,Math.max(.01,t+dir*.22*portion));
    path(c,[P(side,t,47*portion),P(side,end,8)],rim,1.35);
   }
  }
 }else if(column===4){
  const arch=t=>8+19*Math.sin(t*Math.PI);
  path(c,Array.from({length:17},(_,i)=>P(side,i/16,arch(i/16))),metal,3.3);
  for(let i=1;i<8;i++)path(c,[P(side,i/8,8),P(side,i/8,arch(i/8))],rim,1.8);
 }else{
  for(let i=0;i<8;i++)path(c,[P(side,i/8,8),P(side,(i+.5)/8,21),P(side,(i+1)/8,8)],metal,2.5);
 }
 if(night>.05){
  c.fillStyle='rgba(255,225,175,'+night+')';
  for(let i=1;i<16;i+=2){const [x,y]=P(side,i/16,9);glow(c,x,y,10,night*.82);c.fillRect(x-1.5,y-1.5,3,3);}
 }
}
export function drawBridgeDeck(c,span){
 const P=span.point,near=span.nearSide,far=-near;
 const curve=(side,z)=>Array.from({length:17},(_,i)=>P(side,i/16,z));
 for(const t of [.18,.82])fill(c,[P(far*.86,t,-2),P(near*.86,t,-2),P(near*.86,t,-13),P(far*.86,t,-13)],'#848b86');
 fill(c,[...curve(near,0),...curve(near,-3).reverse()],'#8b837e');
 fill(c,[...curve(far,0),...curve(near,0).reverse()],'#a49a98');
 c.save();c.setLineDash([8,13]);path(c,curve(0,.4),'#d5c3a7',1.1);c.restore();
}
export function drawBridgeBack(c,span,night){rail(c,span,-span.nearSide,night);}
export function drawBridgeFront(c,span,night){
 rail(c,span,span.nearSide,night);
 if(span.column===10)for(const t of [.18,.82])path(c,[span.point(-span.nearSide,t,46),span.point(span.nearSide,t,46)],'#a75550',3);
}
