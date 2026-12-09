// Latitude rings, tower legs and the mast share the city's orthographic camera.
// x and y are ground pixels; z is height. Increasing z always rises vertically on screen.
export function drawPearl(c,origin,sun=0){
 const faces=[];
 const project=([x,y,z])=>[origin[0]+x-y,origin[1]+(x+y)*.5-z];
 const depth=v=>v[0]+v[1]+v[2];
 const unit=v=>{const l=Math.hypot(...v)||1;return v.map(t=>t/l);};
 const dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0);
 const light=unit([-.32+sun*.26,.70,1]);
 function face(pts,rgb,normal,strip=0){
  const factor=.78+.32*Math.max(-.48,dot(unit(normal),light))+strip;
  const color='rgb('+rgb.map(v=>Math.min(255,Math.max(0,Math.round(v*factor)))).join(',')+')';
  faces.push({pts:pts.map(project),d:pts.reduce((n,v)=>n+depth(v),0)/pts.length,color});
 }
 function tube(a,b,r0,r1,rgb,n=12){
  const steps=Math.max(1,Math.ceil((b[2]-a[2])/5));
  const at=f=>a.map((x,i)=>x+(b[i]-x)*f),radius=f=>r0+(r1-r0)*f;
  const rim=(v,r,angle)=>[v[0]+r*Math.cos(angle),v[1]+r*Math.sin(angle),v[2]];
  for(let j=0;j<n;j++){const t=j*Math.PI*2/n,u=(j+1)*Math.PI*2/n;
   for(let k=0;k<steps;k++){
    const f=k/steps,g=(k+1)/steps;
    face([rim(at(f),radius(f),t),rim(at(f),radius(f),u),rim(at(g),radius(g),u),rim(at(g),radius(g),t)],rgb,[Math.cos((t+u)/2),Math.sin((t+u)/2),.1]);
   }
  }
  const lid=Array.from({length:n},(_,j)=>[b[0]+r1*Math.cos(j*2*Math.PI/n),b[1]+r1*Math.sin(j*2*Math.PI/n),b[2]]);
  if(r1>0)face(lid,rgb,[0,0,1]);
 }
 function sphere(z,r,tones){
  const n=24,bands=12;
  const v=(t,p)=>[r*Math.cos(p)*Math.cos(t),r*Math.cos(p)*Math.sin(t),z+r*Math.sin(p)];
  for(let row=0;row<bands;row++)for(let j=0;j<n;j++){
   const t=j*2*Math.PI/n,u=(j+1)*2*Math.PI/n,p=-Math.PI/2+row*Math.PI/bands,q=p+Math.PI/bands;
   const k=(t+u)/2,l=(p+q)/2,normal=[Math.cos(l)*Math.cos(k),Math.cos(l)*Math.sin(k),Math.sin(l)];
   const pane=row===4||row===7?tones[1]:tones[0];face([v(t,p),v(u,p),v(u,q),v(t,q)],pane,normal,(j%6===2?.035:0));
  }
  for(const h of [-.34,.16]){const width=r*Math.sqrt(1-h*h);tube([0,0,z+r*h-.72],[0,0,z+r*h+.72],width+.3,width+.2,[212,189,171],24);}
 }
 tube([0,0,3],[0,0,7],23,21,[203,192,174],16);tube([0,0,7],[0,0,12],18,17,[170,153,147]);
 for(let j=0;j<3;j++){
  const a=j*Math.PI*2/3+.20,dx=Math.cos(a),dy=Math.sin(a);
  tube([dx*26,dy*26,5],[dx*26,dy*26,9],5,5,[192,180,165]);
  tube([dx*26,dy*26,9],[dx*5.5,dy*5.5,74],3.5,2.8,[211,199,189]);
  tube([dx*5.5,dy*5.5,15],[dx*5.5,dy*5.5,170],2.8,1.9,[208,198,191]);
 }
 tube([0,0,63],[0,0,191],3.6,2.2,[182,175,183]);
 for(let j=0;j<5;j++)sphere(99+j*12.1,3.6,[[181,131,144],[150,142,150]]);
 sphere(70,21.5,[[184,102,128],[131,125,150]]);
 sphere(166,14,[[193,115,138],[136,133,151]]);
 tube([0,0,177],[0,0,194],4.3,2.7,[208,200,190]);
 sphere(196,5.5,[[198,135,152],[157,143,157]]);
 tube([0,0,200],[0,0,228],2.2,.9,[198,174,164]);tube([0,0,228],[0,0,245],.95,.12,[151,135,137]);
 faces.sort((a,b)=>a.d-b.d);
 for(const f of faces){
  c.beginPath();f.pts.forEach((v,i)=>i?c.lineTo(...v):c.moveTo(...v));c.closePath();
  c.fillStyle=f.color;c.fill();c.strokeStyle=f.color;c.lineWidth=.48;c.stroke();
 }
}
