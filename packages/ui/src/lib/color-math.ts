/**
 * A colour as hue, saturation and value: the form to keep while somebody picks one, because black and
 * grey still have a hue in it. `h` is in degrees; `s`, `v` and `alpha` go from 0 to 1.
 */
export interface Color {
  space: "hsv";
  h: number;
  s: number;
  v: number;
  alpha: number;
}

/** `r`, `g` and `b` go from 0 to 255 and may have decimals; `alpha` goes from 0 to 1. */
export interface RgbColor {
  space: "rgb";
  r: number;
  g: number;
  b: number;
  alpha: number;
}

/** `h` is in degrees; `s`, `l` and `alpha` go from 0 to 1. */
export interface HslColor {
  space: "hsl";
  h: number;
  s: number;
  l: number;
  alpha: number;
}

/** `l` goes from 0 to 1, `c` from 0 to about 0.32 on a usual screen, and `h` is in degrees. */
export interface OklchColor {
  space: "oklch";
  l: number;
  c: number;
  h: number;
  alpha: number;
}

export type AnyColor = Color | RgbColor | HslColor | OklchColor;
export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch";

type Triple = [number, number, number];

// CSS's own names, each with its hex behind it. The mark lets an app that reads no colours drop them.
const names = /* @__PURE__ */ [
  "aliceblue f0f8ff antiquewhite faebd7 aqua 00ffff aquamarine 7fffd4 azure f0ffff beige f5f5dc",
  "bisque ffe4c4 black 000000 blanchedalmond ffebcd blue 0000ff blueviolet 8a2be2 brown a52a2a",
  "burlywood deb887 cadetblue 5f9ea0 chartreuse 7fff00 chocolate d2691e coral ff7f50",
  "cornflowerblue 6495ed cornsilk fff8dc crimson dc143c cyan 00ffff darkblue 00008b",
  "darkcyan 008b8b darkgoldenrod b8860b darkgray a9a9a9 darkgreen 006400 darkgrey a9a9a9",
  "darkkhaki bdb76b darkmagenta 8b008b darkolivegreen 556b2f darkorange ff8c00",
  "darkorchid 9932cc darkred 8b0000 darksalmon e9967a darkseagreen 8fbc8f darkslateblue 483d8b",
  "darkslategray 2f4f4f darkslategrey 2f4f4f darkturquoise 00ced1 darkviolet 9400d3",
  "deeppink ff1493 deepskyblue 00bfff dimgray 696969 dimgrey 696969 dodgerblue 1e90ff",
  "firebrick b22222 floralwhite fffaf0 forestgreen 228b22 fuchsia ff00ff gainsboro dcdcdc",
  "ghostwhite f8f8ff gold ffd700 goldenrod daa520 gray 808080 green 008000 greenyellow adff2f",
  "grey 808080 honeydew f0fff0 hotpink ff69b4 indianred cd5c5c indigo 4b0082 ivory fffff0",
  "khaki f0e68c lavender e6e6fa lavenderblush fff0f5 lawngreen 7cfc00 lemonchiffon fffacd",
  "lightblue add8e6 lightcoral f08080 lightcyan e0ffff lightgoldenrodyellow fafad2",
  "lightgray d3d3d3 lightgreen 90ee90 lightgrey d3d3d3 lightpink ffb6c1 lightsalmon ffa07a",
  "lightseagreen 20b2aa lightskyblue 87cefa lightslategray 778899 lightslategrey 778899",
  "lightsteelblue b0c4de lightyellow ffffe0 lime 00ff00 limegreen 32cd32 linen faf0e6",
  "magenta ff00ff maroon 800000 mediumaquamarine 66cdaa mediumblue 0000cd mediumorchid ba55d3",
  "mediumpurple 9370db mediumseagreen 3cb371 mediumslateblue 7b68ee mediumspringgreen 00fa9a",
  "mediumturquoise 48d1cc mediumvioletred c71585 midnightblue 191970 mintcream f5fffa",
  "mistyrose ffe4e1 moccasin ffe4b5 navajowhite ffdead navy 000080 oldlace fdf5e6 olive 808000",
  "olivedrab 6b8e23 orange ffa500 orangered ff4500 orchid da70d6 palegoldenrod eee8aa",
  "palegreen 98fb98 paleturquoise afeeee palevioletred db7093 papayawhip ffefd5",
  "peachpuff ffdab9 peru cd853f pink ffc0cb plum dda0dd powderblue b0e0e6 purple 800080",
  "rebeccapurple 663399 red ff0000 rosybrown bc8f8f royalblue 4169e1 saddlebrown 8b4513",
  "salmon fa8072 sandybrown f4a460 seagreen 2e8b57 seashell fff5ee sienna a0522d silver c0c0c0",
  "skyblue 87ceeb slateblue 6a5acd slategray 708090 slategrey 708090 snow fffafa",
  "springgreen 00ff7f steelblue 4682b4 tan d2b48c teal 008080 thistle d8bfd8 tomato ff6347",
  "turquoise 40e0d0 violet ee82ee wheat f5deb3 white ffffff whitesmoke f5f5f5 yellow ffff00",
  "yellowgreen 9acd32",
].join(" ");

