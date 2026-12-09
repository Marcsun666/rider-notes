const absent = new Set(['quiet', 'meeting', 'desk']);
const waiting = new Set(['bell', 'gate', 'downstairs', 'lift']);

export function customerPresent(door, stage) {
  return !absent.has(door) && (!waiting.has(door) || stage > 0);
}

export function remoteDoor(door, stage = 0) {
  return absent.has(door) || (door === 'bell' && stage === 0);
}

export function contactPhase(state, id) {
  const order = state.orders.find(item => item.id === id);
  if (!order) return null;
  if (state.mode === 'city') {
    if (state.p.to === null && state.p.at === (order.picked ? order.to : order.from)) {
      return order.picked && remoteDoor(order.door) ? 'remote' : null;
    }
    return 'route';
  }
  const meeting = state.encounter;
  if (state.mode === 'meet' && meeting?.id === id && !meeting.shop && remoteDoor(order.door, meeting.stage)) return 'remote';
  return null;
}

export const arrivalText = {
  quiet: '餐放在门旁的矮凳上了，我没敲门。',
  meeting: '餐已经交给前台了，您方便时过去取就行。',
  bell: '我到门口了，没按门铃，您方便时出来拿。'
};
