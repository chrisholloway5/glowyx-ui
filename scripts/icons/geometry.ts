/**
 * The geometry under the icon scripts: lines, circular arcs and cubic curves on the 24 × 24 grid,
 * read from SVG path data or built from simple shapes, measured, turned, cut and written back.
 */

export type Point = readonly [x: number, y: number];

export type Segment =
  | { kind: "line"; from: Point; to: Point }
  | {
      kind: "arc";
      from: Point;
      to: Point;
      center: Point;
      radius: number;
      /** The angle it starts at and how far it goes, in radians, clockwise on the screen. */
      start: number;
      sweep: number;
    }
  | { kind: "cubic"; from: Point; to: Point; c1: Point; c2: Point };

export interface Subpath {
  segments: Segment[];
  closed: boolean;
}

/** The six numbers of an SVG matrix. */
export type Matrix = readonly [number, number, number, number, number, number];

const TAU = Math.PI * 2;

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
];
const onCircle = (center: Point, radius: number, angle: number): Point => [
  center[0] + radius * Math.cos(angle),
  center[1] + radius * Math.sin(angle),
];

export const line = (from: Point, to: Point): Segment => ({ kind: "line", from, to });

/** Part of a circle. Without `from` and `to` its ends are worked out from the angles. */
export function arc(
  center: Point,
  radius: number,
  start: number,
  sweep: number,
  from = onCircle(center, radius, start),
  to = onCircle(center, radius, start + sweep),
): Segment {
  return { kind: "arc", center, radius, start, sweep, from, to };
}

export function circle(cx: number, cy: number, r: number): Subpath {
  const left: Point = [cx - r, cy];
  const right: Point = [cx + r, cy];
  const segments = [
    arc([cx, cy], r, Math.PI, Math.PI, left, right),
    arc([cx, cy], r, 0, Math.PI, right, left),
  ];
  return { segments, closed: true };
}

/** How far a cubic's handles reach on a quarter of a circle. */
const KAPPA = 0.5522847498;

export function ellipse(cx: number, cy: number, rx: number, ry: number): Subpath {
  const at = (x: number, y: number): Point => [cx + x * rx, cy + y * ry];
  const quarter = (x0: number, y0: number, x1: number, y1: number): Segment => ({
    kind: "cubic",
    from: at(x0, y0),
    c1: at(x0 + x1 * KAPPA, y0 + y1 * KAPPA),
    c2: at(x1 + x0 * KAPPA, y1 + y0 * KAPPA),
    to: at(x1, y1),
  });
  const segments = [
    quarter(-1, 0, 0, -1),
    quarter(0, -1, 1, 0),
    quarter(1, 0, 0, 1),
    quarter(0, 1, -1, 0),
  ];
  return { segments, closed: true };
}

/** A point of a polyline, with the radius of its corner. */
export type Corner = readonly [x: number, y: number, r?: number];

/** Straight lines from point to point, each corner an exact arc of its own radius or of `r`. */
export function polyline(points: readonly Corner[], r: number, closed: boolean): Subpath {
  const count = points.length;
  const at = (index: number) => points[(index + count) % count] as Corner;
  const xy = (corner: Corner): Point => [corner[0], corner[1]];
  const segments: Segment[] = [];
  let first: Point | undefined;
  let last: Point | undefined;
  const reach = (to: Point) => {
    if (last && distance(last, to) > 1e-6) segments.push(line(last, to));
    first ??= to;
    last = to;
  };
  for (let index = 0; index < count; index++) {
    const corner = at(index);
    const here = xy(corner);
    const radius = corner[2] ?? r;
    const end = !closed && (index === 0 || index === count - 1);
    if (end || radius <= 0) {
      reach(here);
      continue;
    }
    const before = xy(at(index - 1));
    const after = xy(at(index + 1));
    const a = Math.atan2(before[1] - here[1], before[0] - here[0]);
    const b = Math.atan2(after[1] - here[1], after[0] - here[0]);
    // The angle between the two sides, from 0 (a spike) to π (no corner at all).
    let between = Math.abs(a - b);
    if (between > Math.PI) between = TAU - between;
    if (between > Math.PI - 1e-6) {
      reach(here);
      continue;
    }
    const back = radius / Math.tan(between / 2);
    const from = onCircle(here, back, a);
    const to = onCircle(here, back, b);
    let middle = (a + b) / 2;
    if (Math.abs(a - b) > Math.PI) middle += Math.PI;
    const center = onCircle(here, radius / Math.sin(between / 2), middle);
    const start = Math.atan2(from[1] - center[1], from[0] - center[0]);
    let sweep = Math.atan2(to[1] - center[1], to[0] - center[0]) - start;
    if (sweep > Math.PI) sweep -= TAU;
    if (sweep < -Math.PI) sweep += TAU;
    reach(from);
    segments.push(arc(center, radius, start, sweep, from, to));
    last = to;
  }
  if (closed && first) reach(first);
  return { segments, closed };
}

