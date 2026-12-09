// Each plot belongs to exactly one block. Its buildable boundary is the intersection
// of the four street half-planes, offset by the full curb width and a walking strip.
import {COLS,ROWS,RIVER,vertex,sites} from './city.js';
export const SX=144,SY=72,CURB_SETBACK=23;
export const iso=(x,y,z=0)=>[(x-y)*SX,(x+y)*SY-z];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1]];
function inset(corners){
 const lines=corners.map((a,i)=>{const d=minus(corners[(i+1)%4],a),len=Math.hypot(...d);
  return {a:[a[0]-d[1]*CURB_SETBACK/len,a[1]+d[0]*CURB_SETBACK/len],d};});
 return lines.map((n,i)=>{const p=lines[(i+3)%4],t=cross(minus(n.a,p.a),n.d)/cross(p.d,n.d);
  return [p.a[0]+p.d[0]*t,p.a[1]+p.d[1]*t];});
}
export function onPlot(plot,u,v,z=0){
 const [a,b,c,d]=plot.boundary;return [0,1].map(i=>(1-v)*((1-u)*a[i]+u*b[i])+v*((1-u)*d[i]+u*c[i])-(i?z:0));
}
const coords=(x,y)=>{const p=vertex(x,y);return iso(p.x,p.y);};
export const parcels=[];
const indexed=new Map();
for(let row=0;row<ROWS-1;row++)for(let col=0;col<COLS-1;col++){
 if(row===RIVER)continue;
 const corners=[coords(col,row),coords(col+1,row),coords(col+1,row+1),coords(col,row+1)];
 const boundary=inset(corners),seed=row*COLS+col,center=[0,1].map(i=>boundary.reduce((sum,p)=>sum+p[i],0)/4);
 const plot={col,row,seed,corners,boundary,center,site:null};
 parcels.push(plot);indexed.set(seed,plot);
}
function candidates(site){
 return [[-1,-1],[0,-1],[-1,0],[0,0]].map(([dx,dy])=>{
  const col=site.x+dx,row=site.y+dy;return col>=0&&row>=0&&col<COLS-1&&row<ROWS-1?indexed.get(row*COLS+col):null;
 }).filter(Boolean);
}
// Match every named entrance to an adjacent parcel, even when several shops share a junction's block.
const anchored=new Map();
function assign(site,seen){
 for(const plot of candidates(site)){if(seen.has(plot))continue;seen.add(plot);
  if(!plot.site||assign(plot.site,seen)){plot.site=site;anchored.set(site.id,plot);return true;}}
 return false;
}
for(const site of sites.slice().sort((a,b)=>candidates(a).length-candidates(b).length)){
 if(!assign(site,new Set()))throw Error('地点没有可用临街地块：'+site.name);
}
export const plotFor=id=>anchored.get(id);
