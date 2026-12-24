/**
 * The step between a gradient as numbers, which a picker edits and a database stores, and as CSS.
 * Kept free of "use client", so that a page can draw a stored gradient on the server.
 */
import {
  type AnyColor,
  convertColor,
  formatColor,
  isInGamut,
  type OklchColor,
  parseColor,
  type RgbColor,
} from "./color-math.js";

export interface GradientStop {
  /** Tells it from the others while it is moved past them. */
  id: string;
  /** Any colour of CSS. `parseGradient` gives only what `parseColor` reads. */
  color: string;
  /** Its place, from 0 to 100. CSS may name one outside, and it is kept. */
  at: number;
}

export interface Gradient {
  kind: "linear" | "radial" | "conic";
  /** In degrees, clockwise: where a linear one leads (0 is up), or where a conic one starts. A radial one has none. */
  angle: number;
  /** In any order. Of several at one place the last one wins from there on, which makes a hard edge. */
  stops: readonly GradientStop[];
  /**
   * What the colours are mixed in. `"oklch"` keeps them bright on the way, `"srgb"` is what CSS does
   * with hex colours, and `"oklab"` what it does with `oklch()`, unless it is told. Default `"oklch"`.
   */
  space?: "oklch" | "oklab" | "srgb" | undefined;
  /** Only for a radial one. Default `"ellipse"`, which takes the shape of the box. */
  shape?: "ellipse" | "circle" | undefined;
}

type Space = NonNullable<Gradient["space"]>;

// ---- Colours.

/** A stop's colour. One in OKLCH as it is written, since parseColor brings it into sRGB. */
function readColor(text: string): AnyColor | null {
  const color = parseColor(text);
  const [, l, percent, c, h] = /^oklch\(([\d.]+)(%?) ([\d.]+) ([\d.]+)[ )]/.exec(text) ?? [];
  if (!color || h === undefined) return color;
  const light = Number(l) / (percent ? 100 : 1);
  return { space: "oklch", l: light, c: Number(c), h: Number(h), alpha: color.alpha };
}

/** Below this a colour is a grey, whose hue says nothing. */
const GREY = 1e-4;

/**
 * The colour at a share of the way from one to the other, as browsers mix it: weighed by its alpha,
 * so that a clear colour doesn't darken the way, and round the shorter side of the hues.
 */
function mix(from: AnyColor, to: AnyColor, share: number, space: Space): RgbColor | OklchColor {
  const alpha = from.alpha + (to.alpha - from.alpha) * share;
  const weight = alpha > 0 ? (to.alpha * share) / alpha : share;
  const between = (a: number, b: number) => a + (b - a) * weight;
  if (space === "srgb") {
    const [a, b] = [convertColor(from, "rgb"), convertColor(to, "rgb")];
    const rgb = { r: between(a.r, b.r), g: between(a.g, b.g), b: between(a.b, b.b) };
    return { space: "rgb", ...rgb, alpha };
  }
  const [a, b] = [convertColor(from, "oklch"), convertColor(to, "oklch")];
  const l = between(a.l, b.l);
  let c = between(a.c, b.c);
  let h: number;
  if (space === "oklab") {
    const radians = Math.PI / 180;
    const x = between(a.c * Math.cos(a.h * radians), b.c * Math.cos(b.h * radians));
    const y = between(a.c * Math.sin(a.h * radians), b.c * Math.sin(b.h * radians));
    c = Math.hypot(x, y);
    h = Math.atan2(y, x) / radians;
  } else {
    // A grey takes the hue of the other, or the way to it would run through all the colours between.
    const start = a.c < GREY ? b.h : a.h;
    let turn = (b.c < GREY ? start : b.h) - start;
    if (turn > 180) turn -= 360;
    if (turn < -180) turn += 360;
    h = start + turn * share;
  }
  return { space: "oklch", l, c, h: (h + 360) % 360, alpha };
}

