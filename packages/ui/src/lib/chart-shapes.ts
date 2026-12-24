import { sampleLine, sampleLines } from "./chart-sampling.js";
import { type CubicSegment, linePath, type Point, round, smoothSegments } from "./chart-utils.js";

/**
 * How a line gets from one value to the next: in a curve that never overshoots, straight, or in steps. "step" holds a
 * value until the next one, "step-before" takes the next at once, and "step-middle" changes halfway. "level" is a curve
 * that leaves and reaches each value without a slope, for places in a ranking and for ribbons.
 */
export type ChartCurve = "smooth" | "level" | "linear" | "step" | "step-before" | "step-middle";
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

/** A curve through every point that is level at each: the middle of its way is halfway between two. */
function levelSegments(points: readonly Point[]): CubicSegment[] {
  return points.slice(1).map((to, i) => {
    const from = points[i] as Point;
    const x = from.x + (to.x - from.x) / 2;
    return { from, c1: { x, y: from.y }, c2: { x, y: to.y }, to };
  });
}

const place = ({ x, y }: Point) => `${round(x)} ${round(y)}`;
const curveTo = (a: Point, b: Point, to: Point) => `C${place(a)} ${place(b)} ${place(to)}`;

/** One run of points as an SVG path: "M…", or "" without a point. */
export function curvePath(points: readonly Point[], curve: ChartCurve): string {
  if (curve === "smooth" || curve === "linear") return linePath(placedPoints(points), curve);
  if (curve !== "level") return stepPath(points, curve);
  const placed = placedPoints(points);
  const start = placed[0];
  if (!start) return "";
  const pieces = levelSegments(placed).map(({ c1, c2, to }) => curveTo(c1, c2, to));
  return `M${place(start)}${pieces.join("")}`;
}

/** Sets every one of `edges` to the same height at one control point. */
function level(edges: readonly CubicSegment[], control: "c1" | "c2"): void {
  const y = edges.reduce((sum, edge) => sum + edge[control].y / edges.length, 0);
  for (const edge of edges) edge[control].y = y;
}

/**
 * Smooth lines that keep the order of their values. Each by itself never overshoots its own points, yet two that run
 * close together can cross between them, where one drops earlier than the other. Cubics whose control points stand in
 * order don't cross, so those out of order meet at their mean, which is still between the ends of each. Lines whose
 * values are equal at both ends of a stretch are one line there.
 *
 * Give it all the edges of a stack at once: neighbours share an edge, and it has to bend alike for both. Lines with
 * points at other places are left as they are, and so is a stretch in which values cross.
 */
export function smoothEdges(edges: readonly (readonly Point[])[]): CubicSegment[][] {
  const lines = edges.map((edge) => smoothSegments(placedPoints(edge)));
  const groups: CubicSegment[][][] = [];
  for (const line of lines) {
    const group = groups.find(
      ([known]) =>
        known?.length === line.length &&
        known.every((a, i) => a.from.x === line[i]?.from.x && a.to.x === line[i]?.to.x),
    );
    if (group) group.push(line);
    else groups.push([line]);
  }
  for (const group of groups) {
    for (let i = 0; i < (group[0]?.length ?? 0); i++) {
      const down = group
        .map((line) => line[i] as CubicSegment)
        .sort((a, b) => a.from.y - b.from.y || a.to.y - b.to.y);
      const before = (n: number) => down[n - 1] as CubicSegment;
      if (down.some((edge, n) => n > 0 && edge.to.y < before(n).to.y)) continue;
      for (const control of ["c1", "c2"] as const) {
        const blocks: CubicSegment[][] = [];
        down.forEach((edge, n) => {
          const same = n > 0 && edge.from.y === before(n).from.y && edge.to.y === before(n).to.y;
          if (same) blocks[blocks.length - 1]?.push(edge);
          else blocks.push([edge]);
        });
        for (const block of blocks) level(block, control);
        // Each joins the one above it for as long as it stands higher than that.
        const settled: CubicSegment[][] = [];
        const top = (block: CubicSegment[]) => (block[0] as CubicSegment)[control].y;
        for (let block of blocks) {
          for (
            let above = settled[settled.length - 1];
            above && top(above) > top(block);
            above = settled[settled.length - 1]
          ) {
            settled.pop();
            block = [...above, ...block];
            level(block, control);
          }
          settled.push(block);
        }
      }
    }
  }
  return lines;
}

/** The curves of several edges, or null for a line of straight pieces. Level ones can't cross where their values don't. */
function bentEdges(edges: readonly Point[][], curve: ChartCurve): CubicSegment[][] | null {
  if (curve === "smooth") return smoothEdges(edges);
  return curve === "level" ? edges.map(levelSegments) : null;
}

