import { sampleLine } from "./chart-sampling.js";
import { type CubicSegment, linePath, type Point, round, smoothSegments } from "./chart-utils.js";

/**
 * How a line gets from one value to the next: in a curve that never overshoots, straight, or in steps. "step" holds a
 * value until the next one, "step-before" takes the next at once, and "step-middle" changes halfway.
 */
export type ChartCurve = "smooth" | "linear" | "step" | "step-before" | "step-middle";
export type StepCurve = Extract<ChartCurve, `step${string}`>;

/** Where one value lies in a stack, in the data's own numbers. A missing value ends where it starts. */
export interface StackSpan {
  from: number;
  to: number;
}

/**
 * Where a stack starts. "none" at zero, each value on the one before. "percent" makes every row 0 to 100. "sign" stacks
 * negative values down from zero and the others up. "center" puts the middle at zero, and "wiggle" keeps the layers of a
 * stream as level as they can be. All but "none" and "sign" count a negative value as 0.
 */
export type StackOffset = "none" | "percent" | "sign" | "center" | "wiggle";

/**
 * Which series lies at the bottom: the first, the one with the largest sum, or, for streams, the last to join, with the
 * early ones in the middle.
 */
export type StackOrder = "given" | "largest-first" | "inside-out";

export interface StackOptions {
  /** Default "none". */
  offset?: StackOffset | undefined;
  /** Default "given". */
  order?: StackOrder | undefined;
}

/** A sum that stays a number however large its parts are. */
const add = (a: number, b: number) =>
  Math.max(-Number.MAX_VALUE, Math.min(Number.MAX_VALUE, a + b));

/** The places of the series from the bottom up. */
function stackingOrder(layers: readonly (readonly number[])[], order: StackOrder): number[] {
  const given = layers.map((_, s) => s);
  if (order === "given") return given;
  const sizes = layers.map((layer) => layer.reduce((sum, value) => add(sum, Math.abs(value)), 0));
  const size = (s: number) => sizes[s] as number;
  if (order === "largest-first") return given.sort((a, b) => size(b) - size(a) || a - b);

  const joins = layers.map((layer) => {
    const start = layer.findIndex((value) => value !== 0);
    let peak = 0;
    layer.forEach((value, row) => {
      if (value > (layer[peak] as number)) peak = row;
    });
    return { start: start < 0 ? layer.length : start, peak };
  });
  const join = (s: number) => joins[s] as { start: number; peak: number };
  given.sort((a, b) => join(a).start - join(b).start || join(a).peak - join(b).peak || a - b);
  // From the middle outwards, each on the lighter side.
  const above: number[] = [];
  const below: number[] = [];
  let weightAbove = 0;
  let weightBelow = 0;
  for (const s of given) {
    if (weightAbove < weightBelow) {
      above.push(s);
      weightAbove = add(weightAbove, size(s));
    } else {
      below.push(s);
      weightBelow = add(weightBelow, size(s));
    }
  }
  return [...below.reverse(), ...above];
}

/**
 * Stacks a list of values for each series, and answers in the same order, whatever `order` says. Missing values (null,
 * NaN, a list that ends early) take no height, and the layers above them stay in place.
 */
