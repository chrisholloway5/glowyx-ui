/** Colours as a browser writes them, and as Figma counts them. */
import { converter, parse } from "culori";
import type { Rgba } from "../../apps/figma/src/kit.ts";

const toRgb = converter("rgb");
const held = (x: number | undefined) => Math.round(Math.min(1, Math.max(0, x ?? 0)) * 1e4) / 1e4;

/** "oklch(0.5 0.22 265)" as red, green, blue and opacity. A colour outside sRGB is cut off, as on a screen. */
export function rgbaOf(css: string): Rgba {
  const colour = parse(css);
  if (!colour) throw new Error(`"${css}" is no colour`);
  const { r, g, b, alpha = 1 } = toRgb(colour);
  return [held(r), held(g), held(b), held(alpha)];
}

/** Closer than a screen can show. */
export const sameColour = (a: Rgba, b: Rgba, off = 0.006): boolean =>
  (a[3] < 0.002 && b[3] < 0.002) || a.every((part, at) => Math.abs(part - (b[at] ?? 0)) <= off);

/** Splits at the commas that stand in no brackets. */
export function listed(text: string): string[] {
  const found = [""];
  let depth = 0;
  for (const letter of text) {
    if (letter === "(") depth++;
    if (letter === ")") depth--;
    if (letter === "," && depth === 0) found.push("");
    else found[found.length - 1] += letter;
  }
  return found.map((part) => part.trim()).filter(Boolean);
}

export interface CssShadow {
  inner: boolean;
  x: number;
  y: number;
  blur: number;
  spread: number;
  colour: string;
}

/** The shadows of a computed `box-shadow`, the topmost first. The ones that show nothing are left in. */
export function shadowsOf(css: string): CssShadow[] {
  if (css === "none" || css === "") return [];
  return listed(css).map((one) => {
    const inner = /\binset\b/.test(one);
    const rest = one.replace(/\binset\b/, "").trim();
    const [, colour = "rgba(0, 0, 0, 0)"] =
      /((?:[a-z-]+\([^)]*\))|#\w+|\b[a-z]+\b(?![\w(]))/i.exec(rest) ?? [];
    const [x = 0, y = 0, blur = 0, spread = 0] = (
      rest.replace(colour, "").match(/-?[\d.]+(?:e-?\d+)?(?=px|\b)/g) ?? []
    ).map(Number);
    return { inner, x, y, blur, spread, colour };
  });
}
