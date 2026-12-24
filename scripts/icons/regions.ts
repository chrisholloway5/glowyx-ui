/**
 * Filled regions on the 24 × 24 grid: strokes turned into outlines, shapes joined and taken away.
 * Skia's path operations do the work; what comes back is fitted with true arcs and few curves, so
 * that the path data is short and exact.
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import {
  arc,
  distance,
  line,
  type Point,
  pointAt,
  quadratic,
  type Segment,
  type Subpath,
} from "./geometry.ts";

/** The parts of PathKit that are used here. */
interface SkPath {
  moveTo(x: number, y: number): SkPath;
  lineTo(x: number, y: number): SkPath;
  conicTo(x1: number, y1: number, x2: number, y2: number, weight: number): SkPath;
  bezierCurveTo(...numbers: [number, number, number, number, number, number]): SkPath;
  close(): SkPath;
  copy(): SkPath;
  op(other: SkPath, how: unknown): SkPath | null;
  simplify(): SkPath | null;
  stroke(options: { width: number; miter_limit: number; join: unknown; cap: unknown }): SkPath;
  setFillType(type: unknown): void;
  toCmds(): number[][];
  delete(): void;
}
interface PathKit {
  NewPath(): SkPath;
  PathOp: { DIFFERENCE: unknown; UNION: unknown; INTERSECT: unknown };
  StrokeJoin: { ROUND: unknown };
  StrokeCap: { ROUND: unknown };
  FillType: { EVENODD: unknown; WINDING: unknown };
}

const require = createRequire(import.meta.url);
const start = require("pathkit-wasm/bin/pathkit.js") as (options: {
  wasmBinary: Uint8Array;
}) => Promise<PathKit>;
// PathKit's loader would answer every error of ours by printing its own source.
const handlers = (["uncaughtException", "unhandledRejection"] as const).map((event) => ({
  event,
  before: process.listeners(event as "uncaughtException"),
}));
const kit = await start({
  wasmBinary: readFileSync(require.resolve("pathkit-wasm/bin/pathkit.wasm")),
});
for (const { event, before } of handlers) {
  for (const listener of process.listeners(event as "uncaughtException")) {
    if (!before.includes(listener)) process.off(event, listener);
  }
}

/** Skia's tolerances are made for pixels, so it works on a drawing a hundred times as large. */
const SCALE = 100;

function trace(path: SkPath, { segments, closed }: Subpath): void {
  const first = segments[0]?.from;
  if (!first) return;
  const s = (value: number) => value * SCALE;
  path.moveTo(s(first[0]), s(first[1]));
  for (const segment of segments) {
    const { to } = segment;
    if (segment.kind === "line") {
      path.lineTo(s(to[0]), s(to[1]));
    } else if (segment.kind === "cubic") {
      const { c1, c2 } = segment;
      path.bezierCurveTo(s(c1[0]), s(c1[1]), s(c2[0]), s(c2[1]), s(to[0]), s(to[1]));
    } else {
      const count = Math.ceil(Math.abs(segment.sweep) / (Math.PI / 2) - 1e-9);
      const half = segment.sweep / count / 2;
      const reach = segment.radius / Math.cos(half);
      for (let index = 0; index < count; index++) {
        const angle = segment.start + half * (2 * index + 1);
        const end = pointAt(segment, (index + 1) / count);
        path.conicTo(
          s(segment.center[0] + reach * Math.cos(angle)),
          s(segment.center[1] + reach * Math.sin(angle)),
          s(end[0]),
          s(end[1]),
          Math.cos(half),
        );
      }
    }
  }
  if (closed) path.close();
}

export class Region {
  readonly #path: SkPath;

  private constructor(path: SkPath) {
    this.#path = path;
  }

  static empty(): Region {
    return new Region(kit.NewPath());
  }

  /** The inside of closed subpaths. One inside another is a hole. */
  static fill(subpaths: readonly Subpath[]): Region {
    const path = kit.NewPath();
    for (const subpath of subpaths) trace(path, subpath);
    path.setFillType(kit.FillType.EVENODD);
    path.simplify();
    return new Region(path);
  }

  /** The ink of a pen of some width with a round tip. */
  static stroke(subpaths: readonly Subpath[], width: number): Region {
    // One by one: where strokes cross, Skia would otherwise leave holes.
    return subpaths.reduce((all, subpath) => {
      const path = kit.NewPath();
      trace(path, subpath);
      path.stroke({
        width: width * SCALE,
        miter_limit: 4,
        join: kit.StrokeJoin.ROUND,
        cap: kit.StrokeCap.ROUND,
      });
      path.simplify();
      return all.plus(new Region(path));
    }, Region.empty());
  }

