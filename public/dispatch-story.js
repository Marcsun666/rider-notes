const option=(id,label)=>({id,label});
export function lateScene(r){
 const remote=['quiet','desk','meeting'].includes(r.door);
 return {speaker:remote?'顾客 · 订单留言':'收餐人 · 门口',title:'迟到的这一单',art:remote?'D09':'D16',
  lines:[remote?'交付后，手机上多了一条留言。':'顾客接过餐，看了一眼墙上的钟。',
   r.late>=6?'“我原来有半小时吃饭，刚才一直在等。能告诉我路上怎么了吗？”':'“刚刚看时间过了，还以为你找错了门。路上还顺利吗？”'],
  options:[option('explain',r.counterMinutes?'说说窗口等餐的 '+r.counterMinutes+' 分钟':'把约定和送到的时间说清楚'),option('listen','听听顾客这边耽误了什么'),option('leave',remote?'只回复「已送到」':'确认交付，先走了')]};
}
export function answerLate(r,choice){
 if(!r?.late||r.customerChoice||!lateScene(r).options.some(v=>v.id===choice))return null;
 r.customerChoice=choice;r.complaint=choice==='leave'&&r.late>=3;
 if(r.complaint)return '顾客把情况留给了站点。这条反馈待回访，处理前只能一次接一单。';
 if(choice==='listen')return '“孩子一会儿要上课，我得先把饭盛出来。谢谢你听我说。”这次回话记在订单里。';
 if(choice==='explain')return r.counterMinutes?'“原来你也在等。下回锅里还没好，先捎个信给我。”晚到记录保留，等餐时间可以复核。':'“我知道了，下次赶不上，先说一声。”两边的时间都留在了这张收据上。';
 return '顾客收了餐。这次晚到记入了服务记录。';
}
