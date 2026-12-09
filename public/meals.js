import {spend} from './conditions.js';
import {cash} from './session.js';

export function mealOptions(state, kitchen = false) {
  const options = [];
  if (state.mealBox === 'home') options.push({id:'box', label:'吃自带的盒饭', minutes:12, cost:0});
  if (state.packedMeal) options.push({id:'packed', label:'吃刚打包的面', minutes:12, cost:0});
  if (kitchen && cash(state) >= 8) {
    options.push({id:'table', label:'点一碗阳春面，在店里吃', minutes:15, cost:8});
    if (!state.packedMeal) options.push({id:'pack', label:'买一份干拌面带走', minutes:4, cost:8});
  }
  options.push({id:'rest', label:'坐下歇会儿', minutes:20, cost:0});
  return options;
}

export function mealLabel(choice) {
  return choice.label+' · '+choice.cost+' 元 / '+choice.minutes+' 分钟';
}

export function takeBreak(state, id, kitchen) {
  const choice = mealOptions(state, kitchen).find(item => item.id === id);
  if (!choice) return null;
  const {minutes,cost} = choice;
  spend(state,minutes,false);
  if (cost) state.receipts.push({fee:-cost,note:id==='pack'?'打包干拌面':'堂食阳春面'});
  if (id === 'pack') {state.packedMeal=true;return '付了 8 元，干拌面打包好了。还没吃，饱腹没有变化。';}
  if (id === 'rest') {state.strain=Math.max(0,state.strain-52);return '坐了二十分钟，缓过来一些。';}
  if (id === 'box') state.mealBox=null;
  if (id === 'packed') state.packedMeal=false;
  state.lastMeal=state.minute;state.strain=Math.max(0,state.strain-15);
  return id==='table'?'付了 8 元，花十五分钟吃完一碗阳春面。':'打开饭盒，吃完这顿饭，花了十二分钟。';
}
