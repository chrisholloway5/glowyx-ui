import { lengthOf, type Rect, short, splitValue } from "./chart-export-path.js";
import { convertColor, parseColor } from "./color-math.js";

/** A colour that every program reads, and how much of it: many don't know an alpha inside of a colour. */
export interface Ink {
  color: string;
  alpha: number;
}

const known = new Map<string, Ink>();

/**
 * A computed colour as `#rrggbb`. Browsers answer in the space the colour was mixed in, such as `oklab(…)`, which
 * drawing programs don't read. By sums and not by a canvas, whose pixels some browsers change a little for privacy.
 */
export function inkOf(css: string): Ink {
  const found = known.get(css);
  if (found) return found;
  const ink = read(css);
  if (known.size > 500) known.clear();
  known.set(css, ink);
  return ink;
}

type Three = readonly [number, number, number];

/** To linear sRGB from the spaces a browser may answer in, row by row. */
const toLinear: Readonly<Record<string, readonly [Three, Three, Three]>> = {
  "srgb-linear": [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ],
  "display-p3": [
    [1.22494, -0.22494, 0],
    [-0.042057, 1.042057, 0],
    [-0.019638, -0.078636, 1.098274],
  ],
  "xyz-d65": [
    [3.24097, -1.537383, -0.498611],
    [-0.969244, 1.875968, 0.041555],
    [0.05563, -0.203977, 1.056972],
  ],
  "xyz-d50": [
    [3.134136, -1.617386, -0.490662],
    [-0.978795, 1.916254, 0.033443],
    [0.071955, -0.228977, 1.405386],
  ],
};
/** The curve that sRGB and Display P3 share, back and forth. */
const straight = (x: number) =>
  Math.abs(x) <= 0.04045 ? x / 12.92 : Math.sign(x) * ((Math.abs(x) + 0.055) / 1.055) ** 2.4;
const curved = (x: number) => (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055);

function fromSpace(space: string, channels: Three, alpha: number): Ink {
  const rows = toLinear[space === "xyz" ? "xyz-d65" : space];
  if (!rows)
    return hex(
      channels.map((x) => x * 255),
      alpha,
    );
  const [x, y, z] = space === "display-p3" ? channels.map(straight) : channels;
  return hex(
    rows.map(([a, b, c]) => curved(a * (x ?? 0) + b * (y ?? 0) + c * (z ?? 0)) * 255),
    alpha,
  );
}

function read(css: string): Ink {
  if (css === "transparent" || css === "none" || !css) return { color: "none", alpha: 0 };
  const [, name = "", space = "", inside = ""] =
    /^([a-z]+)\((?:([a-z][a-z\d-]*) )?(.*)\)$/i.exec(css.trim().toLowerCase()) ?? [];
  const [x = 0, y = 0, z = 0, alpha = 1] = (
    inside.match(/-?[\d.]+(?:e-?\d+)?%?|\bnone\b/g) ?? []
  ).map((part) => (part.endsWith("%") ? Number.parseFloat(part) / 100 : Number(part) || 0));
  if (name === "color") return fromSpace(space, [x, y, z], alpha);
  if (name === "rgb" || name === "rgba") return hex([x, y, z], alpha);
  if (name === "lab" || name === "lch") {
    const [a, b] =
      name === "lab"
        ? [y, z]
        : [y * Math.cos((z * Math.PI) / 180), y * Math.sin((z * Math.PI) / 180)];
    const high = (x + 16) / 116;
    const back = (t: number) => (t > 6 / 29 ? t ** 3 : (t - 4 / 29) * 3 * (6 / 29) ** 2);
    const white = [0.964296, 1, 0.825105] as const;
    return fromSpace(
      "xyz-d50",
      [white[0] * back(high + a / 500), back(high), white[2] * back(high - b / 200)],
      alpha,
    );
  }
  const text =
    name === "oklab"
      ? `oklch(${x} ${Math.hypot(y, z).toFixed(6)} ${((Math.atan2(z, y) * 180) / Math.PI).toFixed(3)} / ${alpha})`
      : css;
  const color = parseColor(text);
  if (!color) return { color: css, alpha: 1 };
  const { r, g, b, alpha: own } = convertColor(color, "rgb");
  return hex([r, g, b], own);
}

const hex = (channels: readonly number[], alpha: number): Ink => ({
  color: `#${channels
    .map((part) =>
      Math.round(Math.min(255, Math.max(0, part)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`,
  alpha,
});

/** `fill="…"` or `stroke="…"`, with its opacity where that isn't whole. */
export function inkAttributes(what: "fill" | "stroke", css: string, opacity = 1): string {
  const { color, alpha } = inkOf(css);
  const whole = alpha * opacity;
  if (whole <= 0) return ` ${what}="none"`;
  return ` ${what}="${color}"${whole < 1 ? ` ${what}-opacity="${short(whole)}"` : ""}`;
}

/** Puts something into the file's `<defs>`, the same only once, and answers with its id. */
export type Define = (tag: string, attributes: string, inside: string) => string;

interface Stop {
  color: string;
  at: number | null;
}

const angles: Readonly<Record<string, number>> = {
  "to top": 0,
  "to right": 90,
  "to bottom": 180,
  "to left": 270,
};