/**
 * A mixed colour on a usual screen. On the way between two colours OKLCH leaves what the screen has,
 * and browsers cut each channel off there. convertColor would lower the chroma instead, which is
 * kinder to a single colour and up to a third of a channel away from the picture. The numbers are
 * Björn Ottosson's, https://bottosson.github.io/posts/oklab/
 */
function toShown(color: RgbColor | OklchColor): RgbColor {
  if (color.space === "rgb") return color;
  const { l: light, c, h, alpha } = color;
  const x = c * Math.cos((h * Math.PI) / 180);
  const y = c * Math.sin((h * Math.PI) / 180);
  const l = (light + 0.3963377774 * x + 0.2158037573 * y) ** 3;
  const m = (light - 0.1055613458 * x - 0.0638541728 * y) ** 3;
  const s = (light - 0.0894841775 * x - 1.291485548 * y) ** 3;
  const channel = (linear: number) => {
    const cut = Math.min(Math.max(linear, 0), 1);
    return 255 * (cut <= 0.0031308 ? cut * 12.92 : 1.055 * cut ** (1 / 2.4) - 0.055);
  };
  return {
    space: "rgb",
    r: channel(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    g: channel(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    b: channel(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
    alpha,
  };
}

/** In their order on the way. Those at one place stay as they are given. */
const inOrder = (stops: readonly GradientStop[]) => [...stops].sort((a, b) => a.at - b.at);

/**
 * The colour at a place from 0 to 100, as CSS: what a stop has to be that is added there without
 * changing the picture. At a stop it is that stop's own text, and at a hard edge the later one's.
 */
export function colorAt({ stops, space = "oklch" }: Gradient, at: number): string {
  const sorted = inOrder(stops);
  const next = sorted.find((stop) => stop.at > at);
  const last = sorted.filter((stop) => stop.at <= at).at(-1);
  if (!next || !last || last.at === at) return (last ?? next)?.color ?? "transparent";
  const share = (at - last.at) / (next.at - last.at);
  const [from, to] = [readColor(last.color), readColor(next.color)];
  if (from && to) {
    const color = mix(from, to, share, space);
    if (color.space === "rgb" || isInGamut(color)) return formatColor(color);
    // One that a usual screen doesn't have stays whole, or the colours beside it would change.
    const { l, c, h, alpha } = color;
    return `oklch(${short(l)} ${short(c)} ${short(h)}${alpha < 1 ? ` / ${short(alpha)}` : ""})`;
  }
  // Such as var(--primary), which only the page can answer. It can mix it too.
  return `color-mix(in ${space}, ${last.color}, ${next.color} ${short(share * 100)}%)`;
}

// ---- Writing.

const short = (value: number) => String(Number(value.toFixed(4)));

/** How far a channel may be off before a further step is worth its letters, of 255. */
const CLOSE = 2;

interface Step {
  share: number;
  color: RgbColor;
}

/** Steps between two colours, until the browser's plain mix of two neighbours can't be told from ours. */
function stepsBetween(from: AnyColor, to: AnyColor, space: Space): Step[] {
  const fill = (a: AnyColor, b: AnyColor, start: number, end: number): Step[] => {
    const share = (start + end) / 2;
    const color = toShown(mix(from, to, share, space));
    const plain = toShown(mix(a, b, 0.5, "srgb"));
    const off = Math.max(
      ...(["r", "g", "b"] as const).map((key) => Math.abs(color[key] - plain[key])),
    );
    if (off * color.alpha <= CLOSE || end - start < 1 / 32) return [];
    return [...fill(a, color, start, share), { share, color }, ...fill(color, b, share, end)];
  };
  return fill(from, to, 0, 1);
}

/** The same picture for a browser that can only mix in sRGB: with more stops, and all in hex. */
function withSteps(stops: readonly GradientStop[], space: Space): GradientStop[] {
  return stops.flatMap((stop, i) => {
    const color = readColor(stop.color);
    const plain = {
      ...stop,
      color: color ? formatColor(color.space === "oklch" ? toShown(color) : color) : stop.color,
    };
    const next = stops[i + 1];
    const to = next && readColor(next.color);
    if (!color || !next || !to || next.at === stop.at) return [plain];
    const steps = stepsBetween(color, to, space).map((step) => ({
      id: "",
      color: formatColor(step.color),
      at: stop.at + (next.at - stop.at) * step.share,
    }));
    return [plain, ...steps];
  });
}

export interface FormatGradientOptions {
  /**
   * Writes plain hex colours, with as many steps mixed between them as the eye needs. It is the text
   * to paint with: it is right in browsers without `in oklch` as well, and Chrome, which has it, gives
   * white and grey a stray hue, so that red to white goes by way of yellow. The short text is the one
   * to keep and to read again. Default `false`.
   */
  fallback?: boolean | undefined;
}

/** Writes a gradient as CSS, for `background` or `background-image`. Without a stop it is `none`. */
export function formatGradient(
  { kind, angle, stops, space = "oklch", shape }: Gradient,
  { fallback = false }: FormatGradientOptions = {},
): string {
  let sorted = inOrder(stops);
  if (sorted.length === 0) return "none";
  // One alone isn't a gradient to every browser.
  if (sorted.length === 1) sorted = [...sorted, ...sorted];
  if (fallback) sorted = withSteps(sorted, space);
  const start =
    kind === "linear"
      ? `${short(angle)}deg`
      : kind === "conic"
        ? angle && `from ${short(angle)}deg`
        : shape === "circle" && shape;
  // Older browsers know no `in`, and hex colours are mixed in sRGB without it.
  const isPlain = fallback || (space === "srgb" && sorted.every(({ color }) => isLegacy(color)));
  const setup = [start, !isPlain && `in ${space}`].filter(Boolean).join(" ");
  const colors = sorted.map(({ color, at }) => `${color} ${short(at)}%`);
  return `${kind}-gradient(${[setup, ...colors].filter(Boolean).join(", ")})`;
}

// ---- Reading.

/** Colours that CSS had before `oklch()`. It mixes them in sRGB where nothing is said. */
const isLegacy = (color: string) => /^(#|rgb|hsl|[a-z]+$)/i.test(color.trim());

const degrees: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

/** A number with one of these units, in what the unit counts as 1. A bare 0 needs none. */
function readNumber(text: string, units: Readonly<Record<string, number>>): number | null {
  if (text === "0") return 0;
  const [, number, unit = ""] = /^([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)(%|[a-z]+)$/.exec(text) ?? [];
  const factor = units[unit];
  return number === undefined || factor === undefined ? null : Number(number) * factor;
}

function readAngle(text: string): number | null {
  const angle = readNumber(text, degrees);
  return angle === null ? null : ((angle % 360) + 360) % 360;
}

/** A place in percent. Round a circle it may be an angle too. A length needs the box, so it is none. */
function readPlace(text: string, kind: Gradient["kind"]): number | null {
  const place = readNumber(text, { "%": 1 });
  if (place !== null || kind !== "conic") return place;
  const angle = readNumber(text, degrees);
  return angle === null ? null : angle / 3.6;
}

/** A comma or a space that isn't inside the brackets of a colour. */
const commas = / ?, ?(?![^()]*\))/;
const spaces = / (?![^()]*\))/;

function readStop(text: string, kind: Gradient["kind"]) {
  const [color, ...rest] = text.split(spaces);
  const places = rest.map((part) => readPlace(part, kind));
  if (!color || places.length > 2 || places.includes(null)) return null;
  // Hex digits without their sign are no CSS, though parseColor takes them.
  if (/^[\da-f]+$/.test(color) || !parseColor(color)) return null;
  // What is `none` takes the other colour's, so it can't be read by itself. A white's hue can.
  if (/\bnone\b/.test(color.replace(/^(oklch\([\d.]+%? 0%?) none/, "$1"))) return null;
  return { color, places: places as number[] };
}

/** Where `to` leads. A corner is that of a square box: in another one, CSS turns it with the box. */
const directions: Record<string, number> = {
  top: 0,
  "right top": 45,
  right: 90,
  "bottom right": 135,
  bottom: 180,
  "bottom left": 225,
  left: 270,
  "left top": 315,
};

const center = "at (?:center|50%)(?: (?:center|50%))?";
const setups = {
  conic: new RegExp(`^(?:from (\\S+))?(?:(?:^| )${center})?$`),
  // The two words may stand in any order, and are what CSS does without them.
  radial: new RegExp(
    `^(?:(?:farthest-corner )?(circle|ellipse)(?: farthest-corner)?|farthest-corner)?(?:(?:^| )${center})?$`,
  ),
};

/** What stands before the stops, without `in …`. */
function readSetup(text: string, kind: Gradient["kind"]): Pick<Gradient, "angle" | "shape"> | null {
  if (kind === "linear") {
    const side = /^to (.+)$/.exec(text)?.[1]?.split(" ").sort().join(" ");
    const angle = !text ? 180 : side ? (directions[side] ?? null) : readAngle(text);
    return angle === null ? null : { angle };
  }
  const found = setups[kind].exec(text);
  if (!found) return null;
  const [, word] = found;
  if (kind === "radial") return { angle: 0, ...(word === "circle" && { shape: "circle" }) };
  const angle = word === undefined ? 0 : readAngle(word);
  return angle === null ? null : { angle };
}

/**
 * Works out the missing places as CSS does: the ends are 0 and 100, none stands before an earlier
 * one, and what is still open is spread evenly.
 */
function fillPlaces(places: readonly (number | null)[]): number[] {
  const filled = [...places];
  filled[0] ??= 0;
  filled[filled.length - 1] ??= 100;
  let furthest = Number.NEGATIVE_INFINITY;
  let known = 0;
  filled.forEach((place, i) => {
    if (place === null) return;
    const from = furthest;
    furthest = Math.max(furthest, place);
    filled[i] = furthest;
    for (let gap = known + 1; gap < i; gap += 1) {
      filled[gap] = from + ((furthest - from) * (gap - known)) / (i - known);
    }
    known = i;
  });
  return filled as number[];
}

/**
 * Reads one gradient of CSS. What it can't read as a whole gives `null`, never half a gradient: a
 * list of several, one that repeats, a place in px, a centre elsewhere, `var()` as a colour.
 */
export function parseGradient(css: string): Gradient | null {
  const text = css.trim().toLowerCase().replace(/\s+/g, " ");
  const [, name, inside = ""] = /^(linear|radial|conic)-gradient\( ?(.*?) ?\)$/.exec(text) ?? [];
  if (!name) return null;
  const kind = name as Gradient["kind"];
  const parts = inside.split(commas);

  let setup = readSetup("", kind);
  let space: Space | undefined;
  if (parts[0] && !readStop(parts[0], kind)) {
    // The shorter way round the hues is the usual one, and the space may stand before the rest too.
    const first = parts[0]
      .replace("in oklch shorter hue", "in oklch")
      .replace(/^(in (?:srgb|oklab|oklch)) (.+)$/, "$2 $1");
    const [, rest = "", found] = /^(?:(.+) )?in (srgb|oklab|oklch)$/.exec(first) ?? ["", first];
    space = found as Space | undefined;
    setup = readSetup(rest, kind);
    parts.shift();
  }

  const read = parts.map((part) => readStop(part, kind));
  if (!setup || read.includes(null)) return null;
  // A colour with two places is one stop at each.
  const stops = (read as NonNullable<(typeof read)[number]>[]).flatMap(({ color, places }) =>
    (places.length > 0 ? places : [null]).map((place) => ({ color, place })),
  );
  if (stops.length < 2) return null;
  const places = fillPlaces(stops.map(({ place }) => place));
  return {
    kind,
    ...setup,
    stops: stops.map(({ color }, i) => ({ id: String(i + 1), color, at: places[i] as number })),
    space: space ?? (stops.every(({ color }) => isLegacy(color)) ? "srgb" : "oklab"),
  };
}
