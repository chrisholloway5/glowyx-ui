import { round } from "./chart-utils.js";
import type { VennMask } from "./venn-sets.js";

export interface VennCircle {
  x: number;
  y: number;
  r: number;
}

/** What lies in exactly the sets of `mask`. */
export interface VennRegion {
  area: number;
  /** An SVG path, with a hole where another circle lies inside. */
  path: string;
}

interface Arc {
  circle: VennCircle;
  /** Angles, in the direction in which the region lies on the inner side. */
  from: number;
  to: number;
}

const TURN = Math.PI * 2;
const hold = (value: number, least: number, most: number) => Math.min(most, Math.max(least, value));
const apart = (a: VennCircle, b: VennCircle) => Math.hypot(b.x - a.x, b.y - a.y);
const pointAt = ({ x, y, r }: VennCircle, angle: number) => ({
  x: x + r * Math.cos(angle),
  y: y + r * Math.sin(angle),
});

/** The edges of every region. Each piece of a circle between two crossings parts two of them. */
function edgesOf(circles: readonly VennCircle[]): Map<VennMask, Arc[]> {
  const regions = new Map<VennMask, Arc[]>();
  const add = (mask: VennMask, arc: Arc) => {
    if (mask > 0) regions.set(mask, [...(regions.get(mask) ?? []), arc]);
  };
  circles.forEach((circle, i) => {
    if (circle.r <= 0) return;
    const cuts = circles.flatMap((other, j) => {
      const d = apart(circle, other);
      if (i === j || d <= Math.abs(circle.r - other.r) || d >= circle.r + other.r) return [];
      const middle = Math.atan2(other.y - circle.y, other.x - circle.x);
      const half = Math.acos(
        hold((circle.r ** 2 + d ** 2 - other.r ** 2) / (2 * circle.r * d), -1, 1),
      );
      return [middle - half, middle + half].map((angle) => (angle + 2 * TURN) % TURN);
    });
    cuts.sort((a, b) => a - b);
    const starts = cuts.length > 0 ? cuts : [0];
    starts.forEach((from, k) => {
      const to = starts[k + 1] ?? (starts[0] as number) + TURN;
      if (to - from < 1e-9) return;
      const middle = pointAt(circle, (from + to) / 2);
      const around = circles.reduce((mask, other, j) => {
        if (i === j || other.r <= 0) return mask;
        const deep = other.r - Math.hypot(middle.x - other.x, middle.y - other.y);
        // Of two circles that are the same, the second one lies inside the first.
        const isInside = Math.abs(deep) < 1e-9 * other.r ? j < i : deep > 0;
        return isInside ? mask | (1 << j) : mask;
      }, 0);
      add(around | (1 << i), { circle, from, to });
      add(around, { circle, from: to, to: from });
    });
  });
  return regions;
}

/** Twice what an edge adds to the area of its region, by Green's theorem. */
const sweep = ({ circle: { x, y, r }, from, to }: Arc) =>
  r * r * (to - from) +
  r * x * (Math.sin(to) - Math.sin(from)) -
  r * y * (Math.cos(to) - Math.cos(from));
const areaOf = (arcs: readonly Arc[]) => arcs.reduce((sum, arc) => sum + sweep(arc), 0) / 2;

/** The regions that circles divide the plane into, by their masks. One that isn't there has no entry. */
export function vennRegions(circles: readonly VennCircle[]): Map<VennMask, VennRegion> {
  const regions = new Map<VennMask, VennRegion>();
  for (const [mask, arcs] of edgesOf(circles)) {
    const area = areaOf(arcs);
    if (area < 1e-9) continue;
    const left = [...arcs];
    let path = "";
    let end: { x: number; y: number } | null = null;
    while (left.length > 0) {
      const gap = ({ circle, from }: Arc) => {
        const start = pointAt(circle, from);
        return end ? Math.hypot(start.x - end.x, start.y - end.y) : 0;
      };
      // Two edges meet at one crossing, up to float noise.
      let next = left.findIndex((arc) => gap(arc) < 1e-6 * arc.circle.r);
      if (end === null || next < 0) {
        next = 0;
        end = null;
      }
      const [arc] = left.splice(next, 1) as [Arc];
      const { circle, from, to } = arc;
      if (!end) {
        const start = pointAt(circle, from);
        path += `${path ? "Z" : ""}M${round(start.x)} ${round(start.y)}`;
      }
      // In two halves: an SVG arc can't be a whole circle.
      for (const angle of [(from + to) / 2, to]) {
        end = pointAt(circle, angle);
        path += `A${round(circle.r)} ${round(circle.r)} 0 0 ${to > from ? 1 : 0} ${round(end.x)} ${round(end.y)}`;
      }
    }
    regions.set(mask, { area, path: `${path}Z` });
  }
  return regions;
}

