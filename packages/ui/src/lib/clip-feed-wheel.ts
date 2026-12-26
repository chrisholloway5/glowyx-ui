/** Events that follow each other faster than this belong to one roll, in ms. */
const GAP = 100;
/** How long a step takes until the next one in the same direction may begin, in ms. */
const REST = 400;
/** How far a trackpad has to go before it counts, in px. One notch of a wheel is about 100. */
const ENOUGH = 30;
const NOTCH = 100;

/**
 * Turns a wheel and the long, fading roll of a trackpad into single steps: 1 down, -1 up, 0 for what
 * still belongs to the last one. The browser itself would pass several clips, or fall back to the same
 * one after a single notch.
 */
export function createWheelSteps(): (delta: number, now: number) => -1 | 0 | 1 {
  let last = Number.NEGATIVE_INFINITY;
  let rests = Number.NEGATIVE_INFINITY;
  let size = 0;
  let sum = 0;
  let isDone = false;
  let way: -1 | 0 | 1 = 0;
  return (delta, now) => {
    const length = Math.abs(delta);
    // A roll only fades. One that grows is a new one, and equal ones are the notches of a wheel.
    const grows = length >= NOTCH ? length >= size : length > size * 1.5 && length > 10;
    if (now - last > GAP || delta * sum < 0 || (isDone && now >= rests && grows)) {
      sum = 0;
      isDone = false;
    }
    last = now;
    size = length;
    sum += delta;
    const to = delta > 0 ? 1 : -1;
    if (isDone || Math.abs(sum) < ENOUGH || (now < rests && to === way)) return 0;
    isDone = true;
    rests = now + REST;
    way = to;
    return to;
  };
}