const clamp = (value: number, max = 1) => Math.min(Math.max(value, 0), max);
const turn = (degrees: number) => ((degrees % 360) + 360) % 360;

// ---- Between the forms. Channels of RGB go from 0 to 1 here.

function rgbToHsv([r, g, b]: Triple): Triple {
  const v = Math.max(r, g, b);
  const range = v - Math.min(r, g, b);
  // Less is what is left over from rounding, and would give a grey a hue by chance.
  if (range < 1e-6) return [0, 0, v];
  const sector = v === r ? (g - b) / range : v === g ? (b - r) / range + 2 : (r - g) / range + 4;
  return [turn(sector * 60), range / v, v];
}

function hsvToRgb(h: number, s: number, v: number): Triple {
  const channel = (offset: number) => {
    const k = (offset + turn(h) / 60) % 6;
    return v - v * s * clamp(Math.min(k, 4 - k));
  };
  return [channel(5), channel(3), channel(1)];
}

const toLinear = (x: number) => (x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4);
const fromLinear = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);

// The numbers of both are Björn Ottosson's, https://bottosson.github.io/posts/oklab/
function rgbToOklch(rgb: Triple): Triple {
  const [r, g, b] = rgb.map(toLinear) as Triple;
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    Math.hypot(a, bb),
    turn((Math.atan2(bb, a) * 180) / Math.PI),
  ];
}

