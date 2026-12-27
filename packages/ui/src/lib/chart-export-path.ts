/** What a `DOMMatrix` and the answer of `getScreenCTM` have in common. */
export interface Matrix {
  a: number;
  b: number;
  c: number;
  d: number;
  e: number;
  f: number;
}

export const identity: Matrix = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };

/** First `n`, then `m`, as `DOMMatrix.multiply` has it. */
export const multiply = (m: Matrix, n: Matrix): Matrix => ({
  a: m.a * n.a + m.c * n.b,
  b: m.b * n.a + m.d * n.b,
  c: m.a * n.c + m.c * n.d,
  d: m.b * n.c + m.d * n.d,
  e: m.a * n.e + m.c * n.f + m.e,
  f: m.b * n.e + m.d * n.f + m.f,
});

/** How much longer a line gets: of a stretched drawing the mean of both ways. */
export const scaleOf = ({ a, b, c, d }: Matrix) => Math.sqrt(Math.abs(a * d - b * c));

/** A length in pixels as a file has it: a hundredth is less than anybody sees, also at four times the size. */
export const short = (value: number) => Math.round(value * 100) / 100 + 0;

/** The six numbers keep more digits, since they are multiplied by places. */
export const matrixText = ({ a, b, c, d, e, f }: Matrix) =>
  `matrix(${[a, b, c, d, e, f].map((value) => Number(value.toFixed(5)) + 0).join(" ")})`;

const counts: Readonly<Record<string, number>> = {
  M: 2,
  L: 2,
  H: 1,
  V: 1,
  C: 6,
  S: 4,
  Q: 4,
  T: 2,
  A: 7,
  Z: 0,
};

/**
 * The same path with every place carried through the matrix, so that a stroke keeps its width where the drawing was
 * stretched: programs outside of browsers don't know `non-scaling-stroke`. An arc that is both turned and stretched
 * comes out a little off; no chart has one. Like a browser, it draws a broken path up to the fault.
 */
