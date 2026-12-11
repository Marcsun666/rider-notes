// A few objects from the station, drawn on the same pixel grid as the street props.
export function storyProp(chapter,scene){
 const canvas=document.createElement('canvas');canvas.width=88;canvas.height=100;canvas.className='story-prop';
 const names=['孟姐的红皮本','写过时间的餐签','站群里转来的两段记录','孟姐标过入口的门牌图','留下署名的复核表'];
 canvas.setAttribute('role','img');canvas.setAttribute('aria-label',names[chapter]||'餐袋与送达回执');
 const c=canvas.getContext('2d'),ink='#344943',cream='#f5e7c6',paper='#dbceab',rust='#b7604c',dark='#783f35',gold='#dab273';
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 const lines=(x,y,lens,color,gap=5)=>lens.forEach((w,i)=>r(x,y+i*gap,w,2,color));
 const seal=(x,y)=>{r(x,y,12,11,rust);r(x+2,y+2,8,7,cream);r(x+4,y+4,4,3,rust);};
 r(10,85,70,4,'#243a375e');r(16,89,57,3,'#243a373a');
 if(chapter===0){
  r(13,23,47,62,dark);r(16,20,45,62,'#9f4f40');r(19,18,41,62,'#ba6b51');r(20,20,4,58,'#864d3d');
  r(26,26,27,13,cream);lines(29,29,[18,12],'#86816a',4);r(18,78,42,4,paper);r(20,82,40,2,'#74634c');
  r(39,49,26,36,cream);lines(42,54,[18,13,16,10],'#b0a68c');r(43,76,13,2,rust);r(67,40,3,37,gold);r(67,37,3,4,dark);r(68,77,1,5,ink);
 }else if(chapter===2){
  r(22,9,43,76,ink);r(19,13,48,68,ink);r(22,14,42,64,'#85998a');r(25,17,36,57,'#e3e3ca');
  r(36,12,13,2,'#8c9682');r(36,78,14,2,'#b4b7a0');r(25,18,36,8,'#6e8877');r(29,20,11,2,'#d5ddbf');
  r(28,30,6,6,rust);lines(37,31,[16,10],ink,3);r(29,41,29,18,cream);
  lines(31,44,[9,9],'#a29d85',5);r(43,43,11,3,'#7f9988');r(43,48,7,3,rust);r(40,63,16,6,'#acc4a7');
 }else if(chapter===3){
  r(10,25,64,53,ink);r(12,23,60,53,cream);r(15,27,16,45,'#cccfab');r(36,27,17,45,'#d9d6b3');r(57,27,11,45,'#bdc4a5');
  for(const [x,y,w,h] of [[16,31,10,6],[38,49,10,8],[59,32,7,12],[16,55,9,13],[42,30,7,6]])r(x,y,w,h,'#9aaf99');
  r(20,45,23,3,rust);r(40,39,3,9,rust);r(40,39,20,3,rust);r(56,36,5,5,dark);r(14,75,17,2,paper);
  for(const [x,y] of [[49,63],[57,66],[61,69]])r(x,y,5,5,'#806947');r(45,60,12,11,gold);r(48,63,6,5,ink);
 }else if(chapter===4){
  r(16,25,51,61,'#7d6651');r(14,22,50,61,'#947655');r(18,24,42,54,cream);r(28,18,23,8,ink);r(32,18,15,3,'#99a79a');
  lines(23,33,[29,22,27,17],'#aba389',5);for(const [x,y] of [[24,60],[27,57],[30,61],[33,58],[36,60]])r(x,y,4,2,ink);
  seal(44,62);r(67,35,3,39,rust);r(68,74,1,5,ink);
 }else{
  r(14,35,40,49,'#9d7550');r(17,31,36,49,'#be9665');r(21,26,28,9,'#b68c5f');r(25,19,19,4,ink);r(23,22,3,10,ink);r(42,22,3,10,ink);
  r(35,39,29,44,'#978469');r(33,36,28,45,cream);r(36,36,22,3,'#cfb78f');lines(37,44,[17,10,16,19],'#aaa18b');seal(45,64);
 }return canvas;
}