  #with(other: Region, how: unknown): Region {
    const path = this.#path.copy();
    if (!path.op(other.#path, how)) throw new Error("the shapes couldn't be combined");
    return new Region(path);
  }
  plus(other: Region): Region {
    return this.#with(other, kit.PathOp.UNION);
  }
  minus(other: Region): Region {
    return this.#with(other, kit.PathOp.DIFFERENCE);
  }

  /** Its outline, to be filled with the even-odd rule. */
  outline(): Subpath[] {
    const subpaths: Subpath[] = [];
    let segments: Segment[] = [];
    let here: Point = [0, 0];
    const finish = () => {
      const fitted = refit(segments);
      if (fitted.length > 0) subpaths.push({ segments: fitted, closed: true });
      segments = [];
    };
    for (const [verb, ...numbers] of this.#path.toCmds()) {
      const n = (index: number) => (numbers[index] as number) / SCALE;
      const from = here;
      if (verb === 0) {
        finish();
        here = [n(0), n(1)];
      } else if (verb === 1) {
        here = [n(0), n(1)];
        segments.push(line(from, here));
      } else if (verb === 2) {
        here = [n(2), n(3)];
        segments.push(quadratic(from, [n(0), n(1)], here));
      } else if (verb === 3) {
        here = [n(2), n(3)];
        segments.push(...conic(from, [n(0), n(1)], here, numbers[4] as number));
      } else if (verb === 4) {
        here = [n(4), n(5)];
        segments.push({
          kind: "cubic",
          from,
          c1: [n(0), n(1)],
          c2: [n(2), n(3)],
          to: here,
        });
      }
    }
    finish();
    return subpaths;
  }
}

/** Skia's conic, in four quadratic curves: close enough for `refit` to find the arc in them. */
function conic(from: Point, q: Point, to: Point, weight: number): Segment[] {
  const at = (t: number): Point => {
    const a = (1 - t) * (1 - t);
    const b = 2 * t * (1 - t) * weight;
    const c = t * t;
    const sum = a + b + c;
    return [(from[0] * a + q[0] * b + to[0] * c) / sum, (from[1] * a + q[1] * b + to[1] * c) / sum];
  };
  const count = 4;
  return Array.from({ length: count }, (_, index) => {
    const a = index === 0 ? from : at(index / count);
    const b = index === count - 1 ? to : at((index + 1) / count);
    const middle = at((index + 0.5) / count);
    const handle: Point = [2 * middle[0] - (a[0] + b[0]) / 2, 2 * middle[1] - (a[1] + b[1]) / 2];
    return quadratic(a, handle, b);
  });
}

/** How far a fitted outline may be from Skia's, in units: a 40th of a pixel at 64 px. */
const TOLERANCE = 0.01;

/** The direction a segment leaves or arrives in. */
function heading(segment: Segment, end: "from" | "to"): number {
  const near = end === "from" ? pointAt(segment, 0.02) : pointAt(segment, 0.98);
  const [a, b] = end === "from" ? [segment.from, near] : [near, segment.to];
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}
function bend(before: Segment, after: Segment): number {
  const angle = Math.abs(heading(before, "to") - heading(after, "from"));
  return angle > Math.PI ? 2 * Math.PI - angle : angle;
}

/** Rewrites a closed outline with as few lines, arcs and curves as follow it closely. */
function refit(outline: readonly Segment[]): Segment[] {
  const parts: Segment[] = [];
  for (const segment of outline) {
    const last = parts.at(-1);
    // Skia leaves crumbs where outlines meet.
    if (distance(segment.from, segment.to) < 0.004) {
      if (last) parts[parts.length - 1] = { ...last, to: segment.to };
      continue;
    }
    const from = last ? last.to : segment.from;
    if (last?.kind === "line" && segment.kind === "line" && bend(last, segment) < 0.004) {
      parts[parts.length - 1] = line(last.from, segment.to);
    } else {
      parts.push({ ...segment, from });
    }
  }
  const first = parts[0];
  const end = parts.at(-1);
  if (!first || !end || parts.length < 2) return [];
  if (distance(end.to, first.from) > 0.004) parts.push(line(end.to, first.from));

  // Begin at a corner or a straight side, so that no curve is split where Skia happened to begin.
  const count = parts.length;
  const corner = parts.findIndex((segment, index) => {
    const before = parts[(index + count - 1) % count] as Segment;
    return (segment.kind === "line") !== (before.kind === "line") || bend(before, segment) > 0.1;
  });
  const ordered = corner > 0 ? [...parts.slice(corner), ...parts.slice(0, corner)] : parts;

  const fitted: Segment[] = [];
  let index = 0;
  while (index < count) {
    const segment = ordered[index] as Segment;
    if (segment.kind === "line") {
      const last = fitted.at(-1);
      if (last?.kind === "line" && bend(last, segment) < 0.004) {
        fitted[fitted.length - 1] = line(last.from, segment.to);
      } else {
        fitted.push(segment);
      }
      index++;
      continue;
    }
    let smooth = index + 1;
    while (
      smooth < count &&
      ordered[smooth]?.kind !== "line" &&
      bend(ordered[smooth - 1] as Segment, ordered[smooth] as Segment) < 0.1
    ) {
      smooth++;
    }
    const best = (attempt: (run: Segment[]) => Segment | undefined) => {
      let found: { segment: Segment; next: number } | undefined;
      for (let next = index + 1; next <= smooth; next++) {
        const made = attempt(ordered.slice(index, next));
        if (made) found = { segment: made, next };
        else if (found) break;
      }
      return found;
    };
    const round = best(asArc);
    const free = best(asCubic);
    const isRound =
      round &&
      round.segment.kind === "arc" &&
      (Math.abs(round.segment.sweep) > 0.35 || round.next >= (free?.next ?? 0));
    const taken = isRound ? round : (free ?? { segment, next: index + 1 });
    fitted.push(taken.segment);
    index = taken.next;
  }
  return fitted;
}

function pointsOf(run: readonly Segment[]): Point[] {
  const points = run.flatMap((segment) => [0, 0.25, 0.5, 0.75].map((t) => pointAt(segment, t)));
  points.push((run.at(-1) as Segment).to);
  return points;
}

/** The arc through a run of curves, if one is close enough to all of them. */
function asArc(run: Segment[]): Segment | undefined {
  const points = pointsOf(run);
  const a = points[0] as Point;
  const b = points[Math.floor(points.length / 2)] as Point;
  const c = points.at(-1) as Point;
  const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]));
  if (Math.abs(d) < 1e-9) return;
  const square = (point: Point) => point[0] * point[0] + point[1] * point[1];
  const center: Point = [
    (square(a) * (b[1] - c[1]) + square(b) * (c[1] - a[1]) + square(c) * (a[1] - b[1])) / d,
    (square(a) * (c[0] - b[0]) + square(b) * (a[0] - c[0]) + square(c) * (b[0] - a[0])) / d,
  ];
  const radius = distance(center, a);
  if (radius > 200) return;
  if (points.some((point) => Math.abs(distance(point, center) - radius) > TOLERANCE)) return;
  const angle = (point: Point) => Math.atan2(point[1] - center[1], point[0] - center[0]);
  const step = (from: Point, to: Point) => {
    let by = angle(to) - angle(from);
    if (by > Math.PI) by -= 2 * Math.PI;
    if (by < -Math.PI) by += 2 * Math.PI;
    return by;
  };
  let sweep = 0;
  for (let index = 1; index < points.length; index++) {
    sweep += step(points[index - 1] as Point, points[index] as Point);
  }
  if (Math.abs(sweep) > Math.PI + 0.05) return;
  return arc(center, radius, angle(a), sweep, a, c);
}