export function stackValues(
  values: readonly (readonly (number | null)[])[],
  { offset = "none", order = "given" }: StackOptions = {},
): StackSpan[][] {
  const count = values.reduce((most, list) => Math.max(most, list.length), 0);
  const negatives = offset === "none" || offset === "sign";
  const layers = values.map((list) =>
    Array.from({ length: count }, (_, row) => {
      const value = list[row] ?? 0;
      return Number.isFinite(value) && (negatives || value > 0) ? value : 0;
    }),
  );
  const placed = stackingOrder(layers, order);
  const at = (s: number, row: number) => (layers[s] as number[])[row] as number;
  const stacked = layers.map(() => new Array<StackSpan>(count));
  const put = (s: number, row: number, from: number, to: number) => {
    // Plus 0, because a sum can be minus zero.
    (stacked[s] as StackSpan[])[row] = { from: from + 0, to: to + 0 };
  };
  const peakOf = (row: number) => placed.reduce((most, s) => Math.max(most, at(s, row)), 0);

  if (offset === "sign") {
    // A gap in a series below zero closes there, not above.
    const under = layers.map((layer) => layer.reduce(add, 0) < 0);
    for (let row = 0; row < count; row++) {
      let up = 0;
      let down = 0;
      for (const s of placed) {
        const value = at(s, row);
        if (value < 0 || (value === 0 && under[s])) {
          const to = add(down, value);
          put(s, row, down, to);
          down = to;
        } else {
          const to = add(up, value);
          put(s, row, up, to);
          up = to;
        }
      }
    }
    return stacked;
  }

  const largest = layers.reduce((most, layer) => layer.reduce((a, b) => Math.max(a, b), most), 0);
  let base = 0;
  for (let row = 0; row < count; row++) {
    if (offset === "percent") {
      // As parts of the largest, so that huge values have a sum. It ends at exactly 100: the last sum is the total.
      const peak = peakOf(row) || 1;
      const total = placed.reduce((sum, s) => sum + at(s, row) / peak, 0) || 1;
      let sum = 0;
      for (const s of placed) {
        const next = sum + at(s, row) / peak;
        put(s, row, (sum / total) * 100, (next / total) * 100);
        sum = next;
      }
      continue;
    }
    if (offset === "center" || (offset === "wiggle" && row === 0)) {
      base = placed.reduce((sum, s) => add(sum, -at(s, row) / 2), 0);
    } else if (offset === "wiggle" && largest > 0) {
      // Byron and Wattenberg: move by the mean change of the layers' middles, each weighed by its height.
      let weight = 0;
      let pull = 0;
      let below = 0;
      for (const s of placed) {
        const height = at(s, row) / largest;
        const change = height - at(s, row - 1) / largest;
        pull += (below + change / 2) * height;
        weight += height;
        below += change;
      }
      if (weight > 0) base = add(base, -(pull / weight) * largest);
    }
    let from = base;
    for (const s of placed) {
      const to = add(from, at(s, row));
      put(s, row, from, to);
      from = to;
    }
  }
  return stacked;
}

/** The points that have a place. One without would take the whole path with it. */
const placedPoints = (points: readonly Point[]) =>
  points.filter(({ x, y }) => Number.isFinite(x) && Number.isFinite(y));

/** The corners of a line: its own points, with those that the steps add. */
function corners(points: readonly Point[], curve: StepCurve | "linear"): Point[] {
  if (curve === "linear") return [...points];
  return points.flatMap((to, i) => {
    const from = points[i - 1];
    if (!from) return [to];
    if (curve === "step") return [{ x: to.x, y: from.y }, to];
    if (curve === "step-before") return [{ x: from.x, y: to.y }, to];
    const x = from.x + (to.x - from.x) / 2;
    const turn = [
      { x, y: from.y },
      { x, y: to.y },
    ];
    return i === points.length - 1 ? [...turn, to] : turn;
  });
}

/** One run of points as an SVG path in steps. */
export function stepPath(points: readonly Point[], curve: StepCurve = "step"): string {
  return linePath(corners(placedPoints(points), curve), "linear");
}

/** One run of points as an SVG path: "M…", or "" without a point. */
export function curvePath(points: readonly Point[], curve: ChartCurve): string {
  return curve === "smooth" || curve === "linear"
    ? linePath(placedPoints(points), curve)
    : stepPath(points, curve);
}

/**
 * Two smooth edges, held apart. Each never overshoots its own points, yet a thin band's edges can still cross between
 * them, where one drops earlier than the other. Two cubics whose control points stand in order don't cross, so those out
 * of order meet in the middle. Edges with points at different places are left as they are.
 */
function heldApart(
  upper: CubicSegment[],
  lower: CubicSegment[],
): [upper: CubicSegment[], lower: CubicSegment[]] {
  const paired =
    upper.length === lower.length &&
    upper.every((a, i) => a.from.x === lower[i]?.from.x && a.to.x === lower[i]?.to.x);
  if (!paired) return [upper, lower];
  const tops: CubicSegment[] = [];
  const bottoms: CubicSegment[] = [];
  upper.forEach((a, i) => {
    const b = lower[i] as CubicSegment;
    const top = { ...a };
    const bottom = { ...b };
    const start = Math.sign(b.from.y - a.from.y);
    const end = Math.sign(b.to.y - a.to.y);
    // Where the values cross, the edges do.
    if (start * end >= 0) {
      for (const control of ["c1", "c2"] as const) {
        if ((start || end) * (b[control].y - a[control].y) > 0) continue;
        const y = a[control].y + (b[control].y - a[control].y) / 2;
        top[control] = { x: a[control].x, y };
        bottom[control] = { x: b[control].x, y };
      }
    }
    tops.push(top);
    bottoms.push(bottom);
  });
  return [tops, bottoms];
}