/** The stops of a gradient with their places in pixels along a line of `length`. */
function stopsOf(parts: readonly string[], length: number): { color: string; at: number }[] {
  const stops = parts.flatMap((part): Stop[] => {
    const words = splitValue(part, " ");
    const color = words[0];
    // A place alone only moves the middle between two colours.
    if (!color || /^-?[\d.]/.test(color)) return [];
    const places = words.slice(1).map((word) => lengthOf(word, length));
    return places.length > 0 ? places.map((at) => ({ color, at })) : [{ color, at: null }];
  });
  const [first, last] = [stops[0], stops[stops.length - 1]];
  if (!first || !last) return [];
  first.at ??= 0;
  last.at ??= length;
  return stops.map(({ color, at }, i) => {
    if (at !== null) return { color, at };
    let from = i;
    let to = i;
    while (stops[from]?.at == null) from--;
    while (stops[to]?.at == null) to++;
    const [low, high] = [stops[from]?.at ?? 0, stops[to]?.at ?? length];
    return { color, at: low + ((high - low) * (i - from)) / (to - from) };
  });
}

/**
 * One layer of a computed `background-image` as an attribute `fill`. The charts' stripes and dots are gradients with
 * hard edges, and SVG can repeat a gradient as CSS does, so they stay lines and don't become a picture. Null for a
 * layer that isn't one of these, such as a photo.
 */
export function gradientFill(
  layer: string,
  box: Rect,
  size: string | undefined,
  define: Define,
): string | null {
  const [, repeats, kind, inside] =
    /^(?:-webkit-)?(repeating-)?(linear|radial)-gradient\((.*)\)$/s.exec(layer.trim()) ?? [];
  if (!kind || inside === undefined) return null;
  const parts = splitValue(inside);
  const how = /^(to |-?[\d.]+deg|in |circle|ellipse|at |closest|farthest)/.test(parts[0] ?? "")
    ? (parts.shift() ?? "")
    : "";
  const tiles = size !== undefined && size !== "auto" && /^[\d.]+px [\d.]+px$/.test(size);
  const [across, down] = tiles
    ? size.split(" ").map((word) => Number.parseFloat(word))
    : [box.width, box.height];
  const area = { x: box.x, y: box.y, width: across ?? 0, height: down ?? 0 };
  const [middleX, middleY] = [area.x + area.width / 2, area.y + area.height / 2];

  const way = angles[/^to (?:top|right|bottom|left)/.exec(how)?.[0] ?? ""];
  const angle =
    ((way ?? Number.parseFloat(/^-?[\d.]+(?=deg)/.exec(how)?.[0] ?? "180")) * Math.PI) / 180;
  const [towardsX, towardsY] = [Math.sin(angle), -Math.cos(angle)];
  const linear = kind === "linear";
  // CSS has the line as long as it takes for the corners to get the colours of the ends.
  const length = linear
    ? Math.abs(area.width * towardsX) + Math.abs(area.height * towardsY)
    : Math.hypot(area.width, area.height) / 2;
  const stops = stopsOf(parts, length);
  const [first, last] = [stops[0], stops[stops.length - 1]];
  if (!first || !last || !(length > 0)) return null;
  // `linear-gradient(red 0 0)` is how a plain tint is laid over a colour.
  if (stops.every(({ color }) => color === first.color)) return inkAttributes("fill", first.color);

  const [from, to] =
    repeats && last.at > first.at
      ? [first.at, last.at]
      : [0, linear ? length : Math.max(length, last.at)];
  const inks = stops.map(({ color }) => inkOf(color));
  const drawn = stops
    .map(({ at }, i) => {
      const { color, alpha } = inks[i] as Ink;
      // CSS fades a colour to nothing, and SVG would go by black on the way.
      const seen = alpha > 0 ? color : (inks[i - 1]?.alpha ? inks[i - 1] : inks[i + 1])?.color;
      const opacity = alpha < 1 ? ` stop-opacity="${short(alpha)}"` : "";
      return `<stop offset="${Number(((at - from) / (to - from)).toFixed(4))}" stop-color="${!seen || seen === "none" ? "#000000" : seen}"${opacity}/>`;
    })
    .join("");
  const place = (name: string, value: number) => ` ${name}="${short(value)}"`;
  const spread = `gradientUnits="userSpaceOnUse"${repeats ? ' spreadMethod="repeat"' : ""}`;
  const id = linear
    ? define(
        "linearGradient",
        `${spread}${place("x1", middleX + towardsX * (from - length / 2))}${place("y1", middleY + towardsY * (from - length / 2))}${place("x2", middleX + towardsX * (to - length / 2))}${place("y2", middleY + towardsY * (to - length / 2))}`,
        drawn,
      )
    : define(
        "radialGradient",
        `${spread}${place("cx", middleX)}${place("cy", middleY)}${place("r", to)}`,
        drawn,
      );
  if (!tiles) return ` fill="url(#${id})"`;
  const sizes = `${place("x", area.x)}${place("y", area.y)}${place("width", area.width)}${place("height", area.height)}`;
  const tile = define(
    "pattern",
    // A pattern counts from its own corner, and the gradient in it from the drawing's.
    `patternUnits="userSpaceOnUse" patternContentUnits="userSpaceOnUse"${sizes}`,
    `<rect${sizes} fill="url(#${id})"/>`,
  );
  return ` fill="url(#${tile})"`;
}
