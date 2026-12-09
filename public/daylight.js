// Solar altitude and twilight sampled continuously from the game's own clock.
export function daylight(minute){
 const phase=((minute%1440)+1440)%1440/1440*Math.PI*2;
 const sun=-Math.cos(phase),light=Math.max(0,Math.min(1,(sun+.14)/.5));
 const dusk=Math.max(0,1-Math.abs(sun)/.36);
 return {night:1-light,dusk,dx:Math.sin(phase)*1.12,dy:.23+(1-Math.abs(sun))*.38,light};
}
