import {glow} from './illumination.js';

export function snow(c,w,h,t,reduced=false){
 c.save();
 const n=Math.min(100,Math.ceil(w*.075));
 for(let i=0;i<n;i++){
  const size=i%5===0?2.6:1.5,phase=reduced?0:t;
  const x=((i*89.7+phase*(7+i%9)+Math.sin(phase*.6+i)*8)% (w+10))-5;
  const y=(i*71.3+phase*(15+i%15))%(h+8)-4;
  c.fillStyle=i%3?'rgba(249,251,239,.79)':'rgba(210,229,226,.64)';
  c.fillRect(Math.round(x),Math.round(y),size,size);if(i%9===0)c.fillRect(Math.round(x)-1,Math.round(y)+1,size+2,1);
 }
 c.restore();
}
export function winterTree(c,x,y,scale,t,lamps=0){
 c.save();c.translate(x,y);c.scale(scale,scale);
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h);};
 rect(-3,-5,6,6,'#725541');rect(-10,-3,20,3,'#bbccc1');
 for(const [top,width] of [[-26,27],[-33,22],[-39,15]]){
  const height=width*.8;
  for(let row=0;row<height;row+=2){
   const r=Math.ceil((row+2)/height*width*.5);
   rect(-r,top+row,r*2,2,row<height*.24?'#baced0':row<height*.67?'#457969':'#2c6057');
  }
 }
 for(const [i,[dx,dy,col]] of [[-4,-26,'#ffbe7c'],[6,-21,'#f5d683'],[-7,-16,'#e7a58f'],[2,-32,'#ebc388'],[1,-13,'#f1ddad']].entries()){
  rect(dx,dy,2,2,col);if(lamps>.1)glow(c,dx+1,dy+1,5,lamps*(.66+.18*Math.sin(t+i)));
 }
 rect(-1,-43,3,6,'#ffdf95');rect(-3,-41,7,2,'#ffdf95');rect(6,-5,7,6,'#a9554c');rect(9,-5,1.5,6,'#e0bb80');c.restore();
}
