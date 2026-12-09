import {clock} from './city.js';
import {el,button,link,money} from './ui.js';
import {articleEdition,endings,memoryPicture} from './reflection.js';

// The photograph in the clipping is a still from the game's own location artwork.
export function showEnding(dialog,story,{save,leave,closeShift,offDuty,reduced}){
 const chapter=endings[story.goal]||endings[60],picture=story.picture||memoryPicture();
 const page=el('article','last-page');
 const top=el('header','last-mast'),stamp=el('p','last-stamp','骑手手记。／ 攒到 '+story.goal+' 元的那天');
 top.append(stamp,button('合上手记',leave,'last-close'));
 const hero=el('section','last-hero'),opening=el('div','last-opening');
 const amount=el('div','last-amount');amount.append(el('b','',String(story.goal)),el('span','','元'));
 const title=el('h1','',chapter.title);title.id='ending-title';
 const metrics=(story.fromOldSave?'旧档回看':'第 '+story.day+' 天')+(Number.isFinite(story.minute)?'　'+clock(story.minute):'');
 opening.append(el('p','last-date',metrics),amount,title,el('p','last-ledger','累计送达 '+story.count+' 单　·　余额 '+money(story.balance)+' 元'));
 const photo=el('figure','last-photo'),img=el('img');img.src=picture.src;img.alt=picture.caption;
 photo.append(img,el('figcaption','',picture.caption));hero.append(opening,photo);
 const memory=el('p','last-memory',story.memory);
 const witness=el('section','last-witness');witness.tabIndex=-1;
 const source=link('《外卖骑手，困在系统里》原文 ↗',articleEdition);
 witness.append(el('h2','','报道里的另一程'),el('p','last-by','《人物》　赖祐萱　／　'+chapter.section+'　／　2020'));
 if(chapter.quote)witness.append(el('blockquote','',chapter.quote));
 witness.append(el('p','',chapter.report),el('p','last-thought',chapter.thought),source);
 const noteBox=el('section','last-note'),prompt=el('label','',chapter.prompt),note=el('textarea','reflection-note');
 note.id='reflection-note';prompt.htmlFor=note.id;note.rows=2;note.maxLength=240;note.placeholder='在手记里留一句话（选填）';note.value=story.note||'';
 note.oninput=()=>{story.note=note.value;save();};noteBox.append(prompt,note);
 const actions=el('div','last-actions');actions.append(button(offDuty?'回到结账':'继续这一班',leave,'action primary'));
 if(!offDuty)actions.append(button('收工结账',closeShift));
 const review=button('往下读　↓',()=>{witness.focus({preventScroll:true});witness.scrollIntoView({behavior:reduced?'instant':'smooth',block:'start'});},'last-read');
 page.append(top,hero,memory,review,witness,noteBox,actions);
 dialog.replaceChildren(page);if(!dialog.open)dialog.showModal();dialog.scrollTop=0;
 top.querySelector('button').focus({preventScroll:true});
}
