import type { CSSProperties } from "react";
import { type AnyColor, contrastRatio, convertColor, type OklchColor } from "./color-math.js";

/** One colour of a picture. */
export interface ImageColor {
  /** As CSS writes it: `"oklch(0.52 0.14 262)"`. */
  color: string;
  /** How much of the picture it covers, from 0 to 1. */
  share: number;
}

/** What a picture's colours come to. Plain data, so it can be stored as JSON beside the picture. */
export interface ImageColors {
  /** The most colourful one that covers at least 5%, or `undefined` for a picture that is nearly grey. */
  main: string | undefined;
  /** The colours, the largest first. */
  colors: readonly ImageColor[];
  /**
   * The CSS variables `--glowyx-image-color`, `--glowyx-image-surface` and `--glowyx-image-ink`, for
   * the `style` of a card. Each is right by day and in the dark.
   */
  style: CSSProperties & {
    "--glowyx-image-color": string;
    "--glowyx-image-surface": string;
    "--glowyx-image-ink": string;
  };
}

/** A place in OKLAB, and how many pixels are there. */
interface Spot {
  l: number;
  a: number;
  b: number;
  count: number;
}

/** Colours nearer to each other than this are one. */
const NEAR = 0.1;
/** Light and shade on one thing change its lightness more than its colour. */
const LIGHT_COUNTS = 0.65;
/** Less than this is an edge between two colours, or a speck. */
const SPECK = 0.025;
/** What `main` has to cover, and how much colour it needs: below that it is the noise of a grey photo. */
const MAIN_SHARE = 0.05;
const COLORFUL = 0.04;

const apart = (one: Spot, other: Spot) =>
  Math.hypot((one.l - other.l) * LIGHT_COUNTS, one.a - other.a, one.b - other.b);

/** Adds `more` to a spot, which moves to the middle of all that is in it. */
function add(to: Spot, more: Spot): void {
  const count = to.count + more.count;
  to.l += ((more.l - to.l) * more.count) / count;
  to.a += ((more.a - to.a) * more.count) / count;
  to.b += ((more.b - to.b) * more.count) / count;
  to.count = count;
}

function nearest(spots: readonly Spot[], spot: Spot): { at: Spot | undefined; distance: number } {
  let at: Spot | undefined;
  let distance = Number.POSITIVE_INFINITY;
  for (const other of spots) {
    const now = apart(other, spot);
    if (now < distance) {
      at = other;
      distance = now;
    }
  }
  return { at, distance };
}

const byCount = (one: Spot, other: Spot) => other.count - one.count;

/** Joins spots that lie close together, beginning with the largest. */
function join(spots: readonly Spot[]): Spot[] {
  const joined: Spot[] = [];
  for (const spot of [...spots].sort(byCount)) {
    const { at, distance } = nearest(joined, spot);
    if (at && distance < NEAR) add(at, spot);
    else joined.push({ ...spot });
  }
  return joined;
}

/**
 * Marks the pixels of a plain white or black border: what a product is photographed on, or the bars
 * round a film. It begins at a side that is all white or all black, and goes on as far as that does.
 * White inside the picture stays.
 */
function borderOf(pixels: ArrayLike<number>, width: number, height: number): Uint8Array {
  const plain = (at: number) => {
    const [r, g, b] = [pixels[at * 4], pixels[at * 4 + 1], pixels[at * 4 + 2]] as [
      number,
      number,
      number,
    ];
    return Math.min(r, g, b) >= 247 || Math.max(r, g, b) <= 8;
  };
  const row = (y: number) => Array.from({ length: width }, (_, x) => y * width + x);
  const column = (x: number) => Array.from({ length: height }, (_, y) => y * width + x);
  const isBorder = new Uint8Array(width * height);
  const next: number[] = [];
  const take = (at: number) => {
    if (isBorder[at] || !plain(at)) return;
    isBorder[at] = 1;
    next.push(at);
  };

  for (const side of [row(0), row(height - 1), column(0), column(width - 1)]) {
    if (side.filter(plain).length >= side.length * 0.9) side.forEach(take);
  }
  for (let at = next.pop(); at !== undefined; at = next.pop()) {
    const x = at % width;
    if (x > 0) take(at - 1);
    if (x < width - 1) take(at + 1);
    if (at >= width) take(at - width);
    if (at < width * (height - 1)) take(at + width);
  }
  return isBorder;
}

/** The pixels that count, in boxes of 32 steps for each channel: a photo has a few hundred of them. */
function spotsOf(pixels: ArrayLike<number>, width: number, height: number): Spot[] {
  const total = width * height;
  const border = borderOf(pixels, width, height);
  const isClear = (at: number) => (pixels[at * 4 + 3] as number) < 128;
  let inside = 0;
  for (let at = 0; at < total; at += 1) if (!isClear(at) && !border[at]) inside += 1;
  // A white page with a word on it is a white picture, and no border round a word.
  const keepBorder = inside < total * 0.02;

  const boxes = new Map<number, [r: number, g: number, b: number, count: number]>();
  for (let at = 0; at < total; at += 1) {
    if (isClear(at) || (border[at] && !keepBorder)) continue;
    const [r, g, b] = [pixels[at * 4], pixels[at * 4 + 1], pixels[at * 4 + 2]] as [
      number,
      number,
      number,
    ];
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const box = boxes.get(key);
    if (box) {
      box[0] += r;
      box[1] += g;
      box[2] += b;
      box[3] += 1;
    } else boxes.set(key, [r, g, b, 1]);
  }

  // In an order of their own, and not in the picture's: so it is the same however it is turned.
  return [...boxes]
    .sort(([one], [other]) => one - other)
    .map(([, [r, g, b, count]]) => {
      const rgb = { space: "rgb", r: r / count, g: g / count, b: b / count, alpha: 1 } as const;
      const { l, c, h } = convertColor(rgb, "oklch");
      const hue = (h * Math.PI) / 180;
      return { l, a: c * Math.cos(hue), b: c * Math.sin(hue), count };
    });
}

