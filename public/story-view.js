import {storyProp} from './story-props.js';
import {el,button} from './ui.js';

// Reuse the same pixel places as the delivery encounters.
export function storyCard(dialog,scene,{number,reply,answer,leave,pause,canDefer}){
 const page=el('article','story-card'),band=el('header','story-mast'),fig=el('figure','story-place'),img=el('img'),body=el('section','story-copy');
 img.src='/art/places/'+scene.art+'.png';img.alt='';fig.append(img,storyProp(number,scene));const title=el('h2','',scene.title);title.id='story-title';
 band.append(el('span','',number==null?'交餐之后':'站里的人　'+['一','二','三','四','五'][number]),button('暂停',pause,'story-pause'));
 body.append(band,title,el('p','story-speaker',scene.speaker));
 for(const line of reply?[reply]:scene.lines)body.append(el('p','story-line',line));
 const bar=el('div','story-answers');
 if(reply)bar.append(button('收好手记，继续',()=>leave(false),'action primary'));
 else for(const [i,o] of scene.options.entries())bar.append(button(o.label,()=>answer(o),'action'+(i?'':' primary')));
 if(!reply&&canDefer)bar.append(button('稍后再读',()=>leave(true),'story-later'));
 body.append(bar);page.append(fig,body);dialog.replaceChildren(page);
 if(!dialog.open)dialog.showModal();
 title.tabIndex=-1;title.focus({preventScroll:true});
}