/** The cubic curve along a run of curves, if one is close enough to all of them. */
function asCubic(run: Segment[]): Segment | undefined {
  if (run.length === 1) return run[0];
  const points = pointsOf(run);
  const first = run[0] as Segment;
  const last = run.at(-1) as Segment;
  const from = first.from;
  const to = last.to;
  const a = heading(first, "from");
  const b = heading(last, "to") + Math.PI;
  const u: Point = [Math.cos(a), Math.sin(a)];
  const v: Point = [Math.cos(b), Math.sin(b)];
  const along = [0];
  for (let index = 1; index < points.length; index++) {
    along.push(
      (along[index - 1] as number) + distance(points[index - 1] as Point, points[index] as Point),
    );
  }
  let times = along.map((value) => value / (along.at(-1) as number));
  for (let round = 0; round < 5; round++) {
    // Least squares for the lengths of the two handles.
    let [uu, uv, vv, ux, vx] = [0, 0, 0, 0, 0];
    points.forEach((point, index) => {
      const t = times[index] as number;
      const s = 1 - t;
      const [b0, b1, b2, b3] = [s * s * s, 3 * s * s * t, 3 * s * t * t, t * t * t];
      const rest: Point = [
        point[0] - from[0] * (b0 + b1) - to[0] * (b2 + b3),
        point[1] - from[1] * (b0 + b1) - to[1] * (b2 + b3),
      ];
      uu += b1 * b1;
      uv += b1 * b2 * (u[0] * v[0] + u[1] * v[1]);
      vv += b2 * b2;
      ux += b1 * (u[0] * rest[0] + u[1] * rest[1]);
      vx += b2 * (v[0] * rest[0] + v[1] * rest[1]);
    });
    const d = uu * vv - uv * uv;
    if (Math.abs(d) < 1e-12) return;
    const p = (ux * vv - vx * uv) / d;
    const q = (vx * uu - ux * uv) / d;
    if (p <= 0 || q <= 0) return;
    const curve: Segment = {
      kind: "cubic",
      from,
      c1: [from[0] + u[0] * p, from[1] + u[1] * p],
      c2: [to[0] + v[0] * q, to[1] + v[1] * q],
      to,
    };
    const nearest = points.map((point, index) => {
      let t = times[index] as number;
      for (let reach = 0.05; reach > 0.0005; reach /= 2) {
        for (const other of [t - reach, t + reach]) {
          if (distance(pointAt(curve, other), point) < distance(pointAt(curve, t), point)) {
            t = other;
          }
        }
      }
      return Math.min(1, Math.max(0, t));
    });
    const worst = Math.max(
      ...points.map((point, index) => distance(pointAt(curve, nearest[index] as number), point)),
    );
    if (worst < TOLERANCE) return curve;
    if (worst > TOLERANCE * 12) return;
    times = nearest;
  }
}
