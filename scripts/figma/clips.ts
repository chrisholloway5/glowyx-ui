/** What a `clip-path` leaves of a box. Charts cut a plain box to the shape of the area under a line. */
import type { GradientPaint, KitPaint } from "../../apps/figma/src/kit.ts";
import type { Rect } from "./page/read.ts";

/** "whole" when nothing of the box is cut off, a path from the box's corner, or "strange". */
export type Cut = "whole" | "strange" | { data: string; rule: "NONZERO" | "EVENODD" };

/** "50%", "12px" or "calc(50% + 3px)" in pixels. */
function lengthOf(text: string, whole: number): number | undefined {
  const parts = text.replace(/^calc\(|\)$/g, "").match(/[+-]?\s*[\d.]+(?:e-?\d+)?(?:px|%)?/g);
  if (!parts || /[*/]/.test(text)) return undefined;
  let sum = 0;
  for (const part of parts) {
    const number = Number.parseFloat(part.replace(/\s/g, ""));
    if (part.endsWith("%")) sum += (number * whole) / 100;
    else if (part.endsWith("px") || number === 0) sum += number;
    else return undefined;
  }
  return sum;
}

/** Splits at spaces outside brackets. */
const words = (text: string) => text.trim().match(/(?:[^\s(]+\([^)]*\)|[^\s()]+)/g) ?? [];

function insetOf(inside: string, [, , width, height]: Rect): Cut {
  const [sides = "", round] = inside.split(/\s+round\s+/);
  const [top = "0", right = top, bottom = top, left = right] = words(sides);
  const [t, r, b, l] = [
    lengthOf(top, height),
    lengthOf(right, width),
    lengthOf(bottom, height),
    lengthOf(left, width),
  ];
  if (t === undefined || r === undefined || b === undefined || l === undefined) return "strange";
  if (t <= 0 && r <= 0 && b <= 0 && l <= 0) return "whole";
  if (round && !/^0(px)?$/.test(round)) return "strange";
  const [x, y] = [width - r, height - b];
  return { data: `M ${l} ${t} L ${x} ${t} L ${x} ${y} L ${l} ${y} Z`, rule: "NONZERO" };
}

export function cutOf(css: string, box: Rect): Cut {
  if (css === "" || css === "none") return "whole";
  const [, kind, inside = ""] = /^(\w+)\((.*)\)$/s.exec(css) ?? [];
  if (kind === "inset") return insetOf(inside, box);
  if (kind !== "polygon") return "strange";
  const [, , width, height] = box;
  const [, rule, list = inside] = /^(evenodd|nonzero),\s*(.*)$/s.exec(inside) ?? [];
  const points = list.split(/,(?![^(]*\))/).map((pair) => {
    const [x = "", y = ""] = words(pair);
    return [lengthOf(x, width), lengthOf(y, height)] as const;
  });
  if (points.length < 3 || points.some(([x, y]) => x === undefined || y === undefined))
    return "strange";
  const [first, ...rest] = points.map(([x, y]) => `${x} ${y}`);
  return {
    data: `M ${first} ${rest.map((point) => `L ${point}`).join(" ")} Z`,
    rule: rule === "evenodd" ? "EVENODD" : "NONZERO",
  };
}

/** The rectangle that a path is, in its own coordinates, or undefined when it is another shape. */
export function rectangleOf(cut: Exclude<Cut, string>): Rect | undefined {
  const numbers = (cut.data.match(/-?[\d.]+(?:e-?\d+)?/g) ?? []).map(Number);
  if (numbers.length !== 8 && numbers.length !== 10) return undefined;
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
  if (paint.kind !== "linear" && paint.kind !== "radial") return paint;
  const row = ([a, b, c]: readonly [number, number, number]) =>
    [(a * w) / width, (b * h) / height, c + (a * x) / width + (b * y) / height] as const;
  const [across, down] = paint.transform;
  const transform: GradientPaint["transform"] = [row(across), row(down)];
  return { ...paint, transform };
}