/** The sides that are too short for the corners at their ends, as "x,y to x,y". */
export function crampedSides(points: readonly Corner[], r: number, closed: boolean): string[] {
  const count = points.length;
  const setback = (index: number): number => {
    const corner = points[index] as Corner;
    if (!closed && (index === 0 || index === count - 1)) return 0;
    const before = points[(index - 1 + count) % count] as Corner;
    const after = points[(index + 1) % count] as Corner;
    let between = Math.abs(
      Math.atan2(before[1] - corner[1], before[0] - corner[0]) -
        Math.atan2(after[1] - corner[1], after[0] - corner[0]),
    );
    if (between > Math.PI) between = TAU - between;
    return between > Math.PI - 1e-6 ? 0 : (corner[2] ?? r) / Math.tan(between / 2);
  };
  const cramped: string[] = [];
  for (let index = 0; index < (closed ? count : count - 1); index++) {
    const next = (index + 1) % count;
    const a = points[index] as Corner;
    const b = points[next] as Corner;
    const length = Math.hypot(a[0] - b[0], a[1] - b[1]);
    if (setback(index) + setback(next) > length + 0.01) {
      cramped.push(`${a[0]},${a[1]} to ${b[0]},${b[1]}`);
    }
  }
  return cramped;
}

export function rect(x: number, y: number, w: number, h: number, r: number): Subpath {
  const corners: Point[] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h],
  ];
  return polyline(corners, Math.min(r, w / 2, h / 2), true);
}

const around = (cx: number, cy: number, radius: number, turn: number): Corner => {
  const [x, y] = onCircle([cx, cy], radius, (turn - 0.25) * TAU);
  return [x, y];
};

/** The corners of an even polygon, the first on top. */
export const polygonCorners = (cx: number, cy: number, radius: number, sides: number): Corner[] =>
  Array.from({ length: sides }, (_, index) => around(cx, cy, radius, index / sides));

/** The corners of a star, the first point on top. */
export const starCorners = (
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  points: number,
): Corner[] =>
  Array.from({ length: points * 2 }, (_, index) =>
    around(cx, cy, index % 2 === 0 ? outer : inner, index / points / 2),
  );

/** The corners of a gear, a tooth on top: teeth narrow a little towards their tips. */
export const cogCorners = (
  cx: number,
  cy: number,
  outer: number,
  inner: number,
  teeth: number,
): Corner[] =>
  Array.from({ length: teeth }, (_, tooth) =>
    (
      [
        [inner, -0.29],
        [outer, -0.18],
        [outer, 0.18],
        [inner, 0.29],
      ] as const
    ).map(([radius, off]) => around(cx, cy, radius, (tooth + off) / teeth)),
  ).flat();

