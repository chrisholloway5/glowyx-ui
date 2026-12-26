/**
 * Gradients of CSS as Figma has them: colours along a line or around a point, and a matrix that takes the
 * unit square of a box to one in which the gradient runs from left to right, or from the middle to the edge.
 */
import type { GradientPaint } from "../../apps/figma/src/kit.ts";
import type { Matrix } from "../icons/geometry.ts";
import { lengthOf, listed, wordsOf } from "./lengths.ts";
import type { RawGradient, Rect } from "./page/read.ts";

export type Way = GradientPaint["transform"];
export type Spot = readonly [x: number, y: number];

export interface CssGradient {
  kind: GradientPaint["kind"];
  /** Whether it begins again where it ends. */
  repeats: boolean;
  /** As the sheet writes them. */
  colours: readonly string[];
  /** Where each of them lies, as a share of the way. */
  at: readonly number[];
  transform: Way;
  /**
   * How it goes in the pixels of the box: from one point to another, round one as far as two sides are
   * long, or round one from where another lies.
   */
  from: Spot;
  to: Spot;
}

const five = (x: number) => Math.round(x * 1e5) / 1e5 + 0;
const rounded = (way: Way): Way => {
  const [[a, b, c], [d, e, f]] = way;
  return [
    [five(a), five(b), five(c)],
    [five(d), five(e), five(f)],
  ];
};

/** Figma's matrix for a line from one point of a box to another. */
function along([x1, y1]: Spot, [x2, y2]: Spot, [width, height]: Spot): Way {
  const [dx, dy] = [x2 - x1, y2 - y1];
  const long = dx * dx + dy * dy || 1;
  // t = ((p - from) · d) / |d|², and across it the same at a right angle.
  const row = (ax: number, ay: number, off: number) =>
    [(ax * width) / long, (ay * height) / long, -(x1 * ax + y1 * ay) / long + off] as const;
  return [row(dx, dy, 0), row(-dy, dx, 0.5)];
}

/** Both ends of the line that CSS draws at an angle: it is long enough to reach the corners. */
function endsAt(degrees: number, width: number, height: number): [Spot, Spot] {
  const turn = (degrees * Math.PI) / 180;
  const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
  const half = (Math.abs(width * sin) + Math.abs(height * cos)) / 2;
  const [x, y] = [width / 2, height / 2];
  return [
    [x - sin * half, y + cos * half],
    [x + sin * half, y - cos * half],
  ];
}

export const alongAngle = (degrees: number, width: number, height: number): Way =>
  rounded(along(...endsAt(degrees, width, height), [width, height]));

/** Figma's matrix for colours around a point, that reach so far to the side and down. */
const around = ([x, y]: Spot, [across, down]: Spot, [width, height]: Spot): Way => [
  [width / (2 * across), 0, 0.5 - x / (2 * across)],
  [0, height / (2 * down), 0.5 - y / (2 * down)],
];

