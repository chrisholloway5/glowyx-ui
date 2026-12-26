/** What a `clip-path` leaves of a box. Charts cut a plain box to the shape of the area under a line. */
import type { GradientPaint, KitPaint } from "../../apps/figma/src/kit.ts";
import { lengthOf, wordsOf } from "./lengths.ts";
import type { Rect } from "./page/read.ts";

/** "whole" when nothing of the box is cut off, a path from the box's corner, or "strange". */
export type Cut = "whole" | "strange" | { data: string; rule: "NONZERO" | "EVENODD" };

/** A place in a box: "center", "50% 0%". Lengths count from the left and the top. */
const spots: Readonly<Record<string, string>> = {
  ...{ left: "0%", top: "0%", center: "50%", right: "100%", bottom: "100%" },
};

/** A circle or an ellipse. */
function roundOf(kind: string, inside: string, [, , width, height]: Rect): Cut {
  const [size = "", place = "center"] = inside.split(/\s*\bat\s+/);
  const [across = "50%", down = "50%"] = wordsOf(place).map((word) => spots[word] ?? word);
  const [x, y] = [lengthOf(across, width), lengthOf(down, height)];
  if (x === undefined || y === undefined) return "strange";
  const sides = [
    [Math.abs(x), Math.abs(width - x)],
    [Math.abs(y), Math.abs(height - y)],
  ] as const;
  const [first = "closest-side", second = first] = wordsOf(size);
  // A share of a circle is one of something between both sides.
  const long = [width, height].map((side) =>
    kind === "circle" ? Math.hypot(width, height) / Math.SQRT2 : side,
  );
  const reach = (word: string, axis: 0 | 1) => {
    const near = kind === "circle" ? sides.flat() : sides[axis];
    if (word === "closest-side") return Math.min(...near);
    return word === "farthest-side" ? Math.max(...near) : lengthOf(word, long[axis] ?? 0);
  };
  const [rx, ry] = [reach(first, 0), reach(second, 1)];
  if (rx === undefined || ry === undefined) return "strange";
  const half = (side: number) => `A ${rx} ${ry} 0 1 1 ${x + side * rx} ${y}`;
  return { data: `M ${x + rx} ${y} ${half(-1)} ${half(1)} Z`, rule: "NONZERO" };
}

function insetOf(inside: string, [, , width, height]: Rect, isFull: boolean): Cut {
  const [sides = "", round] = inside.split(/\s+round\s+/);
  const [top = "0", right = top, bottom = top, left = right] = wordsOf(sides);
  const [t, r, b, l] = [
    lengthOf(top, height),
    lengthOf(right, width),
    lengthOf(bottom, height),
    lengthOf(left, width),
  ];
  if (t === undefined || r === undefined || b === undefined || l === undefined) return "strange";
  if (!isFull && t <= 0 && r <= 0 && b <= 0 && l <= 0) return "whole";
  const [x, y] = [width - r, height - b];
  const corner = round === undefined ? 0 : lengthOf(round, Math.min(x - l, y - t));
  if (corner === undefined) return "strange";
  if (corner > 0) {
    const c = Math.min(corner, (x - l) / 2, (y - t) / 2);
    const to = (px: number, py: number) => `A ${c} ${c} 0 0 1 ${px} ${py}`;
    const sides = [
      `M ${l + c} ${t} L ${x - c} ${t} ${to(x, t + c)} L ${x} ${y - c} ${to(x - c, y)}`,
      `L ${l + c} ${y} ${to(l, y - c)} L ${l} ${t + c} ${to(l + c, t)} Z`,
    ];
    return { data: sides.join(" "), rule: "NONZERO" };
  }
  return { data: `M ${l} ${t} L ${x} ${t} L ${x} ${y} L ${l} ${y} Z`, rule: "NONZERO" };
}

/** A box that is full may have something in it that sticks out, and is cut off where the box isn't. */
export function cutOf(css: string, box: Rect, isFull = false): Cut {
  if (css === "" || css === "none") return "whole";
  const [, kind, inside = ""] = /^(\w+)\((.*)\)$/s.exec(css) ?? [];
  if (kind === "inset") return insetOf(inside, box, isFull);
  if (kind === "circle" || kind === "ellipse") return roundOf(kind, inside, box);
  const [, word, list = inside] = /^(evenodd|nonzero),\s*(.*)$/s.exec(inside) ?? [];
  const rule = word === "evenodd" ? "EVENODD" : "NONZERO";
  const [, data] = /^(["'])(.+)\1$/s.exec(list)?.slice(1) ?? [];
  if (kind === "path" && data) return { data, rule };
  if (kind !== "polygon") return "strange";
  const [, , width, height] = box;
  const points = list.split(/,(?![^(]*\))/).map((pair) => {
    const [x = "", y = ""] = wordsOf(pair);
    return [lengthOf(x, width), lengthOf(y, height)] as const;
  });
  if (points.length < 3 || points.some(([x, y]) => x === undefined || y === undefined))
    return "strange";
  const [first, ...rest] = points.map(([x, y]) => `${x} ${y}`);
  return { data: `M ${first} ${rest.map((point) => `L ${point}`).join(" ")} Z`, rule };
}

/** The rectangle that a path is, in its own coordinates, or undefined when it is another shape. */
export function rectangleOf(cut: Exclude<Cut, string>): Rect | undefined {
  const numbers = (cut.data.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  if (/[^MLZ\d.e\s-]/.test(cut.data) || (numbers.length !== 8 && numbers.length !== 10))
    return undefined;
  const xs = numbers.filter((_, at) => at % 2 === 0);
  const ys = numbers.filter((_, at) => at % 2 === 1);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
  const near = (a: number, b: number) => Math.abs(a - b) < 0.01;
  const corners =
    xs.every((x) => near(x, left) || near(x, right)) &&
    ys.every((y) => near(y, top) || near(y, bottom));
  const straight = xs.every((x, at) => {
    const next = (at + 1) % xs.length;
    return near(x, xs[next] ?? x) || near(ys[at] ?? 0, ys[next] ?? 0);
  });
  return corners && straight ? [left, top, right - left, bottom - top] : undefined;
}

/** A fill of a box for a part of it. A gradient still runs across the whole box. */
export function cropped(paint: KitPaint, [x, y, w, h]: Rect, [, , width, height]: Rect): KitPaint {
  if (paint.kind === "solid" || paint.kind === "image") return paint;
  const row = ([a, b, c]: readonly [number, number, number]) =>
    [(a * w) / width, (b * h) / height, c + (a * x) / width + (b * y) / height] as const;
  const [across, down] = paint.transform;
  const transform: GradientPaint["transform"] = [row(across), row(down)];
  return { ...paint, transform };
}