/** An SVG path's elliptical arc: a true arc where it is circular, cubic curves where it isn't. */
function svgArc(
  from: Point,
  rx: number,
  ry: number,
  tilt: number,
  large: boolean,
  clockwise: boolean,
  to: Point,
): Segment[] {
  if (distance(from, to) < 1e-9) return [];
  if (rx === 0 || ry === 0) return [line(from, to)];
  const cos = Math.cos((tilt * Math.PI) / 180);
  const sin = Math.sin((tilt * Math.PI) / 180);
  // On the unit circle the arc is circular whatever its radii and tilt.
  const toUnit = ([x, y]: Point): Point => [(x * cos + y * sin) / rx, (y * cos - x * sin) / ry];
  const fromUnit = ([x, y]: Point): Point => [
    x * rx * cos - y * ry * sin,
    x * rx * sin + y * ry * cos,
  ];
  const a = toUnit(from);
  const b = toUnit(to);
  const half = distance(a, b) / 2;
  const grow = Math.max(1, half);
  const middle = mix(a, b, 0.5);
  const off = Math.sqrt(Math.max(0, grow * grow - half * half)) * (large === clockwise ? -1 : 1);
  const center: Point = [
    middle[0] - ((b[1] - a[1]) / (2 * half)) * off,
    middle[1] + ((b[0] - a[0]) / (2 * half)) * off,
  ];
  const start = Math.atan2(a[1] - center[1], a[0] - center[0]);
  let sweep = Math.atan2(b[1] - center[1], b[0] - center[0]) - start;
  if (clockwise && sweep < 0) sweep += TAU;
  if (!clockwise && sweep > 0) sweep -= TAU;
  if (Math.abs(rx - ry) < 1e-9) {
    const turned = (tilt * Math.PI) / 180;
    return [arc(fromUnit(center), rx * grow, start + turned, sweep, from, to)];
  }
  const parts = Math.ceil(Math.abs(sweep) / (Math.PI / 2) - 1e-9);
  const step = sweep / parts;
  const reach = (4 / 3) * Math.tan(step / 4) * grow;
  return Array.from({ length: parts }, (_, index) => {
    const a0 = start + step * index;
    const a1 = a0 + step;
    const p0 = onCircle(center, grow, a0);
    const p1 = onCircle(center, grow, a1);
    return {
      kind: "cubic" as const,
      from: index === 0 ? from : fromUnit(p0),
      c1: fromUnit([p0[0] - Math.sin(a0) * reach, p0[1] + Math.cos(a0) * reach]),
      c2: fromUnit([p1[0] + Math.sin(a1) * reach, p1[1] - Math.cos(a1) * reach]),
      to: index === parts - 1 ? to : fromUnit(p1),
    };
  });
}

const PARAMETERS: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, T: 2, A: 7 };

/** Every command of some path data with its numbers, repeated commands written out. */
export function pathCommands(d: string): { command: string; values: number[] }[] {
  const commands: { command: string; values: number[] }[] = [];
  for (const [, letter = "", rest = ""] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    // Exponents don't occur, so a letter always starts a command.
    const upper = letter.toUpperCase();
    if (upper === "Z") {
      commands.push({ command: letter, values: [] });
      continue;
    }
    const size = PARAMETERS[upper];
    if (!size) throw new Error(`"${letter}" isn't a path command`);
    const values: number[] = [];
    const number = /[\s,]*([+-]?(?:\d+\.?\d*|\.\d+))/y;
    const flag = /[\s,]*([01])/y;
    let at = 0;
    while (/\S/.test(rest.slice(at).replaceAll(",", " "))) {
      const place = values.length % 7;
      const pattern = upper === "A" && (place === 3 || place === 4) ? flag : number;
      pattern.lastIndex = at;
      const found = pattern.exec(rest);
      if (!found) throw new Error(`"${letter}${rest.trim()}" holds something that isn't a number`);
      values.push(Number(found[1]));
      at = pattern.lastIndex;
    }
    if (values.length === 0 || values.length % size !== 0) {
      throw new Error(`"${letter}${rest.trim()}" needs ${size} numbers, or a multiple`);
    }
    for (let index = 0; index < values.length; index += size) {
      let command = letter;
      if (index > 0 && upper === "M") command = letter === "M" ? "L" : "l";
      commands.push({ command, values: values.slice(index, index + size) });
    }
  }
  return commands;
}