export function transformPath(path: string, matrix: Matrix): string {
  const { a, b, c, d, e, f } = matrix;
  const turned = (Math.atan2(b, a) * 180) / Math.PI;
  const mirrored = a * d - b * c < 0;
  const put = (x: number, y: number) => `${short(a * x + c * y + e)} ${short(b * x + d * y + f)}`;

  let out = "";
  let at = 0;
  let command = "";
  let [x, y, startX, startY] = [0, 0, 0, 0];
  const read = (pattern: RegExp) => {
    pattern.lastIndex = at;
    const found = pattern.exec(path)?.[0];
    if (found) at += found.length;
    return found;
  };
  while (true) {
    read(/[\s,]+/y);
    command = read(/[a-z]/iy) ?? command;
    const name = command.toUpperCase();
    const count = counts[name];
    if (at >= path.length && name !== "Z") return out;
    if (count === undefined) return out;
    const numbers: number[] = [];
    for (let i = 0; i < count; i++) {
      read(/[\s,]+/y);
      // The two flags of an arc need nothing between them: "a9 9 0 11-6 8".
      const flag = name === "A" && (i === 3 || i === 4);
      const text = read(flag ? /[01]/y : /[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?/iy);
      if (text === undefined) return out;
      numbers.push(Number(text));
    }
    if (name === "Z") {
      out += "Z";
      [x, y] = [startX, startY];
      // Nothing but a new letter may follow.
      command = "";
      continue;
    }
    const [baseX, baseY] = command === name ? [0, 0] : [x, y];
    const [first = 0, second = 0, angle = 0, large = 0, sweep = 0, endX = 0, endY = 0] = numbers;
    if (name === "H" || name === "V") {
      if (name === "H") x = baseX + first;
      else y = baseY + first;
      out += `L${put(x, y)}`;
    } else if (name === "A") {
      [x, y] = [baseX + endX, baseY + endY];
      const radii = `${short(first * Math.hypot(a, b))} ${short(second * Math.hypot(c, d))}`;
      out += `A${radii} ${short(angle + turned)} ${large} ${mirrored ? 1 - sweep : sweep} ${put(x, y)}`;
    } else {
      const points: string[] = [];
      let [toX, toY] = [x, y];
      for (let i = 0; i < count; i += 2) {
        [toX, toY] = [baseX + (numbers[i] as number), baseY + (numbers[i + 1] as number)];
        points.push(put(toX, toY));
      }
      [x, y] = [toX, toY];
      out += `${name}${points.join(" ")}`;
    }
    if (name === "M") {
      [startX, startY] = [x, y];
      // Further pairs are lines.
      command = command === "M" ? "L" : "l";
    }
  }
}

/** The path of an SVG shape in the units of its drawing. Empty for what isn't one. */
export function shapePath(shape: Element, style?: CSSStyleDeclaration): string {
  const get = (name: string) => {
    const own = (shape as unknown as Record<string, SVGAnimatedLength | undefined>)[name];
    return own?.baseVal?.value ?? (Number.parseFloat(shape.getAttribute(name) ?? "") || 0);
  };
  switch (shape.tagName.toLowerCase()) {
    case "path":
      return shape.getAttribute("d") ?? "";
    case "line":
      return `M${get("x1")} ${get("y1")}L${get("x2")} ${get("y2")}`;
    case "polyline":
    case "polygon": {
      const points = shape.getAttribute("points")?.trim();
      return points ? `M${points}${shape.tagName.toLowerCase() === "polygon" ? "Z" : ""}` : "";
    }
    case "circle":
    case "ellipse": {
      const round = shape.tagName.toLowerCase() === "circle";
      const [cx, cy, rx, ry] = [
        get("cx"),
        get("cy"),
        get(round ? "r" : "rx"),
        get(round ? "r" : "ry"),
      ];
      if (!(rx > 0 && ry > 0)) return "";
      // From 3 o'clock on, clockwise, where a browser begins to count the dashes.
      return `M${cx + rx} ${cy}A${rx} ${ry} 0 1 1 ${cx - rx} ${cy}A${rx} ${ry} 0 1 1 ${cx + rx} ${cy}Z`;
    }
    case "rect": {
      // A class can give the radius too, and `auto` is the other one's.
      const radius = (name: "rx" | "ry") => Number.parseFloat(style?.[name] ?? "") || get(name);
      const [rx, ry] = [radius("rx"), radius("ry")];
      const corner = [rx || ry, ry || rx] as const;
      return boxPath({ x: get("x"), y: get("y"), width: get("width"), height: get("height") }, [
        corner,
        corner,
        corner,
        corner,
      ]);
    }
    default:
      return "";
  }
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** From the upper left corner on, clockwise: across and down. */
export type Corners = readonly (readonly [number, number])[];

/**
 * A box with its corners, which shrink together where two don't fit beside each other, as in CSS. With `sides`, from the
 * upper one on clockwise, only the lines along those, and the corners at their ends.
 */
export function boxPath(
  { x, y, width, height }: Rect,
  corners: Corners = [],
  sides?: readonly boolean[],
): string {
  if (!(width > 0 && height > 0)) return "";
  const at = (i: number, way: 0 | 1) => Math.max(0, corners[i]?.[way] ?? 0);
  const fit = Math.min(
    1,
    width / (at(0, 0) + at(1, 0) || width),
    width / (at(2, 0) + at(3, 0) || width),
    height / (at(1, 1) + at(2, 1) || height),
    height / (at(0, 1) + at(3, 1) || height),
  );
  const r = (i: number, way: 0 | 1) => short(at(i, way) * fit);
  const [left, top, right, bottom] = [x, y, x + width, y + height];
  const arc = (i: number, toX: number, toY: number) =>
    r(i, 0) && r(i, 1) ? `A${r(i, 0)} ${r(i, 1)} 0 0 1 ${short(toX)} ${short(toY)}` : "";
  const round = (i: number) =>
    r(i, 0) && r(i, 1) ? ([r(i, 0), r(i, 1)] as const) : ([0, 0] as const);
  const [tl, tr, br, bl] = [round(0), round(1), round(2), round(3)];
  // Where the straight part of each side begins and ends.
  const lines = [
    [left + tl[0], top, right - tr[0], top],
    [right, top + tr[1], right, bottom - br[1]],
    [right - br[0], bottom, left + bl[0], bottom],
    [left, bottom - bl[1], left, top + tl[1]],
  ] as const;
  const line = (i: number) => lines[i % 4] as (typeof lines)[number];
  const place = (by: "M" | "L", toX: number, toY: number) => `${by}${short(toX)} ${short(toY)}`;
  const has = (i: number) => !sides || sides[i % 4] === true;
  const open = [0, 1, 2, 3].findIndex((i) => has(i) && !has(i + 3));
  let out = open < 0 ? place("M", line(0)[0], line(0)[1]) : "";
  for (let i = Math.max(0, open), n = 0; n < 4; i++, n++) {
    if (!has(i)) continue;
    const [fromX, fromY, toX, toY] = line(i);
    if (!has(i + 3)) {
      const [, , beforeX, beforeY] = line(i + 3);
      out += place("M", beforeX, beforeY) + arc(i % 4, fromX, fromY);
    }
    out += place("L", toX, toY) + arc((i + 1) % 4, line(i + 1)[0], line(i + 1)[1]);
  }
  return open < 0 ? `${out}Z` : out;
}

/** Parts a CSS value at the commas, or at the spaces, that aren't inside brackets. */
export function splitValue(text: string, by: "," | " " = ","): string[] {
  const parts: string[] = [];
  let [depth, from] = [0, 0];
  for (let i = 0; i <= text.length; i++) {
    const sign = text[i];
    if (sign === "(") depth++;
    else if (sign === ")") depth--;
    else if (i === text.length || (sign === by && depth === 0)) {
      const part = text.slice(from, i).trim();
      if (part) parts.push(part);
      from = i + 1;
    }
  }
  return parts;
}

/** A computed length in pixels: `12%` of `whole`, `4px`, or a sum such as `calc(50% - 4px)`. */
export function lengthOf(text: string | undefined, whole: number): number {
  let sum = 0;
  for (const [, sign, digits, unit] of (text ?? "").matchAll(
    /([+-]\s*)?(\d*\.?\d+(?:e[+-]?\d+)?)(%|px)?/gi,
  )) {
    const value = Number(digits) * (unit === "%" ? whole / 100 : 1);
    sum += sign?.startsWith("-") ? -value : value;
  }
  return sum;
}
