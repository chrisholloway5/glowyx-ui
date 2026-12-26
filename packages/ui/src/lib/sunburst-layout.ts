import type { Sector } from "./arc-path.js";
import type { HierarchyRecord } from "./hierarchy-data.js";

/*
 * Where the slices of a sunburst lie. The plot is a square of 100 units around 0,0.
 *
 * A slice has a place in the whole tree, which stays when a branch is opened: from where to where it goes as a share of
 * the whole, and how deep it is. A view says which part of the tree fills the circle. Between two views lie others, and
 * a slice that is drawn by each of them in turn opens like a fan.
 */

/** Which part of the tree fills the circle, and how its rings lie. */
export interface SunburstView {
  /** Where the open branch begins and ends, as shares of the whole. */
  from: number;
  to: number;
  /** How deep the open branch is. The ring around the middle is a level deeper. */
  depth: number;
  /** The radius of the middle. */
  hole: number;
  /** How thick a ring is. */
  ring: number;
}

/** A slice's place in the whole tree. */
export interface SunburstPlace {
  from: number;
  to: number;
  depth: number;
}

/** Up to here the rings go. Outside lie the edges of slices that hold more. */
export const RIM = 48;
/** The radius of the middle for one ring, two, three, and more: with fewer, both the middle and the rings are larger. */
const holes = [26, 20, 16, 14] as const;

/** The middle and the thickness of so many rings. */
export function sunburstRings(count: number): { hole: number; ring: number } {
  const rings = Math.max(1, count);
  const hole = holes[Math.min(holes.length, rings) - 1] as number;
  return { hole, ring: (RIM - hole) / rings };
}

/** Where a record lies among all, by the values of what comes before it. */
export function sunburstPlace(record: HierarchyRecord<unknown>): SunburstPlace {
  const path: HierarchyRecord<unknown>[] = [];
  for (let at: HierarchyRecord<unknown> | null = record; at; at = at.parent) path.push(at);
  let from = 0;
  let to = 1;
  for (let i = path.length - 1; i > 0; i--) {
    const parent = path[i] as HierarchyRecord<unknown>;
    const child = path[i - 1] as HierarchyRecord<unknown>;
    let before = 0;
    for (const other of parent.children) {
      if (other === child) break;
      before += other.value;
    }
    const size = to - from;
    const start = from + size * Math.min(1, before / parent.value || 0);
    to = Math.min(to, start + size * Math.min(1, child.value / parent.value || 0));
    from = start;
  }
  return { from, to, depth: record.depth };
}

/** Where a slice is drawn in a view, or null for one that lies outside of it. */
export function sunburstSector(
  { from, to, depth }: SunburstPlace,
  view: SunburstView,
): Sector | null {
  const size = view.to - view.from;
  if (!(size > 0)) return null;
  const angle = (share: number) => Math.min(1, Math.max(0, (share - view.from) / size)) * 360;
  const [start, end] = [angle(from), angle(to)];
  const level = depth - view.depth;
  const radius = (at: number) => Math.min(RIM, view.hole + Math.max(0, at) * view.ring);
  const [inner, outer] = [radius(level - 1), radius(level)];
  return end > start && outer - inner > 1e-6 ? { start, end, inner, outer } : null;
}

/** The size of the names in rem, and how high a line of them is. */
const FONT = 0.6875;
const LINE = 0.8;
/** What stays free at each side of a name. */
const FREE = 0.18;

/**
 * About how wide a text is in rem: rather too much than too little. Chinese, Japanese and Korean signs are square, and
 * so are the widest letters.
 */
const widthOf = (text: string) =>
  Array.from(text).reduce(
    (sum, sign) =>
      sum + (/[MW@%\u2e80-\u{10ffff}]/u.test(sign) ? 1 : /[mw\p{Lu}]/u.test(sign) ? 0.85 : 0.56),
    0,
  ) * FONT;

export interface SunburstName {
  /** The middle of the name, in the units of the plot. */
  x: number;
  y: number;
  /** By how many degrees it is turned. Between -90 and 90, so it is never upside down. */
  turn: number;
  /** From which width of the plot on it has room, in rem. */
  need: number;
}

/** Turned by half a circle where it would stand on its head. */
const upright = (turn: number) => {
  const angle = ((((turn + 180) % 360) + 360) % 360) - 180;
  return angle > 90 ? angle - 180 : angle < -90 ? angle + 180 : angle;
};

/**
 * How a name stands in its slice: along the ring or from the middle outwards, whichever has room in the smaller plot. The
 * width that it needs is exact for the box around the text, which is an estimate itself.
 */
export function sunburstName(text: string, { start, end, inner, outer }: Sector): SunburstName {
  const width = widthOf(text);
  const middle = (inner + outer) / 2 / 100;
  const half = (Math.min(180, end - start) / 2) * (Math.PI / 180);
  const angle = (start + end) / 2;

  // Outwards: as long as the ring is thick, and at its inner end the slice is as wide as the text is high.
  const outwards = Math.max(
    (width + 2 * FREE) / ((outer - inner) / 100),
    ((LINE + FREE) / (2 * Math.sin(half)) + width / 2) / middle,
  );

  // Along: its lower side is inside the ring, its lower corners inside the slice, and its upper ones inside the circle.
  const rim = outer / 100;
  const a = rim * rim - middle * middle;
  const b = 2 * rim * FREE + middle * LINE;
  const c = (width * width + LINE * LINE) / 4 - FREE * FREE;
  const along = Math.max(
    (LINE / 2 + FREE) / (middle - inner / 100),
    (LINE / 2 + (width + FREE) / (2 * Math.tan(half))) / middle,
    (b + Math.sqrt(b * b + 4 * a * Math.max(0, c))) / (2 * a),
  );

  const [need, turn] =
    along <= outwards ? [along, upright(angle)] : [outwards, upright(angle - 90)];
  const way = angle * (Math.PI / 180);
  return { x: 100 * middle * Math.sin(way), y: -100 * middle * Math.cos(way), turn, need };
}