/** SVG path data as subpaths. */
export function parsePath(d: string): Subpath[] {
  const subpaths: Subpath[] = [];
  let segments: Segment[] = [];
  let here: Point = [0, 0];
  let start: Point = [0, 0];
  let handle: Point | undefined;
  let handleOf = "";
  const finish = (closed: boolean) => {
    if (closed && distance(here, start) > 1e-6) segments.push(line(here, start));
    if (segments.length > 0) subpaths.push({ segments, closed });
    segments = [];
  };
  for (const { command, values } of pathCommands(d)) {
    const upper = command.toUpperCase();
    const relative = command !== upper;
    const n = (index: number) => values[index] as number;
    const point = (index: number): Point =>
      relative ? [here[0] + n(index), here[1] + n(index + 1)] : [n(index), n(index + 1)];
    const mirrored = (kind: string): Point =>
      handle && kind.includes(handleOf) ? [2 * here[0] - handle[0], 2 * here[1] - handle[1]] : here;
    let next: Point = here;
    let newHandle: Point | undefined;
    if (upper === "Z") {
      finish(true);
      here = start;
      handle = undefined;
      continue;
    }
    if (upper === "M") {
      finish(false);
      next = point(0);
      start = next;
    } else if (upper === "L") {
      next = point(0);
      segments.push(line(here, next));
    } else if (upper === "H") {
      next = [relative ? here[0] + n(0) : n(0), here[1]];
      segments.push(line(here, next));
    } else if (upper === "V") {
      next = [here[0], relative ? here[1] + n(0) : n(0)];
      segments.push(line(here, next));
    } else if (upper === "C" || upper === "S") {
      const c1 = upper === "C" ? point(0) : mirrored("CS");
      const c2 = point(upper === "C" ? 2 : 0);
      next = point(upper === "C" ? 4 : 2);
      segments.push({ kind: "cubic", from: here, c1, c2, to: next });
      newHandle = c2;
    } else if (upper === "Q" || upper === "T") {
      const q = upper === "Q" ? point(0) : mirrored("QT");
      next = point(upper === "Q" ? 2 : 0);
      segments.push(quadratic(here, q, next));
      newHandle = q;
    } else {
      next = point(5);
      segments.push(
        ...svgArc(here, Math.abs(n(0)), Math.abs(n(1)), n(2), n(3) === 1, n(4) === 1, next),
      );
    }
    here = next;
    handle = newHandle;
    handleOf = upper;
  }
  finish(false);
  return subpaths;
}

/** A quadratic curve, written as the cubic it equals. */
export const quadratic = (from: Point, q: Point, to: Point): Segment => ({
  kind: "cubic",
  from,
  c1: mix(from, q, 2 / 3),
  c2: mix(to, q, 2 / 3),
  to,
});

export function pointAt(segment: Segment, t: number): Point {
  if (t <= 0) return segment.from;
  if (t >= 1) return segment.to;
  if (segment.kind === "line") return mix(segment.from, segment.to, t);
  if (segment.kind === "arc") {
    return onCircle(segment.center, segment.radius, segment.start + segment.sweep * t);
  }
  const { from, c1, c2, to } = segment;
  const u = 1 - t;
  const at = (index: 0 | 1) =>
    u * u * u * from[index] +
    3 * u * u * t * c1[index] +
    3 * u * t * t * c2[index] +
    t * t * t * to[index];
  return [at(0), at(1)];
}

export function lengthOf(segment: Segment): number {
  if (segment.kind === "line") return distance(segment.from, segment.to);
  if (segment.kind === "arc") return Math.abs(segment.sweep) * segment.radius;
  let length = 0;
  let last = segment.from;
  for (let step = 1; step <= 16; step++) {
    const next = pointAt(segment, step / 16);
    length += distance(last, next);
    last = next;
  }
  return length;
}

export const subpathLength = (subpath: Subpath) =>
  subpath.segments.reduce((sum, segment) => sum + lengthOf(segment), 0);

/** The part of a segment between two moments of it. */
export function slice(segment: Segment, t0: number, t1: number): Segment {
  if (t0 <= 0 && t1 >= 1) return segment;
  const from = pointAt(segment, t0);
  const to = pointAt(segment, t1);
  if (segment.kind === "line") return line(from, to);
  if (segment.kind === "arc") {
    const { center, radius, start, sweep } = segment;
    return arc(center, radius, start + sweep * t0, sweep * (t1 - t0), from, to);
  }
  const slope = (t: number): Point => {
    const { from: a, c1: b, c2: c, to: d } = segment;
    const u = 1 - t;
    const at = (index: 0 | 1) =>
      3 * u * u * (b[index] - a[index]) +
      6 * u * t * (c[index] - b[index]) +
      3 * t * t * (d[index] - c[index]);
    return [at(0), at(1)];
  };
  const third = (t1 - t0) / 3;
  const a = slope(t0);
  const b = slope(t1);
  return {
    kind: "cubic",
    from,
    c1: [from[0] + a[0] * third, from[1] + a[1] * third],
    c2: [to[0] - b[0] * third, to[1] - b[1] * third],
    to,
  };
}

