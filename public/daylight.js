// A fixed spring day near Shanghai. East/north/up are projected into the same axes as the street map.
const rad=Math.PI/180,latitude=31.2*rad,declination=6*rad;
const clamp=v=>Math.max(0,Math.min(1,v));
const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t);};
export function daylight(minute,weather='clear'){
 const angle=(((minute%1440)+1440)%1440-720)*Math.PI/720;
 const east=-Math.cos(declination)*Math.sin(angle);
 const north=Math.cos(latitude)*Math.sin(declination)-Math.sin(latitude)*Math.cos(declination)*Math.cos(angle);
 const up=Math.sin(latitude)*Math.sin(declination)+Math.cos(latitude)*Math.cos(declination)*Math.cos(angle);
 const altitude=Math.asin(up)/rad,overcast=weather==='rain';
 const light=smooth(-10,10,altitude),night=1-light;
 const dusk=smooth(-8,1,altitude)*(1-smooth(2,24,altitude))*(overcast?.25:1);
 const direct=smooth(-1,12,altitude)*(overcast?.19:1);
 const scale=1/Math.max(.27,up);
 return {altitude,east,north,up,light,night,dusk,direct,morning:angle<0,
  dx:-(east+north)*scale*.68,dy:-(east-north)*scale*.34,
  lamps:1-smooth(-7,7,altitude),overcast};
}
const rgba=(rgb,a)=>'rgba('+rgb+','+a+')';
export function atmosphere(c,x,y,w,h,sky,strength=1,gradeNight=true){
 const {night,dusk,morning,overcast}=sky;
 if(gradeNight&&night>.001){
  const wash=c.createLinearGradient(x,y,x+w*.32,y+h);
  wash.addColorStop(0,rgba('39,53,91',night*.69*strength));wash.addColorStop(1,rgba('16,30,52',night*.78*strength));
  c.fillStyle=wash;c.fillRect(x,y,w,h);
 }
 if(dusk>.005){
  const edge=c.createLinearGradient(x+(morning?w:0),y,x+(morning?0:w),y+h*.7);
  edge.addColorStop(0,rgba(morning?'255,210,148':'255,167,112',dusk*.32*strength));
  edge.addColorStop(.54,rgba('239,177,148',dusk*.11*strength));edge.addColorStop(1,rgba('93,97,154',dusk*.16*strength));
  c.fillStyle=edge;c.fillRect(x,y,w,h);
 }
 if(overcast){c.fillStyle=rgba('86,112,131',(.10+.07*sky.light)*strength);c.fillRect(x,y,w,h);}
}
