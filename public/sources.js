import {credits,eventCredits,makers,sourceLinks} from './credits.js';
import {el,link,disclosure} from './ui.js';
for(const [title,from,use,key] of [...credits,...eventCredits]){
 const group=disclosure(title,el('p','',from),el('p','',use));if(key)group.append(link(...sourceLinks[key]));document.querySelector('#credits').append(group);
}
for(const [name,detail,...refs] of makers){
 const group=disclosure(name,el('p','',detail));for(let i=0;i<refs.length;i+=2)group.append(link(refs[i],refs[i+1]));document.querySelector('#makers').append(group);
}