/** Points along a subpath, at most `step` apart. A closed one ends where it starts. */
export function sample(subpath: Subpath, step = 0.25): Point[] {
  const points: Point[] = [];
  for (const segment of subpath.segments) {
    if (points.length === 0) points.push(segment.from);
    const count = Math.max(1, Math.ceil(lengthOf(segment) / step));
    for (let index = 1; index <= count; index++) points.push(pointAt(segment, index / count));
  }
  return points;
}

/** The corners of a subpath as straight sides: whole lines, and curves in short steps. */
export function flatten(subpath: Subpath, step = 0.2): Point[] {
  const points: Point[] = [];
  for (const segment of subpath.segments) {
    if (points.length === 0) points.push(segment.from);
    const count = segment.kind === "line" ? 1 : Math.max(2, Math.ceil(lengthOf(segment) / step));
    for (let index = 1; index <= count; index++) points.push(pointAt(segment, index / count));
  }
  return points;
}

/** How far a point is from a line of points. */
export function distanceToPoints(point: Point, points: readonly Point[]): number {
  let least = Number.POSITIVE_INFINITY;
  for (let index = 0; index < points.length; index++) {
    const a = points[index] as Point;
    const b = points[index + 1] ?? a;
    const dx = b[0] - a[0];
    const dy = b[1] - a[1];
    const along = dx * dx + dy * dy;
    const t = along
      ? Math.min(1, Math.max(0, ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / along))
      : 0;
    least = Math.min(least, Math.hypot(point[0] - a[0] - dx * t, point[1] - a[1] - dy * t));
  }
  return least;
}

/** Whether a point lies inside closed outlines, an outline inside another being a hole. */
export function isInside(point: Point, outlines: readonly (readonly Point[])[]): boolean {
  let inside = false;
  for (const points of outlines) {
    for (let index = 0; index < points.length; index++) {
      const a = points[index] as Point;
      const b = points[(index + 1) % points.length] as Point;
      if (
        a[1] > point[1] !== b[1] > point[1] &&
        point[0] < ((b[0] - a[0]) * (point[1] - a[1])) / (b[1] - a[1]) + a[0]
      ) {
        inside = !inside;
      }
    }
  }
  return inside;
}

/** Turned by `degrees` clockwise around a point. */
export function turned(degrees: number, cx = 12, cy = 12): Matrix {
  const angle = (degrees * Math.PI) / 180;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [cos, sin, -sin, cos, cx - cos * cx + sin * cy, cy - sin * cx - cos * cy];
}
export const moved = (dx: number, dy: number): Matrix => [1, 0, 0, 1, dx, dy];
export const flipped = (axis: "x" | "y"): Matrix =>
  axis === "x" ? [-1, 0, 0, 1, 24, 0] : [1, 0, 0, -1, 0, 24];

/** Larger or smaller around a point. */
export const scaled = (by: number, cx: number, cy: number): Matrix => [
  by,
  0,
  0,
  by,
  cx - by * cx,
  cy - by * cy,
];

/** Applies a move, a turn, a flip or a scale. Anything that stretches one way would spoil the arcs. */
export function transform(subpaths: readonly Subpath[], m: Matrix): Subpath[] {
  const at = ([x, y]: Point): Point => [
    tidy(m[0] * x + m[2] * y + m[4]),
    tidy(m[1] * x + m[3] * y + m[5]),
  ];
  const area = m[0] * m[3] - m[1] * m[2];
  const mirrored = area < 0;
  const by = Math.sqrt(Math.abs(area));
  return subpaths.map((subpath) => ({
    closed: subpath.closed,
    segments: subpath.segments.map((segment): Segment => {
      const from = at(segment.from);
      const to = at(segment.to);
      if (segment.kind === "line") return { kind: "line", from, to };
      if (segment.kind === "cubic") {
        return { kind: "cubic", from, to, c1: at(segment.c1), c2: at(segment.c2) };
      }
      const center = at(segment.center);
      const start = Math.atan2(from[1] - center[1], from[0] - center[0]);
      return {
        ...segment,
        from,
        to,
        center,
        radius: tidy(segment.radius * by),
        start,
        sweep: mirrored ? -segment.sweep : segment.sweep,
      };
    }),
  }));
}
const tidy = (value: number) => Math.round(value * 1e6) / 1e6;

