/**
 * The colour arithmetic the theme maker and the themes' pages need, and no more: hex to OKLCH and
 * back, the largest chroma sRGB holds, mixing, and WCAG contrast. color.test.ts holds it to culori.
 * Plain Node reads this file too.
 */

/** Lightness 0 to 1, chroma, hue in degrees. */
export type Oklch = readonly [l: number, c: number, h: number];
/** Gamma-encoded sRGB, each channel 0 to 1. */
export type Rgb = readonly [r: number, g: number, b: number];

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

const COLOUR = /^oklch\(\s*([\d.]+)(%?)\s+([\d.]+)(%?)\s+(-?[\d.]+)(?:deg)?\s*\)$/;

/** A colour as our theme files write it, "oklch(0.5 0.22 265)". `undefined` for anything else, a see-through one too. */
export function readOklch(text: string | undefined): Oklch | undefined {
  const [, l, lShare, c, cShare, h] = COLOUR.exec(text?.trim() ?? "") ?? [];
  if (l === undefined) return undefined;
  const lightness = Number(l) / (lShare ? 100 : 1);
  const chroma = Number(c) * (cShare ? 0.004 : 1);
  const hue = Number(h);
  // Only turned where it has to be, or 89.1 comes back as 89.10000000000002.
  return [lightness, chroma, hue >= 0 && hue < 360 ? hue : ((hue % 360) + 360) % 360];
}

export const oklchCss = ([l, c, h]: Oklch) => `oklch(${l} ${c} ${h})`;

/** "#2351de" → its channels. The hex must be six digits: read-color.ts turns what people type into one. */
export function hexToRgb(hex: string): Rgb {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgbToHex(rgb: Rgb): string {
  return `#${rgb
    .map((v) =>
      Math.round(v * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

function rgbToOklab(rgb: Rgb): [number, number, number] {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number];
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

/** Linear-light sRGB, which may lie outside 0 to 1. */
function oklabToLinear(L: number, a: number, b: number): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const toLab = ([l, c, h]: Oklch) =>
  [l, c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)] as const;

export function hexToOklch(hex: string): Oklch {
  const [l, a, b] = rgbToOklab(hexToRgb(hex));
  return [l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}

/** Rounds to the 8 bits a screen gets, so contrast is measured on what is shown. */
const to8Bit = (linear: readonly number[]) =>
  linear.map((v) => Math.round(toGamma(Math.min(1, Math.max(0, v))) * 255) / 255) as unknown as Rgb;

export function oklchToRgb(color: Oklch): Rgb {
  return to8Bit(oklabToLinear(...toLab(color)));
}

/** Whether sRGB holds the colour, but for a rounding error no 8-bit screen can show. */
const inSrgb = (color: Oklch) =>
  oklabToLinear(...toLab(color)).every((v) => v > -0.0001 && v < 1.0001);

const round = (value: number, digits: number) => Number(value.toFixed(digits));

/**
 * The colour as the stylesheet writes it: rounded, and with only as much chroma as sRGB holds at
 * that lightness and hue. Rounding here means every check runs on the very numbers people copy.
 */
export function fitToSrgb([l, c, h]: Oklch): Oklch {
  const [L, H] = [round(l, 3), round(h, 1)];
  const fits = (chroma: number) => inSrgb([L, chroma, H]);
  let low = 0;
  let high = c;
  for (let i = 0; i < 12 && !fits(high); i += 1) {
    const middle = (low + high) / 2;
    if (fits(middle)) low = middle;
    else high = middle;
  }
  const chroma = Math.floor((fits(high) ? high : low) * 1000 + 1e-6) / 1000;
  return [L, chroma, chroma === 0 ? 0 : H];
}

/** A hex colour in OKLCH, with the fewest digits that give the same hex back. */
export function exactOklch(hex: string): Oklch {
  const [l, c, h] = hexToOklch(hex);
  const written = (dl: number, dc: number, dh: number): Oklch => {
    const chroma = round(c, dc);
    return [round(l, dl), chroma, chroma === 0 ? 0 : round(h, dh)];
  };
  for (const color of [written(2, 2, 0), written(3, 3, 1)]) {
    if (inSrgb(color) && rgbToHex(oklchToRgb(color)) === hex) return color;
  }
  return written(4, 5, 2);
}

/** The hex of a colour that a theme's file writes: what a screen shows of it. */
export function exactHex(text: string | undefined): string | undefined {
  const color = readOklch(text);
  return color && rgbToHex(oklchToRgb(color));
}

/** `top` at `alpha` over `under`, blended as the browser blends layers. */
export function over(top: Rgb, alpha: number, under: Rgb): Rgb {
  return top.map((v, i) => v * alpha + (under[i] ?? 0) * (1 - alpha)) as unknown as Rgb;
}

/** `color-mix(in oklab, a share, b)`. */
export function mixOklab(a: Oklch, share: number, b: Oklch): Rgb {
  const [x, y] = [toLab(a), toLab(b)];
  const at = (i: 0 | 1 | 2) => x[i] * share + y[i] * (1 - share);
  return to8Bit(oklabToLinear(at(0), at(1), at(2)));
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(toLinear) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** The WCAG contrast ratio, 1 to 21. */
export function contrast(a: Rgb, b: Rgb): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** How far apart two colours look: distance in OKLab, where about 0.02 is the least people notice. */
export function difference(a: Oklch, b: Oklch): number {
  const [x, y] = [toLab(a), toLab(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
}
