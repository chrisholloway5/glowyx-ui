import { type Point, round } from "./chart-utils.js";

/** A stretch of a circle, in degrees: 0 is at 12 o'clock and they grow clockwise. */
export interface Arc {
  start: number;
  end: number;
}

/** A piece of a ring, or of a disc where `inner` is 0. Everything here turns around 0,0. */
export interface Sector extends Arc {
  inner: number;
  outer: number;
}

export interface ArcShape extends Sector {
  /** The space to leave between two neighbours: each gives up half of it, along its whole side. Default 0. */
  gap?: number | undefined;
  /**
   * The radius of the corners. `Infinity` rounds the ends of a ring fully. Default 0. A short piece has smaller corners,
   * which stand out over the round end of a track beneath it: clip the piece to the track's path.
   */
  corner?: number | undefined;
}

const TURN = 360;
/** Where rounding to three decimals would bring both ends of an arc to one point: all the way round. */
const WHOLE = TURN - 1e-3;

const radians = (degrees: number) => ((degrees % TURN) * Math.PI) / 180;
const degrees = (angle: number) => (angle * 180) / Math.PI;
/** A length, or 0 for a negative one and for NaN. */
const atLeastZero = (length: number) => Math.max(0, length || 0);
/** `Math.asin` in degrees, for a ratio that float noise may have put just outside -1 to 1. */
const asin = (ratio: number) => degrees(Math.asin(Math.min(1, Math.max(-1, ratio))));

/** The point at an angle, `radius` away from 0,0. y grows downwards, as in SVG. */
export function pointOnCircle(angle: number, radius: number): Point {
  // `+ 0` turns -0 into 0.
  return {
    x: round(radius * Math.sin(radians(angle))) + 0,
    y: round(-radius * Math.cos(radians(angle))) + 0,
  };
}

function written(angle: number, radius: number): string {
  const { x, y } = pointOnCircle(angle, radius);
  return `${x} ${y}`;
}

const arcTo = (radius: number, way: 0 | 1, angle: number) =>
  `A${round(radius)} ${round(radius)} 0 0 ${way} ${written(angle, radius)}`;

/**
 * An SVG arc around 0,0 from one angle to another, in stretches of a third of a turn at most. A browser works out the
 * centre from the two ends and the radius. Near half a turn, a rounded thousandth in them moves it by half a unit, and
 * past it an arc would need another flag.
 */
function turn(from: number, to: number, radius: number): string {
  const count = Math.max(1, Math.ceil(Math.abs(to - from) / 120));
  const way = to > from ? 1 : 0;
  return Array.from({ length: count }, (_, i) =>
    arcTo(radius, way, i === count - 1 ? to : from + ((to - from) * (i + 1)) / count),
  ).join("");
}

/**
 * A whole ring or disc, each circle in two halves: from a point to itself SVG draws nothing. The hole turns the other
 * way, so it stays open under any fill rule.
 */
function ringPath(inner: number, outer: number): string {
  const circle = (radius: number, way: 0 | 1) =>
    `M${written(0, radius)}${arcTo(radius, way, 180)}${arcTo(radius, way, 0)}Z`;
  return circle(outer, 1) + (round(inner) > 0 ? circle(inner, 0) : "");
}

/**
 * The outline of a slice or a piece of a ring, as an SVG path around 0,0; "" where there is nothing to draw.
 *
 * The gap has the same width at the hole as at the rim, and gives way in a thin slice: it never takes more than half
 * of one. Corners shrink where a slice is too narrow for them. All the way round there are no neighbours, so a whole
 * ring has neither.
 */