const place = ({ x, y }: Point) => `${round(x)} ${round(y)}`;

/**
 * The closed SVG path between two lines, such as the ends of a range or of a layer in a stack: along `upper`, and back
 * along `lower`, or "" when either has no point. Both run in the same direction. An area down to a baseline has a
 * `lower` of two points.
 */
export function bandPath(
  upper: readonly Point[],
  lower: readonly Point[],
  curve: ChartCurve,
): string {
  const top = placedPoints(upper);
  const bottom = placedPoints(lower);
  const start = top[0];
  const turn = bottom[bottom.length - 1];
  if (!start || !turn) return "";
  if (curve !== "smooth") {
    const back = corners(bottom, curve).reverse().map(place).join("L");
    return `${linePath(corners(top, curve), "linear")}L${back}Z`;
  }
  const [there, back] = heldApart(smoothSegments(top), smoothSegments(bottom));
  let path = `M${place(start)}`;
  for (const { c1, c2, to } of there) path += `C${place(c1)} ${place(c2)} ${place(to)}`;
  path += `L${place(turn)}`;
  for (const { from, c1, c2 } of back.reverse())
    path += `C${place(c2)} ${place(c1)} ${place(from)}`;
  return `${path}Z`;
}

/** Most corners of one edge of `areaPolygon`. */
const EDGE = 200;
/** More pieces than this for one stretch of a curve can't be seen. */
const PIECES = 16;

/** Both edges with at most `max` points each, peaks kept, and at the same places if they had the same before. */
function thinned(upper: Point[], lower: Point[], max: number): [upper: Point[], lower: Point[]] {
  if (upper.length <= max && lower.length <= max) return [upper, lower];
  if (upper.length !== lower.length) {
    return [upper, lower].map((edge) => sampleLine(edge, max).map((i) => edge[i] as Point)) as [
      Point[],
      Point[],
    ];
  }
  const kept = [...new Set([...sampleLine(upper, max / 2), ...sampleLine(lower, max / 2)])].sort(
    (a, b) => a - b,
  );
  return [kept.map((i) => upper[i] as Point), kept.map((i) => lower[i] as Point)];
}

/** The curve as short straight lines, `pieces` for each segment. */
function flattened(segments: readonly CubicSegment[], pieces: number): Point[] {
  const first = segments[0];
  if (!first) return [];
  const points = [first.from];
  for (const { from, c1, c2, to } of segments) {
    for (let i = 1; i < pieces; i++) {
      const t = i / pieces;
      const u = 1 - t;
      const mix = (axis: "x" | "y") =>
        u * u * u * from[axis] +
        3 * u * u * t * c1[axis] +
        3 * u * t * t * c2[axis] +
        t * t * t * to[axis];
      points.push({ x: mix("x"), y: mix("y") });
    }
    points.push(to);
  }
  return points;
}

/**
 * The same band as a CSS `polygon()`, for the `clipPath` of a box as large as the plot, with points in percent of it. A
 * pattern in a stretched SVG is stretched with it; a CSS fill in a box that is cut to shape isn't. It has at most 400
 * corners: curves become short lines, and longer data is thinned with its peaks kept. Without points it cuts everything
 * away, where no clip-path would show the whole box.
 */
export function areaPolygon(
  upper: readonly Point[],
  lower: readonly Point[],
  curve: ChartCurve,
): string {
  let top = placedPoints(upper);
  let bottom = placedPoints(lower);
  if (top.length === 0 || bottom.length === 0) return "polygon(0 0,0 0,0 0)";
  if (curve === "smooth") {
    [top, bottom] = thinned(top, bottom, EDGE);
    const edges = heldApart(smoothSegments(top), smoothSegments(bottom));
    [top, bottom] = [top, bottom].map((edge, e) => {
      const segments = edges[e] as CubicSegment[];
      const pieces = Math.min(PIECES, Math.floor((EDGE - 1) / segments.length));
      return segments.length > 0 ? flattened(segments, pieces) : edge;
    }) as [Point[], Point[]];
  } else {
    // A step has two corners for each value.
    [top, bottom] = thinned(top, bottom, curve === "linear" ? EDGE : EDGE / 2);
    [top, bottom] = [corners(top, curve), corners(bottom, curve)];
  }
  return `polygon(${[...top, ...bottom.reverse()].map(({ x, y }) => `${round(x)}% ${round(y)}%`).join(",")})`;
}
