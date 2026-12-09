// A workday starts at 07:00. Its overnight minutes continue past 1440 until the next opening.
export const DAY_MINUTES = 1440;
export const OPEN = 7 * 60;
export const CLOSE = 22 * 60;
export const NEXT_OPEN = DAY_MINUTES + OPEN;
export const REAL_MINUTES_PER_DAY = 60;
export const MINUTES_PER_SECOND = DAY_MINUTES / (REAL_MINUTES_PER_DAY * 60);
export const workingHours = minute => minute >= OPEN && minute < CLOSE;

export function weatherSeed() {
  return Math.floor(Math.random() * 0x100000000);
}

function sample(seed, index) {
  let x = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x21f0aaad);
  x = Math.imul(x ^ (x >>> 15), 0x735a2d97);
  return (x ^ (x >>> 15)) >>> 0;
}

export function weatherAt(state) {
  const minute = (state.day - 1) * DAY_MINUTES + state.minute;
  let block = Math.floor(minute / 180);
  const start = block * 180 + sample(state.weatherSeed, 2 * block) % 75;
  if (minute < start) block--;
  return sample(state.weatherSeed, 2 * block + 1) % 5 === 0 ? 'rain' : 'clear';
}