/** Figma's matrix for colours round a point. CSS begins at an angle from the top, and Figma at the right. */
function turning(degrees: number, [x, y]: Spot, [width, height]: Spot): Way {
  const turn = ((90 - degrees) * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  const long = Math.max(width, height) || 1;
  const row = (a: number, b: number) =>
    [(a * width) / long, (b * height) / long, 0.5 - (a * x + b * y) / long] as const;
  return [row(cos, -sin), row(sin, cos)];
}

/** One matrix after another: first `b`, then `a`. */
const after = (a: Matrix, b: Matrix): Matrix => [
  a[0] * b[0] + a[2] * b[1],
  a[1] * b[0] + a[3] * b[1],
  a[0] * b[2] + a[2] * b[3],
  a[1] * b[2] + a[3] * b[3],
  a[0] * b[4] + a[2] * b[5] + a[4],
  a[1] * b[4] + a[3] * b[5] + a[5],
];
function back([a, b, c, d, e, f]: Matrix): Matrix {
  const size = a * d - b * c || 1e-9;
  const [A, B, C, D] = [d / size, -b / size, -c / size, a / size];
  return [A, B, C, D, -(A * e + C * f), -(B * e + D * f)];
}
/** From the unit square to a rectangle. */
const onto = ([x, y, width, height]: Rect): Matrix => [width, 0, 0, height, x, y];

/** The way of a gradient in a box that is turned about its middle, in the plain box around that one. */
export function turnedWay(
  [across, down]: Way,
  [a, b, c, d]: readonly [number, number, number, number],
  [width, height]: Spot,
  [wide, high]: Spot,
): Way {
  const toOwn = after(back([a, b, c, d, 0, 0]), [wide, 0, 0, high, -wide / 2, -high / 2]);
  const toUnit = after([1 / width, 0, 0, 1 / height, 0.5, 0.5], toOwn);
  const own: Matrix = [across[0], down[0], across[1], down[1], across[2], down[2]];
  const all = after(own, toUnit);
  return rounded([
    [all[0], all[2], all[4]],
    [all[1], all[3], all[5]],
  ]);
}

/** Where a shape of a drawing is: its box in the drawing's units, the same in the page's, and how it got there. */
export interface ShapePlace {
  own: Rect;
  box: Rect;
  matrix: Matrix;
}

/** Figma's matrix for a gradient of a drawing on one of its shapes. */
export function svgWay(
  { kind, units, at, matrix }: Omit<RawGradient, "stops">,
  { own, box, matrix: shown }: ShapePlace,
): Way {
  const [x = 0, y = 0, right = 0, bottom = 0] = at;
  const [across, down] =
    kind === "linear"
      ? along([x, y], [right, bottom], [1, 1])
      : around([x, y], [right || 0.001, right || 0.001], [1, 1]);
  const toFigma: Matrix = [across[0], down[0], across[1], down[1], across[2], down[2]];
  const toUnits = units === "userSpaceOnUse" ? ([1, 0, 0, 1, 0, 0] as const) : back(onto(own));
  const toOwn = after(back(shown), onto(box));
  const [a, b, c, d, e, f] = after(toFigma, after(back(matrix), after(toUnits, toOwn)));
  return rounded([
    [a, c, e],
    [b, d, f],
  ]);
}

/** A colour and its place: "rgb(0, 0, 0) 50%". */
function stopOf(text: string): [colour: string, place: string] {
  const [colour = "", ...place] = wordsOf(text);
  return [colour, place.join(" ")];
}

const isPlace = (text: string) => /^(?:-?[\d.]|calc\()/.test(text);
export const isColour = (text: string) =>
  !isPlace(text) && !/^(?:to|at|from|circle|ellipse)\b/.test(text);
/** Everything but a colour with or without a place says how the gradient goes. */
const saysWay = (text: string) => !isColour(stopOf(text)[0]) || /^(?:closest|farthest)-/.test(text);

function partsOf(css: string): { kind: string; way: string; stops: string[] } {
  const [, kind = "", inside = ""] = /^([a-z-]+)-gradient\((.*)\)$/s.exec(css) ?? [];
  const [first = "", ...rest] = listed(inside);
  return saysWay(first)
    ? { kind, way: first, stops: rest }
    : { kind, way: "", stops: [first, ...rest].filter(Boolean) };
}

/** The colours of a gradient, by day or by night or dyed. */
export const coloursOf = (css: string): string[] =>
  partsOf(css).stops.map((text) => stopOf(text)[0]);

/** Where colours lie on a way of so many pixels, as shares of it. The sheet may leave some of the places out. */
function placesOf(places: readonly string[], long: number): number[] | undefined {
  const said = places.map((place) => (place === "" ? null : lengthOf(place, long)));
  if (said.includes(undefined)) return undefined;
  const at = said as (number | null)[];
  at[0] ??= 0;
  at[at.length - 1] ??= long;
  // None lies before the one that comes before it.
  let most = Number.NEGATIVE_INFINITY;
  for (const [index, place] of at.entries())
    if (place !== null) {
      most = Math.max(most, place);
      at[index] = most;
    }
  let before = 0;
  return at.map((place, index) => {
    if (place !== null) {
      before = index;
      return place / (long || 1);
    }
    const next = at.findIndex((other, later) => later > index && other !== null);
    const [a, b] = [at[before] ?? 0, at[next] ?? 0];
    return (a + ((b - a) * (index - before)) / (next - before)) / (long || 1);
  });
}

function angleOf(way: string, width: number, height: number): number | undefined {
  if (way === "") return 180;
  const [, number, unit] = /^(-?[\d.]+)(deg|rad|turn)$/.exec(way) ?? [];
  if (number) return Number(number) * (unit === "rad" ? 180 / Math.PI : unit === "turn" ? 360 : 1);
  const plain = { "to top": 0, "to right": 90, "to bottom": 180, "to left": 270 }[way];
  if (plain !== undefined) return plain;
  // To a corner: across the diagonal that joins the other two.
  const [, side, down] = /^to (?=.*(left|right))(?=.*(top|bottom))[a-z]+ [a-z]+$/.exec(way) ?? [];
  if (!down) return undefined;
  const slope = (Math.atan2(height, width) * 180) / Math.PI;
  if (down === "top") return side === "right" ? slope : 360 - slope;
  return side === "right" ? 180 - slope : 180 + slope;
}

const names: Readonly<Record<string, string>> = {
  ...{ left: "0%", top: "0%", center: "50%", right: "100%", bottom: "100%" },
};

/** A place in a box, "50% 0%" or "right bottom", in pixels. */
export function spotOf(text: string, [width, height]: Spot): Spot | undefined {
  const words = wordsOf(text);
  if (words.length === 1) words.push("center");
  if (words.length !== 2) return undefined;
  if (/^(top|bottom)$/.test(words[0] ?? "") || /^(left|right)$/.test(words[1] ?? ""))
    words.reverse();
  const [x, y] = [width, height].map((whole, at) => {
    const word = words[at] ?? "";
    return lengthOf(names[word] ?? word, whole);
  });
  return x === undefined || y === undefined ? undefined : [x, y];
}

/** How far a round gradient reaches to the side and down. */
function reachOf(text: string, [x, y]: Spot, [width, height]: Spot): Spot | undefined {
  const words = wordsOf(text);
  const lengths = words.filter(isPlace);
  const size = words.find((word) => /-(side|corner)$/.test(word)) ?? "farthest-corner";
  const isCircle = words.includes("circle") || lengths.length === 1;
  if (lengths.length > 0) {
    const [across, down] = [lengths[0], lengths[1] ?? lengths[0]].map((length, at) =>
      lengthOf(length ?? "", at === 0 ? width : height),
    );
    return across === undefined || down === undefined ? undefined : [across, down];
  }
  const pick = size.startsWith("closest") ? Math.min : Math.max;
  const [across, down] = [
    pick(Math.abs(x), Math.abs(width - x)),
    pick(Math.abs(y), Math.abs(height - y)),
  ];
  const isCorner = size.endsWith("corner");
  if (!isCircle) return isCorner ? [across * Math.SQRT2, down * Math.SQRT2] : [across, down];
  const far = isCorner ? Math.hypot(across, down) : pick(across, down);
  return [far, far];
}

/** Two points of a way, at these shares of it. */
const cut = ([x1, y1]: Spot, [x2, y2]: Spot, first: number, last: number): [Spot, Spot] => [
  [x1 + (x2 - x1) * first, y1 + (y2 - y1) * first],
  [x1 + (x2 - x1) * last, y1 + (y2 - y1) * last],
];

/** A gradient as a computed style writes it, in a box of this size. Nothing for one of another kind. */
export function gradientOf(css: string, width: number, height: number): CssGradient | undefined {
  const { kind: name, way, stops } = partsOf(css);
  const repeats = name.startsWith("repeating-");
  const kind = name.replace(/^repeating-/, "");
  if (!/^(?:linear|radial|conic)$/.test(kind) || stops.length < 2) return undefined;
  const [colours, places] = [
    stops.map((text) => stopOf(text)[0]),
    stops.map((text) => stopOf(text)[1]),
  ];
  if (!colours.every(isColour)) return undefined;
  const box: Spot = [width, height];

  if (kind === "conic") {
    const [, begin = "0deg"] = /^from\s+(\S+)/.exec(way) ?? [];
    const [, place = "50% 50%"] = /\bat\s+(.*)$/.exec(way) ?? [];
    const [angle, from] = [angleOf(begin, width, height), spotOf(place, box)];
    // An angle is a share of the way round like any length.
    const at = placesOf(
      places.map((one) => one.replace(/deg\b/g, "px")),
      360,
    );
    if (angle === undefined || !from || !at || Math.min(...at) < 0 || Math.max(...at) > 1)
      return undefined;
    const transform = rounded(turning(angle, from, box));
    const turn = (angle * Math.PI) / 180;
    const to: Spot = [from[0] + Math.sin(turn), from[1] - Math.cos(turn)];
    return { kind: "angular", repeats, colours, at, transform, from, to };
  }
  if (kind === "linear") {
    const angle = angleOf(way, width, height);
    if (angle === undefined) return undefined;
    const ends = endsAt(angle, width, height);
    const [[x1, y1], [x2, y2]] = ends;
    const at = placesOf(places, Math.hypot(x2 - x1, y2 - y1));
    if (!at) return undefined;
    // Figma's gradient ends where its line does, so one that goes on beyond it gets a longer line.
    const [first, last] = repeats ? [0, 1] : [Math.min(0, ...at), Math.max(1, ...at)];
    const [from, to] = cut(...ends, first, last);
    return {
      ...{ kind, repeats, colours, from, to },
      at: at.map((place) => (place - first) / (last - first)),
      transform: rounded(along(from, to, box)),
    };
  }
  const [size = "", place = "50% 50%"] = way.split(/\s*\bat\s+/);
  const from = spotOf(place, box);
  const reach = from && reachOf(size, from, box);
  if (!from || !reach) return undefined;
  const at = placesOf(places, reach[0]);
  if (!at || Math.min(...at) < 0) return undefined;
  const last = repeats ? 1 : Math.max(1, ...at);
  // One without a size shows its last colour alone.
  const [across, down] = reach.map((side) => Math.max(0.01, side * last)) as [number, number];
  return {
    ...{ kind: "radial", repeats, colours, from, to: [across, down] },
    at: at.map((place) => place / last),
    transform: rounded(around(from, [across, down], box)),
  };
}