/** Channels under 0 or over 1 are of a colour that sRGB doesn't have. */
function oklchToRgb(light: number, c: number, h: number): Triple {
  const a = c * Math.cos((h * Math.PI) / 180);
  const b = c * Math.sin((h * Math.PI) / 180);
  const l = (light + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (light - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (light - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    fromLinear(4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
    fromLinear(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
    fromLinear(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s),
  ];
}

/**
 * With a little room, so that a colour at the edge is still inside after its digits were rounded:
 * most near black, where a tiny step in the light is a large one in the channel.
 */
const fits = (rgb: Triple) => rgb.every((x) => x > -0.01 && x < 1.002);

/** Lowers the chroma until sRGB has the colour. */
function oklchToShown(l: number, c: number, h: number): Triple {
  if (l <= 0 || l >= 1) return [l, l, l];
  let rgb = oklchToRgb(l, c, h);
  if (!fits(rgb)) {
    let low = 0;
    let high = c;
    for (let i = 0; i < 24; i += 1) {
      const middle = (low + high) / 2;
      if (fits(oklchToRgb(l, middle, h))) low = middle;
      else high = middle;
    }
    rgb = oklchToRgb(l, low, h);
  }
  return rgb.map((x) => clamp(x)) as Triple;
}

function toHsv(color: AnyColor): Color {
  if (color.space === "hsv") return color;
  const { alpha } = color;
  if (color.space === "hsl") {
    // Not by way of RGB, where black and grey would lose their hue.
    const { h, s, l } = color;
    const v = l + s * Math.min(l, 1 - l);
    // At black the limit that this comes to.
    return { space: "hsv", h: turn(h), s: v > 0 ? 2 * (1 - l / v) : (2 * s) / (1 + s), v, alpha };
  }
  if (color.space === "rgb") {
    const [h, s, v] = rgbToHsv([color.r / 255, color.g / 255, color.b / 255]);
    return { space: "hsv", h, s, v, alpha };
  }
  const l = clamp(color.l);
  const [h, s, v] = rgbToHsv(oklchToShown(l, color.c, color.h));
  // A grey takes the hue of the faintest colour beside it.
  return { space: "hsv", h: s ? h : rgbToHsv(oklchToRgb(0.6, 0.01, color.h))[0], s, v, alpha };
}

function fromHsv(color: Color, space: AnyColor["space"]): AnyColor {
  const { h, s, v, alpha } = color;
  if (space === "hsv") return color;
  if (space === "hsl") {
    const l = v * (1 - s / 2);
    const room = Math.min(l, 1 - l);
    // At black the limit, as in toHsv. White has no saturation in HSL that HSV could keep.
    return { space, h, s: room > 0 ? (v - l) / room : v > 0 ? 0 : s / (2 - s), l, alpha };
  }
  const rgb = hsvToRgb(h, s, v);
  if (space === "rgb") {
    return { space, r: rgb[0] * 255, g: rgb[1] * 255, b: rgb[2] * 255, alpha };
  }
  const [l, c, hue] = rgbToOklch(rgb);
  return s * v > 0
    ? { space, l, c, h: hue, alpha }
    : { space, l, c: 0, h: rgbToOklch(hsvToRgb(h, 0.02, 0.6))[2], alpha };
}

/**
 * The numbers of a colour in another form, for a slider or an input for each channel. The hue of
 * black and grey stays, except that a colour in RGB has none to give. An OKLCH colour that sRGB
 * doesn't have is brought in by lowering its chroma: `isInGamut` says so beforehand.
 */
export function convertColor<Space extends AnyColor["space"]>(
  color: AnyColor,
  space: Space,
): Extract<AnyColor, { space: Space }> {
  const converted = color.space === space ? color : fromHsv(toHsv(color), space);
  return converted as Extract<AnyColor, { space: Space }>;
}

// ---- Text.

const degrees: Record<string, number> = { deg: 1, grad: 0.9, rad: 180 / Math.PI, turn: 360 };

/** A number of CSS: a percentage is one of `whole`. A hue has no `whole` and takes a unit of angles. */
function readNumber(text: string, whole?: number): number {
  if (text === "none") return 0;
  const [, number, unit = ""] = /^([+-]?(?:\d*\.)?\d+(?:e[+-]?\d+)?)(%|[a-z]+)?$/.exec(text) ?? [];
  if (number === undefined) return Number.NaN;
  if (!unit) return Number(number);
  if (whole !== undefined) return unit === "%" ? (Number(number) / 100) * whole : Number.NaN;
  return Number(number) * (degrees[unit] ?? Number.NaN);
}

function readHex(digits: string): RgbColor {
  const wide = digits.length < 5 ? digits.replace(/./g, "$&$&") : digits;
  const channel = (i: number) => Number.parseInt(wide.slice(i * 2, i * 2 + 2) || "ff", 16);
  return { space: "rgb", r: channel(0), g: channel(1), b: channel(2), alpha: channel(3) / 255 };
}

function read(text: string): AnyColor | null {
  const css = text.trim().toLowerCase();
  if (css === "transparent") return readHex("0000");
  const [, digits] = /^#?([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8})$/.exec(css) ?? [];
  if (digits) return readHex(digits);
  // No name is longer, and a pattern can't be as long as a text that somebody pastes.
  if (/^[a-z]{3,20}$/.test(css)) {
    const [, named] = new RegExp(`\\b${css} (\\w{6})\\b`).exec(names) ?? [];
    return named ? readHex(named) : null;
  }

  const [, form, inside = ""] = /^(?:(rgb|hsl)a?|oklch)\(([^()]*)\)$/.exec(css) ?? [null];
  if (!css.endsWith(")") || !inside) return null;
  const parts = inside.trim().split(/\s*[\s,/]\s*/);
  if (parts.length < 3 || parts.length > 4) return null;
  const [one = "", two = "", three = "", four = "1"] = parts;
  const alpha = clamp(readNumber(four, 1));
  const hue = turn(readNumber(form ? one : three));
  let color: AnyColor;
  if (form === "rgb") {
    const [r, g, b] = [one, two, three].map((part) => clamp(readNumber(part, 255), 255)) as Triple;
    color = { space: "rgb", r, g, b, alpha };
  } else if (form === "hsl") {
    const [s, l] = [two, three].map((part) => clamp(readNumber(part, 100) / 100)) as Triple;
    color = { space: "hsl", h: hue, s, l, alpha };
  } else {
    const c = Math.max(readNumber(two, 0.4), 0);
    color = { space: "oklch", l: clamp(readNumber(one, 1)), c, h: hue, alpha };
  }
  return Object.values(color).some(Number.isNaN) ? null : color;
}

/**
 * Reads what people paste and type: hex with 3, 4, 6 or 8 digits, also without its `#`, `rgb()`,
 * `hsl()`, `oklch()` and the names of CSS. Gives `null` for anything else, such as `var(--primary)`,
 * which only a page can answer. An OKLCH colour that sRGB doesn't have loses chroma until it does.
 */
export function parseColor(text: string): Color | null {
  const color = read(text);
  return color && toHsv(color);
}

/**
 * Whether sRGB, what a usual screen shows, has the colour. Only one in OKLCH may lie outside: it is
 * brought in when it is read, so ask with its text or its numbers. `false` for a text that is no colour.
 */
export function isInGamut(color: string | AnyColor): boolean {
  const known = typeof color === "string" ? read(color) : color;
  if (known?.space !== "oklch") return known !== null;
  return fits(oklchToRgb(known.l, known.c, known.h));
}

/** At most so many decimals, and none that are zero. */
const short = (value: number, decimals: number) => String(Number(value.toFixed(decimals)));

const shortHue = (hue: number, decimals: number) =>
  short(turn(Number(hue.toFixed(decimals))), decimals);

/** As browsers write it: two decimals when they give the same step of 255, else three. */
function shortAlpha(alpha: number): string {
  const two = short(alpha, 2);
  return Math.round(Number(two) * 255) === Math.round(alpha * 255) ? two : short(alpha, 3);
}

/**
 * Writes a colour as CSS, in the fewest digits that are read as the same colour again. An alpha of 1
 * is left out, and a grey has a hue of 0 in OKLCH.
 */
export function formatColor(color: AnyColor, format: ColorFormat = "hex"): string {
  const { r, g, b, alpha } = convertColor(color, "rgb");
  if (format === "hex") {
    const channels = [r, g, b, ...(Math.round(alpha * 255) < 255 ? [alpha * 255] : [])];
    return `#${channels.map((x) => Math.round(clamp(x, 255)).toString(16).padStart(2, "0")).join("")}`;
  }
  const seen = shortAlpha(alpha);
  const write = (channels: string) => `${format}(${channels}${seen === "1" ? "" : ` / ${seen}`})`;
  if (format === "rgb") return write([r, g, b].map(Math.round).join(" "));
  if (format === "hsl") {
    const { h, s, l } = convertColor(color, "hsl");
    return write(`${shortHue(h, 1)} ${short(s * 100, 1)}% ${short(l * 100, 1)}%`);
  }
  const writeOklch = (at: AnyColor, decimals: number) => {
    const { l, c, h } = convertColor(at, "oklch");
    const chroma = short(c, decimals);
    const hue = chroma === "0" ? 0 : shortHue(h, decimals - 2);
    return write(`${short(l, decimals)} ${chroma} ${hue}`);
  };
  // With its digits rounded, a colour at the edge of sRGB may lie a hair outside, and is then read a
  // hair differently: so what comes back is written, until it stays. A channel close to 0 may even
  // be read as the step beside it, and needs more than the usual four decimals.
  let text = "";
  for (let decimals = 4; decimals < 8; decimals += 1) {
    text = writeOklch(color, decimals);
    for (let i = 0; i < 4; i += 1) {
      const back = parseColor(text) ?? color;
      const again = writeOklch(back, decimals);
      if (again === text && formatColor(back) === formatColor(color)) return text;
      text = again;
    }
  }
  return text;
}

// ---- What people see.

/** `top` as it looks on `below`. */
function over(top: RgbColor, below: RgbColor): RgbColor {
  const mix = (a: number, b: number) => a * top.alpha + b * (1 - top.alpha);
  const { r, g, b } = below;
  return { space: "rgb", r: mix(top.r, r), g: mix(top.g, g), b: mix(top.b, b), alpha: 1 };
}

function luminance({ r, g, b }: RgbColor): number {
  const [red, green, blue] = [r, g, b].map((x) => toLinear(x / 255)) as Triple;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/**
 * How well a text stands out, by WCAG: from 1 to 21. Text needs 4.5, large text and the edge of a
 * control 3. A see-through text is seen on its background, and a see-through background on white.
 */
export function contrastRatio(text: AnyColor, background: AnyColor): number {
  const white: RgbColor = { space: "rgb", r: 255, g: 255, b: 255, alpha: 1 };
  const below = over(convertColor(background, "rgb"), white);
  const [a, b] = [luminance(over(convertColor(text, "rgb"), below)), luminance(below)];
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const englishWords = {
  red: "red",
  orange: "orange",
  brown: "brown",
  yellow: "yellow",
  lime: "lime",
  green: "green",
  teal: "teal",
  cyan: "cyan",
  blue: "blue",
  violet: "violet",
  purple: "purple",
  magenta: "magenta",
  pink: "pink",
  black: "black",
  grey: "grey",
  white: "white",
  transparent: "transparent",
  dark: "dark",
  light: "light",
  vivid: "vivid",
  greyish: "greyish",
};

export type ColorWord = keyof typeof englishWords;

export type ColorWords = { [Word in ColorWord]?: string | undefined } & {
  /** Puts them together. `shades` holds none to two, such as "dark" and "vivid". Default: before the name. */
  phrase?: ((name: string, shades: readonly string[]) => string) | undefined;
};

/** The name of a hue in OKLCH, which people see as evenly spaced. Some change with the lightness. */
function hueName(l: number, c: number, h: number): ColorWord {
  if (h < 16 || h >= 345) return "pink";
  if (h < 40) return l > 0.78 ? "pink" : "red";
  if (h < 82) return l < 0.62 || (l < 0.85 && c < 0.09) ? "brown" : "orange";
  if (h < 118) return "yellow";
  if (h < 137) return "lime";
  if (h < 170) return "green";
  if (h < 225) return h < 189 || l < 0.6 ? "teal" : "cyan";
  if (h < 280) return "blue";
  if (h < 305) return "violet";
  return l > 0.6 && c > 0.2 ? "magenta" : "purple";
}

/** Below this lightness a colour is called dark: yellow is one early, brown late. */
const darkBelow: { [Word in ColorWord]?: number } = { yellow: 0.7, lime: 0.65, brown: 0.42 };

/**
 * A colour in words, such as "dark vivid blue", for people who hear it: "#1d4ed8" read letter by
 * letter says nothing. `words` puts them into another language.
 */
export function colorName(color: AnyColor, words: ColorWords = {}): string {
  const { s, v, alpha } = convertColor(color, "hsv");
  const { l, c, h } = convertColor(convertColor(color, "hsv"), "oklch");
  const shades: ColorWord[] = [];
  let name: ColorWord;
  if (alpha === 0) {
    name = "transparent";
  } else if (l < 0.12 || (l < 0.2 && c < 0.015)) {
    name = "black";
  } else if (l > 0.98) {
    name = "white";
  } else {
    name = c < 0.015 ? "grey" : hueName(l, c, h);
    const vivid = s >= 0.75 && v >= 0.7;
    if (l < (darkBelow[name] ?? 0.5)) shades.push("dark");
    // A pure yellow or cyan is as light as can be: that is no news.
    if (l > 0.8 && !vivid) shades.push("light");
    if (vivid) shades.push("vivid");
    if (name !== "grey" && c < 0.05 && l < 0.9) shades.push("greyish");
  }
  const say = (word: ColorWord) => words[word] ?? englishWords[word];
  const phrase = words.phrase ?? ((noun, before) => [...before, noun].join(" "));
  return phrase(say(name), shades.map(say));
}