/** What lies between two lines that run in the same direction. A flat edge, such as a baseline, needs only two points. */
export interface Layer {
  upper: readonly Point[];
  lower: readonly Point[];
}

export interface LayerPaths {
  /** The closed shape: along `upper`, and back along `lower`. "" when either has no point. */
  band: string;
  /** The two edges by themselves, for the lines drawn on them. They lie exactly on the band's. */
  upper: string;
  lower: string;
}

/**
 * SVG paths for layers that touch or lie within each other: a stack, a stream, a fan of ranges. Drawn one by one with
 * `bandPath`, smooth neighbours can part between two rows, and the background shows through.
 */
export function layerPaths(layers: readonly Layer[], curve: ChartCurve): LayerPaths[] {
  const edges = layers.flatMap(({ upper, lower }) => [placedPoints(upper), placedPoints(lower)]);
  const bent = bentEdges(edges, curve);
  return layers.map((_, i) => {
    const [upper, lower] = [2 * i, 2 * i + 1].map((e) => {
      const points = edges[e] as Point[];
      const start = points[0];
      if (!start) return { there: "", back: "" };
      if (!bent) {
        const line = corners(points, curve as StepCurve | "linear");
        return { there: linePath(line, "linear"), back: line.reverse().map(place).join("L") };
      }
      const segments = bent[e] as CubicSegment[];
      const there = segments.map(({ c1, c2, to }) => curveTo(c1, c2, to)).join("");
      const back = segments.map(({ from, c1, c2 }) => curveTo(c2, c1, from)).reverse();
      return {
        there: `M${place(start)}${there}`,
        back: `${place(points[points.length - 1] as Point)}${back.join("")}`,
      };
    }) as [{ there: string; back: string }, { there: string; back: string }];
    return {
      band: upper.there && lower.there ? `${upper.there}L${lower.back}Z` : "",
      upper: upper.there,
      lower: lower.there,
    };
  });
}

/** The closed SVG path between two lines, such as the ends of a range: along `upper`, and back along `lower`. */
export function bandPath(
  upper: readonly Point[],
  lower: readonly Point[],
  curve: ChartCurve,
): string {
  return (layerPaths([{ upper, lower }], curve)[0] as LayerPaths).band;
}

/** Most corners of one edge of a polygon. */
const EDGE = 200;
/** More pieces than this for one stretch of a curve can't be seen. */
const PIECES = 16;

/** Edges with at most `max` points each, peaks kept. Those with a point for each row keep the same rows. */
function thinned(edges: Point[][], max: number): Point[][] {
  const long = edges.filter((edge) => edge.length > max);
  const paired = long.every((edge) => edge.length === long[0]?.length);
  const rows = paired ? sampleLines(long, max) : [];
  return edges.map((edge) =>
    edge.length > max
      ? (paired ? rows : sampleLine(edge, max)).map((row) => edge[row] as Point)
      : edge,
  );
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
 * The bands of `layerPaths` as CSS `polygon()`s, each for the `clipPath` of a box as large as the plot, with points in
 * percent of it. A pattern in a stretched SVG is stretched with it; a CSS fill in a box that is cut to shape isn't.
 * Each has at most 400 corners: curves become short lines, and longer data is thinned with its peaks kept. A layer
 * without points is cut away whole, where no clip-path would show the whole box.
 */
export function layerPolygons(layers: readonly Layer[], curve: ChartCurve): string[] {
  const placed = layers.flatMap(({ upper, lower }) => [placedPoints(upper), placedPoints(lower)]);
  // A step has two corners for each value.
  const edges = thinned(placed, curve.startsWith("step") ? EDGE / 2 : EDGE);
  const bent = bentEdges(edges, curve);
  const lines = edges.map((edge, e) => {
    if (!bent) return corners(edge, curve as StepCurve | "linear");
    const segments = bent[e] as CubicSegment[];
    const pieces = Math.min(PIECES, Math.floor((EDGE - 1) / segments.length));
    return segments.length > 0 ? flattened(segments, pieces) : edge;
  });
  return layers.map((_, i) => {
    const top = lines[2 * i] as Point[];
    const bottom = lines[2 * i + 1] as Point[];
    if (top.length === 0 || bottom.length === 0) return "polygon(0 0,0 0,0 0)";
    const all = [...top, ...bottom.reverse()];
    return `polygon(${all.map(({ x, y }) => `${round(x)}% ${round(y)}%`).join(",")})`;
  });
}

/** One band as a CSS `polygon()` in percent. Layers that touch belong in one call of `layerPolygons`. */
export function areaPolygon(
  upper: readonly Point[],
  lower: readonly Point[],
  curve: ChartCurve,
): string {
  return layerPolygons([{ upper, lower }], curve)[0] as string;
}
