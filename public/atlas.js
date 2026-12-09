import {COLS,ROWS,RIVER,vertex,bank,isTunnel,nodes,node,landY,position,sites,neighbor} from './city.js';
const NS='http://www.w3.org/2000/svg';
function add(parent,tag,attr,content){const n=document.createElementNS(NS,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);if(content)n.textContent=content;parent.append(n);return n;}
const point=(x,y)=>[17+x*28,20+y*25];
function coords(id){const n=node(id);const p=vertex(n.x,n.y);return point(p.x,p.y);}
export function drawMap(svg,p,nav,target,wide){
 const pos=position(p),xy=point(pos.x,pos.y);
 if(!svg.hasChildNodes()){
  svg.setAttribute('role','img');svg.setAttribute('aria-label','苏河街区导航，圆点为骑手，方旗为目的地');
  const defs=add(svg,'defs',{}),pattern=add(defs,'pattern',{id:'map-wood',width:96,height:65,patternUnits:'userSpaceOnUse'});
  add(pattern,'rect',{width:96,height:65,fill:'#ccd6b5'});
  add(pattern,'path',{d:'M5 35q15-23 31-10t35-2m-62 18q13-20 27-9t32-1',fill:'none',stroke:'#b7c6a3','stroke-width':1.25});
  add(pattern,'path',{d:'M8 14l3-6 3 6zm8 3 3-6 3 6zm44 36 4-8 4 8zm8 2 3-6 3 6z',fill:'#9eb397'});
  add(svg,'rect',{x:-550,y:-550,width:2100,height:1650,fill:'url(#map-wood)'});
  const rim=[];
  for(let x=0;x<COLS;x++)rim.push(vertex(x,0));for(let y=1;y<ROWS;y++)rim.push(vertex(COLS-1,y));
  for(let x=COLS-2;x>=0;x--)rim.push(vertex(x,ROWS-1));for(let y=ROWS-2;y>0;y--)rim.push(vertex(0,y));
  add(svg,'polygon',{points:rim.map(v=>point(v.x,v.y).join(',')).join(' '),fill:'#e9e7d7',stroke:'#bdc9aa','stroke-width':5});
  const cols=Array.from({length:COLS+52},(_,i)=>i-26);const shore=(x,south)=>{const v=bank(x,south);return point(v.x,v.y).join(',');};add(svg,'polygon',{points:[...cols.map(x=>shore(x,false)),...cols.slice().reverse().map(x=>shore(x,true))].join(' '),fill:'#9ec8c1'});
  for(const id of nodes){const [x,y]=coords(id);for(const k of ['s','d']){const next=neighbor(id,k);if(next===null)continue;
   const [u,v]=coords(next);add(svg,'line',{x1:x,y1:y,x2:u,y2:v,stroke:v-y>40?'#a9a594':'#c6c3af','stroke-width':4.5,'stroke-dasharray':isTunnel(id,next)?'3 4':'none'});}}
  for(const s of sites){const [x,y]=coords(s.id);add(svg,'rect',{x:x-5,y:y-7,width:5,height:4,fill:['pearl','twins'].includes(s.kind)?'#ab5665':s.kind==='shop'?'#bc8e6d':'#95a99b'});}
  const school=sites.find(s=>s.kind==='school'),[u,v]=coords(school.id);
  add(svg,'path',{d:'M'+(u-4)+','+(v-5)+'v-5l4-3 4 3v5z',fill:'#a65c55',stroke:'#fff1d9','stroke-width':1});
  add(svg,'text',{class:'map-school',x:u+6,y:v-5,fill:'#6a4941',stroke:'#efe9d9','stroke-width':2,'paint-order':'stroke',style:'font:10px Fusion,sans-serif'},school.name);
  add(svg,'path',{class:'trail',fill:'none',stroke:'#347b69','stroke-width':3.6,'stroke-linejoin':'round','stroke-linecap':'round'});
  add(svg,'path',{class:'flag',fill:'#a95543',stroke:'#fff3da','stroke-width':1.5});
  add(svg,'circle',{class:'me',r:4.3,fill:'#1b5f52',stroke:'#fff7d8','stroke-width':2});
 }
 let box='0 0 '+(34+(COLS-1)*28)+' '+(38+landY(ROWS-1)*25);
 if(nav&&!wide){const pts=[xy,...nav.path.slice(1).map(coords)],xs=pts.map(v=>v[0]),ys=pts.map(v=>v[1]),cx=(Math.min(...xs)+Math.max(...xs))/2,cy=(Math.min(...ys)+Math.max(...ys))/2;
 const h=Math.max(91,Math.max(...ys)-Math.min(...ys)+30,(Math.max(...xs)-Math.min(...xs)+32)*.76),w=h/.76;box=[cx-w/2,cy-h/2,w,h].join(' ');}
 svg.setAttribute('viewBox',box);
 svg.querySelector('.trail').setAttribute('d',nav?'M'+[xy,...nav.path.slice(1).map(coords)].map(v=>v.join(',')).join(' L'):'');
 const flag=svg.querySelector('.flag');if(target!=null){const [x,y]=coords(target);flag.setAttribute('d','M'+x+','+y+'v-14h10l-3,4 3,3h-10z');}else flag.setAttribute('d','');
 svg.querySelector('.me').setAttribute('cx',xy[0]);svg.querySelector('.me').setAttribute('cy',xy[1]);
}
export const makeMap=()=>document.createElementNS(NS,'svg');
