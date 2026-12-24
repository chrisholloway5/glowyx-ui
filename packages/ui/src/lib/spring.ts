/** A number on a spring. Whoever moves something with it keeps it in a ref and draws `x`. */
export interface Spring {
  /** Where it is. */
  x: number;
  /** How fast it goes, a second. A thrown thing begins with the speed of the hand. */
  v: number;
}

export interface SpringOptions {
  /** How fast it is, in radians a second: 20 has 5% left to go after a quarter of a second. Default `20`. */
  rate?: number | undefined;
  /** 1 comes to rest without passing the target, less springs past it. Default `1`. */
  damping?: number | undefined;
}

export interface SpringRest {
  /** How near the target counts as there. Default `0.1`, which is for px. */
  near?: number | undefined;
  /** How slow counts as still, a second. Default `2`. */
  slow?: number | undefined;
}

/** The longest time one call moves it on, in seconds. A tab that comes back would fling it. */
const longest = 0.05;

/** A spring at rest. */
export function createSpring(at: number): Spring {
  return { x: at, v: 0 };
}

/**
 * Moves the spring on by `delta` seconds towards `target`, by changing it. It ends in the same place
 * at every frame rate. With reduced motion, set `x` to the target instead.
 *
 * A target that isn't a finite number leaves it where it is.
 */
export function stepSpring(
  spring: Spring,
  target: number,
  delta: number,
  { rate = 20, damping = 1 }: SpringOptions = {},
): void {
  if (!Number.isFinite(target) || !(delta > 0)) return;
  const time = Math.min(delta, longest);
  // One step for each frame would explode after a slow one, and feel stiffer on a fast screen. A stiff
  // spring takes finer ones still.
  const steps = Math.ceil(time * Math.max(240, 8 * rate * Math.max(1, damping)));
  const step = time / steps;
  for (let i = 0; i < steps; i++) {
    spring.v += (rate * rate * (target - spring.x) - 2 * damping * rate * spring.v) * step;
    spring.x += spring.v * step;
  }
}

/**
 * Whether it has come to rest. It then stands on the target exactly, because text that is left 0.03 px
 * off is blurred. The defaults are for px: an opacity or a scale needs a finer `near` and `slow`.
 */
export function springSettled(
  spring: Spring,
  target: number,
  { near = 0.1, slow = 2 }: SpringRest = {},
): boolean {
  // Nothing moves it towards such a target, and a loop that waits for it would never end.
  if (!Number.isFinite(target)) return true;
  if (Math.abs(spring.x - target) >= near || Math.abs(spring.v) >= slow) return false;
  spring.x = target;
  spring.v = 0;
  return true;
}
