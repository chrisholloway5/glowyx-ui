import type { Point } from "./chart-utils.js";
import type { OffsetBox } from "./offset-box.js";

/** The lines of Beam Connector: where they leave a box, how they go and what a light needs to run along them. */

export type BeamSide = "top" | "right" | "bottom" | "left";

export interface BeamPathOptions {
  shape: "curve" | "straight" | "step";
  /** How far the middle is pulled aside, in pixels: down, or to the right for a line that goes down. */
  bend: number;
  /** The side of each box, or `null` for the nearest one. */
  fromSide: BeamSide | null;
  toSide: BeamSide | null;
  /** How far the line stands aside from the middle of a side, for the second line between two boxes. */
  shift: number;
  dashed: boolean;
  /** Which ends have an arrow. */
  heads: { from: boolean; to: boolean };
}

export interface BeamPath {
  /** The line, for an SVG path. */
  d: string;
  /** The arrows, as one path. */
  heads: string;
  length: number;
  /** The box round the line, and the same line drawn in it: a mask for the light. */
  lane: OffsetBox & { d: string };
  /** The way a light goes along it, and whether it then runs to the left or upwards. */
  axis: "x" | "y";
  back: boolean;
}

const normals: Record<BeamSide, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
};

/** How far a line runs straight out of a box before it turns round. */
const STUB = 20;
/** The corners of a line in steps. */
const CORNER = 10;
const DASH = 5;
/** Between an arrow and the box it points at. */
const GAP = 3;
/** Room for the width of the line in its lane. */
const PAD = 4;

const write = (value: number) => String(Math.round(value * 10) / 10 + 0);
const add = (a: Point, b: Point, by = 1): Point => ({ x: a.x + b.x * by, y: a.y + b.y * by });
const mix = (a: Point, b: Point, t: number): Point => ({
  x: a.x + (b.x - a.x) * t,
  y: a.y + (b.y - a.y) * t,
});
const flip = ({ x, y }: Point): Point => ({ x: y, y: x });
const apart = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

/** The sides that face each other over the larger gap. Middles would mislead: a wide box lies beside a small one. */
export function nearestSides(from: OffsetBox, to: OffsetBox): [BeamSide, BeamSide] {
  const right = to.x - (from.x + from.width);
  const left = from.x - (to.x + to.width);
  const below = to.y - (from.y + from.height);
  const above = from.y - (to.y + to.height);
  if (Math.max(right, left) >= Math.max(below, above)) {
    return right >= left ? ["right", "left"] : ["left", "right"];
  }
  return below >= above ? ["bottom", "top"] : ["top", "bottom"];
}

/** The length of a box's side. */
export const sideLength = ({ width, height }: OffsetBox, side: BeamSide) =>
  normals[side].x ? height : width;

function pointOn({ x, y, width, height }: OffsetBox, side: BeamSide, shift: number): Point {
  const { x: across, y: down } = normals[side];
  return {
    x: x + (width * (1 + across)) / 2 + (across ? 0 : shift),
    y: y + (height * (1 + down)) / 2 + (across ? shift : 0),
  };
}

/** Writes a path, and keeps points along it. */
class Pen {
  readonly points: Point[];
  private parts: ((origin: Point) => string)[];
  private at: Point;

  constructor(at: Point) {
    this.at = at;
    this.points = [at];
    this.parts = [(origin) => `M${this.show(origin, at)}`];
  }

  private show(origin: Point, ...points: Point[]) {
    return points.map(({ x, y }) => `${write(x - origin.x)} ${write(y - origin.y)}`).join(" ");
  }

  line(to: Point) {
    this.points.push(to);
    this.parts.push((origin) => `L${this.show(origin, to)}`);
    this.at = to;
  }

  curve(first: Point, second: Point, to: Point) {
    const from = this.at;
    for (let i = 1; i <= 24; i++) {
      const t = i / 24;
      const [a, b, c] = [mix(from, first, t), mix(first, second, t), mix(second, to, t)];
      this.points.push(mix(mix(a, b, t), mix(b, c, t), t));
    }
    this.parts.push((origin) => `C${this.show(origin, first, second, to)}`);
    this.at = to;
  }

  /** The path as seen from `origin`. */
  text(origin: Point) {
    return this.parts.map((part) => part(origin)).join("");
  }
}

/** The corners of a line in steps, from the first point to the last. */
function steps(from: Point, to: Point, out: Point, into: Point, bend: number): Point[] {
  // One that goes down is one that goes across, seen in a mirror.
  if (!out.x) {
    return steps(flip(from), flip(to), flip(out), flip(into), bend).map(flip);
  }
  const ahead = (to.x - from.x) * out.x;
  if (!into.x) {
    const corner = { x: to.x, y: from.y };
    if (ahead > 0 && (from.y - to.y) * into.y > 0) return [from, corner, to];
    const x = from.x + out.x * STUB;
    const y = to.y + into.y * STUB;
    return [from, { x, y: from.y }, { x, y }, { x: to.x, y }, to];
  }
  if (out.x !== into.x && ahead <= 0) {
    const [first, last] = [from.x + out.x * STUB, to.x + into.x * STUB];
    const y = (from.y + to.y) / 2 + bend;
    return [
      from,
      { x: first, y: from.y },
      { x: first, y },
      { x: last, y },
      { x: last, y: to.y },
      to,
    ];
  }
  if (out.x !== into.x && from.y === to.y) return [from, to];
  const x =
    bend +
    (out.x !== into.x
      ? (from.x + to.x) / 2
      : out.x * Math.max(from.x * out.x, to.x * out.x) + out.x * STUB);
  return [from, { x, y: from.y }, { x, y: to.y }, to];
}

