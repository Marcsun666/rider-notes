import { events } from './event-catalog.js';
import { playScene } from './event-play.js';
import { storyScene } from './event-stories.js';
export { events };

const clone = (value) => JSON.parse(JSON.stringify(value));
const make = (tag, cls, label) => {
  const el = document.createElement(tag);
  el.className = cls;
  if (label != null) el.textContent = label;
  return el;
};

// Actions supplied to the painting layer and the accessible buttons share the same handlers.
export function openEvent(id, context) {
  if (!events[id]) throw new Error('未知场景 ' + id);
  const saved = context.localState ?? context.state?.eventState ?? (context.state?.id === id ? context.state : null);
  const local = saved?.id === id ? clone(saved) : { id, stage: 0, progress: 0, choice: '', feedback: '' };
  const live = { draft: '', conversation: [], busy: false, controller: null, lines: Array.isArray(local.drawing)?clone(local.drawing):[] };
  let host, current, closed = false;
  const tone = String(context.theme?.id ?? context.theme ?? '');
  const orange = /orange|taobao|橙|逃宝/i.test(tone);
  const red = /red|jingdong|京东|东京/i.test(tone);
  function update(patch, feedback) {
    if (closed) return;
    Object.assign(local, patch);
    if (feedback !== undefined) local.feedback = feedback;
    local.progress = (local.progress || 0) + 1;
    context.onChange?.(clone(local));
    draw();
  }
  function close() {
    if (closed) return false;
    closed = true;
    live.controller?.abort();
    live.conversation.length = 0;
    live.draft = '';
    live.lines.length = 0;
    return true;
  }
  function finish(note, minutes = 0, extra = {}) {
    if (close()) context.finish({ note, minutes, ...extra });
  }
  const api = {
    id, context, local, live, orange, red, update, finish,
    action: (key, label, run, disabled = false) => ({key, label, run, disabled}),
    set: (key, label, patch, feedback) => ({key, label, run: () => update(patch, feedback)}),
    done: (key, label, note, minutes, extra) => ({key, label, run: () => finish(note, minutes, extra)}),
    scene: (prompt, actions = [], widget = null, detail = '') => ({ prompt, actions, widget, detail }),
    redraw: () => { if (!closed) draw(); },
    isClosed: () => closed
  };
  function act(key, value) {
    if (closed) return;
    if (key === 'cancel') { if (close()) context.cancel(); return; }
    if (!current) current = playScene(api) || storyScene(api);
    const action = current.actions.find(a => a.key === key);
    if (action && !action.disabled) action.run(value);
    else if (current.widget?.respond) current.widget.respond(key, value);
  }
  function button(key, label, cls = 'action ev-action') {
    const b = make('button', cls, label);
    b.type = 'button';
    b.dataset.evKey = key;
    b.onclick = () => act(key);
    return b;
  }
  function draw() {
    if (closed) return;
    current = playScene(api) || storyScene(api);
    if (!host) return;
    const focused = host.contains(document.activeElement) ? document.activeElement.dataset.evKey : '';
    const pane = make('section','ev-pane');
    pane.setAttribute('aria-label',events[id].title);
    const top = make('div','ev-top');
    const prompt = make('p','ev-prompt',current.prompt);
    prompt.setAttribute('aria-live','polite');
    top.append(prompt);
    const exit = button('cancel','离开','ev-leave');
    exit.setAttribute('aria-label','离开当前场景，回到街上');
    top.append(exit);
    pane.append(top);
    if (current.detail) pane.append(make('div','ev-detail',current.detail));
    const w = current.widget;
    if (w?.type === 'range') {
      const wrap=make('label','ev-range');
      const out=make('span','ev-reading',w.format(w.value));
      const range=make('input','ev-slider');
      range.type='range';range.min=w.min;range.max=w.max;range.step=w.step ?? 1;range.value=w.value;
      range.setAttribute('aria-label',w.label); range.dataset.evKey='range';
      range.oninput=()=>{out.textContent=w.format(Number(range.value));};
      range.onchange=()=>act('range',Number(range.value));
      wrap.append(range,out);pane.append(wrap);
    } else if (w?.type === 'items' || w?.type === 'grid' || w?.type === 'order') {
      const list=make('div','ev-items ev-'+w.type);
      if(w.columns) list.style.setProperty('--ev-columns',String(w.columns));
      const chips=w.items.map((item,index)=>{
        const b=button('item:'+index,item.label,'ev-item');
        b.setAttribute('aria-pressed',String(Boolean(item.selected)));
        if(item.hint) b.setAttribute('aria-label',item.hint);
        if(w.type==='order'){
          b.draggable=true;
          b.ondragstart=e=>e.dataTransfer.setData('text/plain',String(index));
          b.ondragover=e=>e.preventDefault();
          b.ondrop=e=>{e.preventDefault();const raw=e.dataTransfer.getData('text/plain');if(/^\d+$/.test(raw))act('move',[Number(raw),index]);};
        }
        return b;
      });
      list.append(...chips);pane.append(list);
    } else if(w?.type==='input'){
      if(w.message) pane.append(make('p','ev-quote',w.message));
      const input=make('input','ev-input');input.type='text';input.maxLength=120;
      input.value=live.draft;input.placeholder=w.placeholder;input.setAttribute('aria-label',w.label);
      input.autocomplete='off';input.dataset.evKey='input';
      input.oninput=()=>{live.draft=input.value;};
      input.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();act('send');}});
      pane.append(input);
    } else if(w?.type==='ink'){
      const canvas=make('canvas','ev-paper');canvas.width=256;canvas.height=80;
      canvas.setAttribute('aria-label','在纸上画线，或用下方按键补一笔');
      const paint=canvas.getContext('2d');paint.fillStyle='#f1dec0';paint.fillRect(0,0,256,80);
      paint.strokeStyle='#285b54';paint.lineWidth=3;paint.lineCap='round';
      const stroke=(points)=>{paint.beginPath();points.forEach(([x,y],i)=>{if(i)paint.lineTo(x,y);else paint.moveTo(x,y);});paint.stroke();};
      (live.lines||[]).forEach(stroke);
      let points=null;
      const point=e=>{const r=canvas.getBoundingClientRect();return [Math.round((e.clientX-r.left)*256/r.width),Math.round((e.clientY-r.top)*80/r.height)];};
      canvas.onpointerdown=e=>{if(e.button!==0)return;if(live.lines.length>=24){context.notify?.('纸上的位置已经用完了，可以交给顾客。');return;}canvas.setPointerCapture(e.pointerId);points=[point(e)];};
      canvas.onpointermove=e=>{if(points&&points.length<48){points.push(point(e));stroke(points.slice(-2));}};
      canvas.onpointerup=e=>{if(points){points.push(point(e));(live.lines ||= []).push(points);points=null;act('ink');}};
      canvas.onpointercancel=()=>{points=null;};pane.append(canvas);
    }
    if(local.feedback){
      const feedback=make('div','ev-feedback',local.feedback);feedback.setAttribute('role','status');pane.append(feedback);
    }
    const bar=make('div','ev-actions');
    current.actions.forEach(a=>{const b=button(a.key,a.label);b.disabled=!!a.disabled;bar.append(b);});
    pane.append(bar);host.replaceChildren(pane);
    if(focused) Array.from(pane.querySelectorAll('[data-ev-key]')).find(e=>e.dataset.evKey===focused&&!e.disabled)?.focus({preventScroll:true});
  }
  return {
    render(container) {
      if(closed)return;
      host=container;
      const css=new URL('./event.css',import.meta.url).href;
      if(!document.getElementById('rider-event-styles')){const link=document.createElement('link');link.id='rider-event-styles';link.rel='stylesheet';link.href=css;document.head.append(link);}
      draw();
    },
    act,
    getState:()=>clone(local),
    destroy:()=>{close();host=null;current=null;}
  };
}
