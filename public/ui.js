export function el(tag,cls='',content){
 const n=document.createElement(tag);if(cls)n.className=cls;if(content!=null)n.textContent=content;return n;
}
export function button(label,run,cls='action'){
 const b=el('button',cls,label);b.type='button';b.onclick=run;return b;
}
export function link(label,href){const a=el('a','',label);a.href=href;if(!href.startsWith('/')){a.target='_blank';a.rel='noopener noreferrer';}return a;}
export function disclosure(title,...children){const group=el('details');group.append(el('summary','',title),...children);return group;}
export const money=n=>Number(n).toFixed(1).replace(/\.0$/,'');
export const code=id=>String(id).padStart(3,'0');