/**
 * The parts of some subpaths where `blocked` is false. Each cut is found to a thousandth of a unit;
 * leftovers shorter than `least` are dropped.
 */
export function keepWhere(
  subpaths: readonly Subpath[],
  blocked: (point: Point) => boolean,
  least = 0.75,
): Subpath[] {
  return subpaths.flatMap((subpath) => {
    const runs: Segment[][] = [];
    let run: Segment[] | undefined;
    let whole = true;
    for (const segment of subpath.segments) {
      const count = Math.max(2, Math.ceil(lengthOf(segment) / 0.1));
      let from = blocked(segment.from) ? undefined : 0;
      if (from === undefined) {
        run = undefined;
        whole = false;
      }
      for (let index = 1; index <= count; index++) {
        const off = blocked(pointAt(segment, index / count));
        if (off === (from === undefined)) continue;
        whole = false;
        let low = (index - 1) / count;
        let high = index / count;
        while ((high - low) * lengthOf(segment) > 0.001) {
          const middle = (low + high) / 2;
          if (blocked(pointAt(segment, middle)) === off) high = middle;
          else low = middle;
        }
        if (off) {
          if (!run) {
            run = [];
            runs.push(run);
          }
          run.push(slice(segment, from as number, low));
          run = undefined;
          from = undefined;
        } else {
          from = high;
        }
      }
      if (from !== undefined) {
        if (!run) {
          run = [];
          runs.push(run);
        }
        run.push(slice(segment, from, 1));
      }
    }
    if (whole) return [subpath];
    // A closed shape starts somewhere in the middle of what is left of it.
    const first = runs[0];
    const last = runs.at(-1);
    if (subpath.closed && first && last && first !== last) {
      const a = last.at(-1)?.to;
      const b = first[0]?.from;
      if (a && b && distance(a, b) < 1e-6) {
        runs[0] = [...last, ...first];
        runs.pop();
      }
    }
    return runs
      .map((segments): Subpath => ({ segments, closed: false }))
      .filter((left) => subpathLength(left) >= least);
  });
}

/** A number as short as path data allows it. */
function short(value: number, digits: number): string {
  const text = String(Number(value.toFixed(digits)));
  return text === "-0" ? "0" : text.replace(/^(-?)0\./, "$1.");
}

/** Numbers one after another, with a space only where two would run together. */
function joined(numbers: readonly string[]): string {
  let text = "";
  for (const number of numbers) {
    const last = text.match(/[\d.]*$/)?.[0] ?? "";
    const apart =
      text === "" || number.startsWith("-") || (number.startsWith(".") && last.includes("."));
    text += apart ? number : ` ${number}`;
  }
  return text;
}

const rounded = (point: Point, digits: number): Point => [
  Number(point[0].toFixed(digits)),
  Number(point[1].toFixed(digits)),
];

/** How far the middle of an arc may move because its numbers are rounded, in units. */
const STEADY = 0.02;

/**
 * An arc for path data, which has its ends, its radius and which way round it goes. Once the ends are
 * rounded, the true radius draws another arc: half a disc of 21.75 units lost a third of a unit. So
 * the radius here is the one that leads through the true middle, with as few digits as keep it there.
 * An arc that nearly meets itself turns with its ends, so that one is written as two.
 */