/** What two circles have in common at a distance. */
function lens(a: number, b: number, d: number): number {
  const arcs = edgesOf([
    { x: 0, y: 0, r: a },
    { x: d, y: 0, r: b },
  ]).get(3);
  return arcs ? areaOf(arcs) : 0;
}

/** How far apart two circles stand that share so much. */
function distance(a: number, b: number, shared: number): number {
  // Nothing in common: apart. All of one: well inside, but not in the middle, or its ring would have no room for a number.
  if (shared <= 0) return (a + b) * 1.06;
  if (shared >= Math.PI * Math.min(a, b) ** 2 * (1 - 1e-9)) return Math.abs(a - b) * 0.6;
  let [near, far] = [Math.abs(a - b), a + b];
  for (let i = 0; i < 48; i++) {
    const middle = (near + far) / 2;
    if (lens(a, b, middle) > shared) near = middle;
    else far = middle;
  }
  return (near + far) / 2;
}

/**
 * Circles whose areas are the sizes of the sets. `sizes` and `parts` come from `vennNumbers`. One and two are exact. Three
 * begin with exact pairs, and move as long as the seven parts come nearer to their numbers.
 */
export function vennCircles(sizes: readonly number[], parts: readonly number[]): VennCircle[] {
  const count = Math.log2(sizes.length);
  const [a = 0, b = 0, c = 0] = Array.from({ length: count }, (_, i) =>
    Math.sqrt((sizes[1 << i] as number) / Math.PI),
  );
  if (count === 0) return [];
  const between = distance(a, b, sizes[3] ?? 0);
  if (count === 1) return [{ x: 0, y: 0, r: a }];
  const place = ([d, x, y]: readonly [number, number, number]): VennCircle[] => [
    { x: 0, y: 0, r: a },
    { x: d, y: 0, r: b },
    ...(count > 2 ? [{ x, y, r: c }] : []),
  ];
  if (count === 2) return place([between, 0, 0]);

  const [toA, toB] = [distance(a, c, sizes[5] as number), distance(b, c, sizes[6] as number)];
  const along =
    between > 0 ? hold((between ** 2 + toA ** 2 - toB ** 2) / (2 * between), -toA, toA) : toA;
  let best: [number, number, number] = [
    between,
    along,
    Math.sqrt(Math.max(0, toA ** 2 - along ** 2)),
  ];
  const total = parts.reduce((sum, part) => sum + part, 0);
  const errorOf = (at: readonly [number, number, number]) => {
    const edges = edgesOf(place(at));
    return parts.reduce((sum, part, mask) => {
      const arcs = edges.get(mask);
      return sum + ((arcs ? areaOf(arcs) : 0) - (mask > 0 ? part : 0)) ** 2;
    }, 0);
  };
  let error = errorOf(best);
  // A thousandth of everything is less than a pixel. The steps end after a few hundred.
  const enough = (total / 1000) ** 2;
  let step = Math.max(a, b, c) / 5;
  const least = step / 2000;
  while (error > enough && step > least) {
    let better = false;
    for (const [i, sign] of [
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [2, 1],
      [2, -1],
    ] as const) {
      const next: [number, number, number] = [...best];
      next[i] += sign * step;
      const now = errorOf(next);
      if (now < error) {
        [best, error, better] = [next, now, true];
      }
    }
    if (!better) step /= 2;
  }
  return place(best);
}

/** The textbook picture: equal circles, each in reach of all others. */
export function equalCircles(count: number): VennCircle[] {
  const d = count > 2 ? 1.08 : 1;
  return [
    { x: 0, y: 0, r: 1 },
    { x: d, y: 0, r: 1 },
    { x: d / 2, y: (d * Math.sqrt(3)) / 2, r: 1 },
  ].slice(0, count);
}

export interface VennPicture {
  circles: VennCircle[];
  /** The parts to name: those with a number, and those that are to be seen all the same, though nothing is in them. */
  masks: VennMask[];
  /** Whether a part is drawn more than a tenth off its number, and by more than anybody could overlook. */
  approximate: boolean;
}

/** Circles for the numbers of `vennNumbers`, or equal ones, which have every part whatever is in it. */
export function vennPicture(
  sizes: readonly number[],
  parts: readonly number[],
  proportional: boolean,
): VennPicture {
  const masks = parts.map((_, mask) => mask).slice(1);
  if (!proportional) {
    return { circles: equalCircles(Math.log2(sizes.length)), masks, approximate: false };
  }
  const circles = vennCircles(sizes, parts);
  const regions = vennRegions(circles);
  const least = parts.reduce((sum, part) => sum + part, 0) / 100;
  const partOf = (mask: VennMask) => parts[mask] as number;
  const areaAt = (mask: VennMask) => regions.get(mask)?.area ?? 0;
  return {
    circles,
    masks: masks.filter((mask) => partOf(mask) > 0 || areaAt(mask) > least),
    approximate: masks.some(
      (mask) => Math.abs(areaAt(mask) - partOf(mask)) > Math.max(partOf(mask) / 10, least),
    ),
  };
}