function groupsOf(spots: readonly Spot[]): Spot[] {
  let groups = join(spots);
  // Where a colour ended up in the first round depends on who came first. Twice more, each goes to
  // the nearest of all.
  for (let round = 0; round < 2; round += 1) {
    const moved = groups.map((group) => ({ ...group, count: 0 }));
    for (const spot of spots) {
      const { at } = nearest(groups, spot);
      if (at) add(moved[groups.indexOf(at)] as Spot, spot);
    }
    groups = moved.filter(({ count }) => count > 0);
  }
  return join(groups).sort(byCount);
}

const oklch = (l: number, c: number, h: number): OklchColor => ({
  space: "oklch",
  l,
  c,
  h,
  alpha: 1,
});

const colorOf = ({ l, a, b }: Spot) =>
  oklch(l, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360);

const digits = (value: number, decimals: number) => Number(value.toFixed(decimals));

/** As a usual screen shows it: without the chroma it doesn't have. */
function write(color: OklchColor): string {
  const { l, c, h } = convertColor(convertColor(color, "rgb"), "oklch");
  const chroma = digits(c, 3);
  return `oklch(${digits(l, 3)} ${chroma} ${chroma ? digits(h, 1) : 0})`;
}

/** The first of the lightnesses from `l` on, step by step, that stands out enough from `ground`. */
function against(ground: AnyColor, { l, c, h }: OklchColor, step: number, ratio: number) {
  let color = oklch(l, c, h);
  while (contrastRatio(color, ground) < ratio && color.l > 0 && color.l < 1) {
    color = oklch(color.l + step, c, h);
  }
  return color;
}

/** `--glow-dark` is 0 by day and 1 in the dark, wherever the class `dark` stands. */
const byMode = (day: OklchColor, dark: OklchColor) =>
  `color-mix(in oklab, ${write(day)}, ${write(dark)} calc(var(--glow-dark, 0) * 100%))`;

/** A little over what WCAG asks for, for what the rounding of digits takes away. */
const TEXT = 4.6;
const SHAPE = 3.1;

function styleOf(main: OklchColor | undefined): ImageColors["style"] {
  const variables = (color: string, surface: string, ink: string) => ({
    "--glowyx-image-color": color,
    "--glowyx-image-surface": surface,
    "--glowyx-image-ink": ink,
  });
  if (!main) return variables("var(--primary)", "var(--muted)", "var(--foreground)");

  const { c, h } = main;
  // The hue is the picture's, the rest is what a quiet ground needs.
  const day = oklch(0.94, Math.min(c * 0.3, 0.04), h);
  const dark = oklch(0.25, Math.min(c * 0.35, 0.045), h);
  return variables(
    byMode(against(day, main, -0.01, SHAPE), against(dark, main, 0.01, SHAPE)),
    byMode(day, dark),
    byMode(
      against(day, oklch(0.34, Math.min(c, 0.09), h), -0.01, TEXT),
      against(dark, oklch(0.93, Math.min(c, 0.035), h), 0.01, TEXT),
    ),
  );
}

/**
 * The main colours of a picture, from its pixels: red, green, blue and alpha of each from 0 to 255, as
 * a canvas or an image library gives them. A small copy, 48 by 48, says the same as the whole photo.
 * Clear pixels and a plain white or black border don't count. The same pixels give the same colours.
 */
export function imageColors(
  pixels: ArrayLike<number>,
  width: number,
  height: number,
  count = 5,
): ImageColors {
  const groups = groupsOf(spotsOf(pixels, width, height));
  const all = groups.reduce((sum, group) => sum + group.count, 0);
  const large = groups.filter((group) => group.count >= all * SPECK);
  // In a picture of nothing but specks, the largest of them.
  const shown = (large.length > 0 ? large : groups.slice(0, 1)).map((group) => ({
    color: colorOf(group),
    share: digits(group.count / all, 3),
  }));

  let main: OklchColor | undefined;
  for (const { color, share } of shown) {
    if (share >= MAIN_SHARE && color.c >= COLORFUL && color.c > (main?.c ?? 0)) main = color;
  }
  return {
    main: main && write(main),
    colors: shown
      .slice(0, Math.max(1, Math.floor(count) || 1))
      .map(({ color, share }) => ({ color: write(color), share })),
    style: styleOf(main),
  };
}

/** What stands in while there is nothing to go by: no colours, and the theme's own surface and text. */
export const noImageColors: ImageColors = /* @__PURE__ */ Object.freeze({
  main: undefined,
  colors: [],
  style: /* @__PURE__ */ styleOf(undefined),
});