function steady(
  segment: Extract<Segment, { kind: "arc" }>,
  digits: number,
): { to: Point; radius: string; large: boolean }[] {
  const from = rounded(segment.from, digits);
  const to = rounded(segment.to, digits);
  const half = distance(from, to) / 2;
  if (half > 0) {
    // The arc's middle as it is seen from the middle between its ends.
    const center = mix(from, to, 0.5);
    const middle = pointAt(segment, 0.5);
    const [x, y] = [middle[0] - center[0], middle[1] - center[1]];
    const [dx, dy] = [(to[0] - center[0]) / half, (to[1] - center[1]) / half];
    const aside = x * dx + y * dy;
    const height = Math.abs(x * dy - y * dx);
    const holds = (radius: number) => {
      // A radius that is too short for its ends draws half a circle.
      const apothem = Math.sqrt(Math.max(0, radius ** 2 - half ** 2));
      const drawn = Math.max(radius, half) + (height > half ? apothem : -apothem);
      return Math.hypot(aside, drawn - height) < STEADY;
    };
    const through = (height ** 2 + half ** 2) / (2 * height);
    for (let more = digits; more < digits + 3; more++) {
      const unit = 10 ** more;
      const radius = [
        segment.radius,
        Math.floor(through * unit) / unit,
        Math.ceil(through * unit) / unit,
      ]
        .map((near) => Number(near.toFixed(more)))
        .find(holds);
      if (radius === undefined) continue;
      return [
        { to: segment.to, radius: short(radius, more), large: height > half && radius > half },
      ];
    }
  }
  if (lengthOf(segment) < 0.1) {
    return [{ to: segment.to, radius: short(segment.radius, digits), large: false }];
  }
  return [slice(segment, 0, 0.5), slice(segment, 0.5, 1)].flatMap((part) =>
    part.kind === "arc" ? steady(part, digits) : [],
  );
}

/** Subpaths as path data, every command relative or absolute, whichever is shorter. */
export function toPathData(subpaths: readonly Subpath[], digits = 2): string {
  const f = (value: number) => short(value, digits);
  let text = "";
  let lastCommand = "";
  // Where the written numbers lead to: rounding must not add up.
  let here: Point = [0, 0];
  const write = (command: string, absolute: string[], relative: string[]) => {
    const a = joined(absolute);
    const r = joined(relative);
    const letter = r.length < a.length ? command.toLowerCase() : command;
    const numbers = r.length < a.length ? r : a;
    if (letter === lastCommand && letter !== "M" && letter !== "m") {
      const glued = joined([text.match(/[\d.-]*$/)?.[0] ?? "", numbers]);
      const tail = text.match(/[\d.-]*$/)?.[0] ?? "";
      text = text.slice(0, text.length - tail.length) + glued;
    } else {
      text += letter + numbers;
    }
    lastCommand = letter;
  };
  const go = (to: Point) => {
    here = rounded(to, digits);
  };
  const pair = (point: Point) => [f(point[0]), f(point[1])];
  const offset = (point: Point) => {
    const x = Number(point[0].toFixed(digits)) - here[0];
    const y = Number(point[1].toFixed(digits)) - here[1];
    return [f(x), f(y)];
  };
  for (const { segments, closed } of subpaths) {
    const start = segments[0]?.from;
    if (!start) continue;
    write("M", pair(start), text ? offset(start) : pair(start));
    go(start);
    const last = segments.at(-1);
    for (const segment of segments) {
      // The closing command draws the last straight side.
      if (closed && segment === last && segment.kind === "line") continue;
      if (segment.kind === "arc") {
        for (const { to, radius, large } of steady(segment, digits)) {
          const by = offset(to);
          if (by.every((value) => value === "0")) continue;
          const way = [radius, radius, "0", large ? "1" : "0", segment.sweep > 0 ? "1" : "0"];
          write("A", [...way, ...pair(to)], [...way, ...by]);
          go(to);
        }
        continue;
      }
      const { to } = segment;
      const [dx = "0", dy = "0"] = offset(to);
      if (segment.kind === "line") {
        if (dx === "0" && dy === "0" && segments.length > 1) continue;
        if (dy === "0") write("H", [f(to[0])], [dx]);
        else if (dx === "0") write("V", [f(to[1])], [dy]);
        else write("L", pair(to), [dx, dy]);
      } else {
        write(
          "C",
          [...pair(segment.c1), ...pair(segment.c2), ...pair(to)],
          [...offset(segment.c1), ...offset(segment.c2), dx, dy],
        );
      }
      go(to);
    }
    if (closed) {
      text += "Z";
      lastCommand = "Z";
      go(start);
    }
  }
  return text;
}