function draw(
  from: Point,
  to: Point,
  out: Point,
  into: Point,
  { shape, bend }: BeamPathOptions,
): Pen {
  const pen = new Pen(from);
  if (shape === "step") {
    const corners = steps(from, to, out, into, bend);
    for (let i = 1; i < corners.length; i++) {
      const [before, corner] = [corners[i - 1] as Point, corners[i] as Point];
      const next = corners[i + 1];
      const round = next ? Math.min(CORNER, apart(before, corner) / 2, apart(corner, next) / 2) : 0;
      if (!next || round < 0.5) {
        pen.line(corner);
        continue;
      }
      const start = mix(corner, before, round / apart(corner, before));
      const end = mix(corner, next, round / apart(corner, next));
      pen.line(start);
      pen.curve(mix(start, corner, 0.55), mix(end, corner, 0.55), end);
    }
    return pen;
  }
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  // Pulled by 4/3, the control points bring the middle of the line as far as `bend` says.
  const pull = (bend * 4) / 3;
  const aside = Math.abs(dx) >= Math.abs(dy) ? { x: 0, y: pull } : { x: pull, y: 0 };
  if (shape === "straight") {
    if (bend) pen.curve(add(mix(from, to, 1 / 3), aside), add(mix(from, to, 2 / 3), aside), to);
    else pen.line(to);
    return pen;
  }
  const reach = (way: Point) => Math.max(16, Math.abs(dx * way.x + dy * way.y) / 2);
  pen.curve(add(add(from, out, reach(out)), aside), add(add(to, into, reach(into)), aside), to);
  return pen;
}

/** The line cut into dashes, so that the line and the mask of its light have theirs in the same places. */
function dashes(points: readonly Point[], origin: Point): string {
  let text = "";
  let on = true;
  let left = DASH;
  const show = ({ x, y }: Point) => `${write(x - origin.x)} ${write(y - origin.y)}`;
  points.forEach((point, i) => {
    let at = points[i - 1];
    if (!at) {
      text = `M${show(point)}`;
      return;
    }
    let way = apart(at, point);
    while (way > left) {
      at = mix(at, point, left / way);
      way -= left;
      text += `${on ? "L" : "M"}${show(at)}`;
      on = !on;
      left = DASH;
    }
    left -= way;
    if (on) text += `L${show(point)}`;
  });
  return text;
}

/** An open arrow whose tip is at `tip`, seen from a point before it. */
function head(tip: Point, before: Point): string {
  const long = apart(before, tip) || 1;
  const way = { x: (tip.x - before.x) / long, y: (tip.y - before.y) / long };
  const base = add(tip, way, -5);
  const side = { x: -way.y, y: way.x };
  const points = [add(base, side, 4), tip, add(base, side, -4)];
  return points.map(({ x, y }, i) => `${i ? "L" : "M"}${write(x)} ${write(y)}`).join("");
}

/** A line from one box to another, both measured from the same corner. */
export function beamPath(from: OffsetBox, to: OffsetBox, options: BeamPathOptions): BeamPath {
  const { shift, dashed, heads } = options;
  const [near, far] = nearestSides(from, to);
  const [leaves, enters] = [options.fromSide ?? near, options.toSide ?? far];
  const [out, into] = [normals[leaves], normals[enters]];
  const start = add(pointOn(from, leaves, shift), out, heads.from ? GAP : 0);
  const end = add(pointOn(to, enters, shift), into, heads.to ? GAP : 0);
  // Places are whole pixels. A slant or a step of one would look like a mistake.
  const across = out.x ? "y" : "x";
  if (!into[across] && Math.abs(end[across] - start[across]) < 2) {
    end[across] = start[across];
  }
  const pen = draw(start, end, out, into, options);
  const { points } = pen;
  const first = points[0] as Point;
  const last = points.at(-1) as Point;

  const xs = points.map(({ x }) => x);
  const ys = points.map(({ y }) => y);
  const x = Math.floor(Math.min(...xs)) - PAD;
  const y = Math.floor(Math.min(...ys)) - PAD;
  const [dx, dy] = [last.x - first.x, last.y - first.y];
  const axis = Math.abs(dx) >= Math.abs(dy) ? "x" : "y";
  const text = (origin: Point) => (dashed ? dashes(points, origin) : pen.text(origin));
  return {
    d: text({ x: 0, y: 0 }),
    heads:
      (heads.from ? head(first, points[1] as Point) : "") +
      (heads.to ? head(last, points.at(-2) as Point) : ""),
    length: points.reduce(
      (sum, point, i) => sum + (i ? apart(points[i - 1] as Point, point) : 0),
      0,
    ),
    lane: {
      x,
      y,
      width: Math.ceil(Math.max(...xs)) + PAD - x,
      height: Math.ceil(Math.max(...ys)) + PAD - y,
      d: text({ x, y }),
    },
    axis,
    back: axis === "x" ? dx < 0 : dy < 0,
  };
}