export function arcPath({ start, end, inner, outer, gap = 0, corner = 0 }: ArcShape): string {
  const sweep = Math.abs(end - start);
  const near = atLeastZero(Math.min(inner, outer));
  const far = Math.max(inner, outer);
  if (!(sweep > 0 && far > 0 && Number.isFinite(sweep + far))) return "";
  if (sweep >= WHOLE) return ringPath(near, far);

  const from = Math.min(start, end);
  const to = from + sweep;
  /** The sine of half the angle: how fast the sides part. Past half a turn a side no longer bounds the other. */
  const part = sweep < 180 ? Math.sin(radians(sweep / 2)) : 1;
  // Half the gap: how far each side moves in. Measured halfway between the hole and the rim.
  const side = Math.min(atLeastZero(gap), (radians(sweep) * (near + far)) / 4) / 2;
  const thickness = far - near;
  const wanted = Math.min(atLeastZero(corner), thickness / 2);

  // A round corner is a circle that touches a side and the rim (or the hole): its centre is `side + radius` from the
  // slice's edge. Each radius is the largest with which the two circles of a slice still stand side by side.
  const outerCorner = Math.min(wanted, atLeastZero((part * far - side) / (1 + part)));
  // Where the moved sides meet before they reach the hole, the slice ends in a point.
  const pointed = sweep <= 180 && near * part <= side;
  // Past half a turn, sides that would cross behind the middle stop beside it, and a small arc joins them.
  const hole = pointed ? 0 : Math.max(near, side);
  const innerCorner =
    pointed || hole > near || near === 0
      ? 0
      : Math.min(wanted, part < 1 ? atLeastZero((part * near - side) / (1 - part)) : wanted);

  const along = (radius: number, away: number) =>
    Math.sqrt(atLeastZero(radius * radius - away * away));
  /** The point where a corner leaves the side: `length` along it. */
  const onSide = (length: number, last: boolean) => {
    const off = degrees(Math.atan2(side, length));
    return written(last ? to - off : from + off, Math.hypot(side, length));
  };
  const bend = (radius: number, point: string) => {
    const r = round(radius);
    return `A${r} ${r} 0 0 1 ${point}`;
  };

  const rimOff = asin((side + outerCorner) / (far - outerCorner));
  const rimFrom = from + rimOff;
  const rimTo = Math.max(rimFrom, to - rimOff);
  let path: string;
  if (round(outerCorner) > 0) {
    const length = along(far - outerCorner, side + outerCorner);
    path = `M${onSide(length, false)}${bend(outerCorner, written(rimFrom, far))}${turn(rimFrom, rimTo, far)}${bend(outerCorner, onSide(length, true))}`;
  } else {
    path = `M${written(rimFrom, far)}${turn(rimFrom, rimTo, far)}`;
  }

  if (pointed) return `${path}L${written(from + sweep / 2, side / part)}Z`;
  if (hole === 0) return `${path}L0 0Z`;
  const holeOff = asin((side + innerCorner) / (hole + innerCorner));
  const holeFrom = from + holeOff;
  const holeTo = Math.max(holeFrom, to - holeOff);
  if (round(innerCorner) > 0) {
    const length = along(hole + innerCorner, side + innerCorner);
    return `${path}L${onSide(length, true)}${bend(innerCorner, written(holeTo, hole))}${turn(holeTo, holeFrom, hole)}${bend(innerCorner, onSide(length, false))}Z`;
  }
  return `${path}L${written(holeTo, hole)}${turn(holeTo, holeFrom, hole)}Z`;
}

/** The index of the sector that holds a point, or null for none. On a border the earlier one counts. */
export function sectorAt(x: number, y: number, sectors: readonly Sector[]): number | null {
  const radius = Math.hypot(x, y);
  const angle = degrees(Math.atan2(x, -y));
  const index = sectors.findIndex(({ start, end, inner, outer }) => {
    const sweep = Math.abs(end - start);
    if (!(sweep > 0 && radius >= Math.min(inner, outer) && radius <= Math.max(inner, outer)))
      return false;
    const from = (((angle - Math.min(start, end)) % TURN) + TURN) % TURN;
    // Float noise may put a point on the first side just before it, which is nearly a turn away.
    return from <= sweep + 1e-9 || from >= TURN - 1e-9;
  });
  return index < 0 ? null : index;
}

/**
 * Spreads values over an arc, a stretch for each, in order. One that is positive gets at least `least` degrees, taken
 * from the larger ones by their size; when all need more than there is, they get the same. Any other value, null and
 * NaN too, gets an empty stretch at its place. Where any is positive, the stretches fill the arc from `from` to `to`.
 */
export function shareAngles(
  values: readonly (number | null)[],
  {
    from = 0,
    to = TURN,
    least = 0,
  }: { from?: number | undefined; to?: number | undefined; least?: number | undefined } = {},
): Arc[] {
  const sizes = Array.from(values, (value) =>
    typeof value === "number" && Number.isFinite(value) ? atLeastZero(value) : 0,
  );
  const largest = sizes.reduce((max, size) => Math.max(max, size), 0);
  const span = Math.abs(to - from);
  const way = to < from ? -1 : 1;

  // As parts of the largest, so that no sum of huge values is Infinity.
  const parts = sizes.map((size) => (size > 0 ? size / largest : 0));
  const order = sizes.flatMap((size, i) => (size > 0 ? [i] : []));
  order.sort((a, b) => (sizes[a] as number) - (sizes[b] as number));
  const share = Math.min(atLeastZero(least), order.length > 0 ? span / order.length : 0);

  // From the smallest up, whoever would get less than the least is given it. The rest share what is left.
  let room = span;
  let sum = order.reduce((total, i) => total + (parts[i] as number), 0);
  const angles = parts.map(() => 0);
  let raised = 0;
  for (const i of order) {
    const part = parts[i] as number;
    if (sum > 0 && (part / sum) * room >= share) break;
    angles[i] = share;
    room = Math.max(0, room - share);
    sum -= part;
    raised += 1;
  }
  // Added up again: what the subtractions left over is noise.
  const others = order.slice(raised);
  sum = others.reduce((total, i) => total + (parts[i] as number), 0);
  for (const i of others) angles[i] = ((parts[i] as number) / sum) * room;

  /** From the last one with a size on, all end exactly at `to`, whatever the sum's rounding says. */
  const last = sizes.reduce((found, size, i) => (size > 0 ? i : found), Number.POSITIVE_INFINITY);
  let at = 0;
  let start = from;
  return angles.map((angle, i) => {
    at = Math.min(span, at + angle);
    const arc = { start, end: i >= last ? to : from + way * at };
    start = arc.end;
    return arc;
  });
}
