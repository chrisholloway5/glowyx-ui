/*
 * The drawing of an animated icon as plain data. Kept free of "use client", of hooks and of anything
 * that runs on import, so that a server can draw an icon and a bundler can drop one nobody uses.
 *
 * Every drawing keeps to one grid, that of the still icons: 24 by 24 units, 2 of them clear at each
 * edge, round caps and joins, lines and corners of 2 units.
 */

/**
 * A movement of one part, for `element.animate`. It starts and ends at the rest pose, so an icon that
 * is stopped or never played is the plain drawing.
 */
export interface IconMotion {
  /** Each has its own easing where it needs one: one for the whole would bend the times of `drawOn`. */
  keyframes: Keyframe[];
  /** In ms, a wait inside the keyframes included. */
  duration: number;
  /** Ms at the rest pose before it starts. Default `0`. */
  delay?: number | undefined;
  /** The easing of the whole movement. Default `"linear"`. */
  easing?: string | undefined;
  /**
   * The point it turns or grows around, in units of the grid: `transform-origin` in px, with the
   * `transform-box` that an SVG part has by default, the view box. Not `fill-box`: a straight line has
   * a box without height, and Safari loses the box's centre when the page is zoomed.
   */
  origin?: readonly [x: number, y: number] | undefined;
}

/** One element of the drawing. */
export interface IconPart {
  shape: "path" | "circle" | "rect" | "line";
  /** Its attributes as React names them, in units of the grid. A part that `drawOn` moves needs `pathLength: 100`. */
  attrs: Readonly<Record<string, string | number>>;
  /** Marks a closed shape, which the duotone look tints. */
  fill?: boolean | undefined;
  motion?: IconMotion | undefined;
}

/** Longer than any line whose `pathLength` is 100, so that no second dash shows at its end. */
const dash = "100px 200px";

/**
 * A line that draws itself in `ms`, unseen until `delay` ms are over. The part needs `pathLength: 100`.
 *
 * The dash is in the keyframes alone, so the resting line is a plain one. The line is transparent
 * while it waits: the round end of a line of no length would show as a dot.
 */
export function drawOn(ms: number, delay = 0): IconMotion {
  const duration = ms + delay;
  const start = duration > 0 ? delay / duration : 0;
  const rest = { opacity: 1, strokeDasharray: "none", strokeDashoffset: "0px" };
  const undrawn = { opacity: 0, strokeDasharray: dash, strokeDashoffset: "101px" };
  return {
    duration,
    // Of two keyframes at one time the later one counts from there on: nothing fades in between.
    keyframes: [
      { ...rest, offset: 0 },
      { ...undrawn, offset: 0 },
      { ...undrawn, offset: start },
      { ...undrawn, opacity: 1, offset: start, easing: "ease-in-out" },
      { ...rest, strokeDasharray: dash, offset: 1 },
      { ...rest, offset: 1 },
    ],
  };
}

/*
 * `translate`, `rotate` and `scale` rather than `transform`, which would take the place of a
 * `transform` attribute the part has.
 */

/** Out by `x` and `y` units and back. */
export function nudge(x: number, y: number, ms: number): IconMotion {
  return {
    duration: ms,
    keyframes: [
      { translate: "0px 0px", easing: "ease-out" },
      { translate: `${x}px ${y}px`, offset: 0.4, easing: "ease-in-out" },
      { translate: "0px 0px" },
    ],
  };
}

/** Turns by `degrees` around `origin`. A whole turn goes round once; any other goes out and back. */
export function turn(
  degrees: number,
  ms: number,
  origin: readonly [x: number, y: number],
): IconMotion {
  const whole = degrees % 360 === 0;
  return {
    duration: ms,
    origin,
    keyframes: whole
      ? [{ rotate: "0deg", easing: "ease-in-out" }, { rotate: `${degrees}deg` }]
      : [
          { rotate: "0deg", easing: "ease-out" },
          { rotate: `${degrees}deg`, offset: 0.4, easing: "ease-in-out" },
          { rotate: "0deg" },
        ],
  };
}

/** Grows, or shrinks, to `scale` around `origin` and settles back. */
export function pop(
  scale: number,
  ms: number,
  origin: readonly [x: number, y: number],
): IconMotion {
  return {
    duration: ms,
    origin,
    keyframes: [
      { scale: "1", easing: "ease-out" },
      { scale: `${scale}`, offset: 0.4, easing: "ease-in-out" },
      { scale: "1" },
    ],
  };
}

/** How far each swing goes, of the first one. */
const swings = [1, -0.7, 0.4, -0.2];

/** Swings from `origin` like a pendulum that comes to rest, first by `degrees`. */
export function swing(
  degrees: number,
  ms: number,
  origin: readonly [x: number, y: number],
): IconMotion {
  const angles = [0, ...swings.map((share) => Number((degrees * share).toFixed(2))), 0];
  return {
    duration: ms,
    origin,
    keyframes: angles.map((angle) => ({ rotate: `${angle}deg`, easing: "ease-in-out" })),
  };
}
