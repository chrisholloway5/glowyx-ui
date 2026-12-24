/**
 * The sizes, line heights, letter spacing and weights of all text, for five ready scales and for one of
 * your own. `styles/type-scale.css` holds the five as CSS; `typeScaleCss` writes the same for any.
 */

/** The fifteen text styles, from the largest to the smallest. */
export const textStyles = [
  "display-lg",
  "display-md",
  "display-sm",
  "title-xl",
  "title-lg",
  "title-md",
  "title-sm",
  "lead",
  "body-lg",
  "body",
  "body-sm",
  "label",
  "caption",
  "eyebrow",
  "code",
] as const;

export type TextStyle = (typeof textStyles)[number];

/**
 * `compact` has 14px text for dense tools, `standard` 16px, `reading` 18px for long texts. `editorial`
 * takes larger steps, and `showcase` has very large displays.
 */
export type TypeScaleName = "compact" | "standard" | "reading" | "editorial" | "showcase";

/** One text style of a scale. */
export interface TypeStep {
  /** The size on a narrow screen or in a narrow container, in rem. */
  min: number;
  /** The size where there is room, in rem. The same as `min` for a style that doesn't grow. */
  max: number;
  /** The two as CSS: `"1rem"`, or a `clamp()` between them. */
  size: string;
  /** The line height, as a multiple of the size. */
  line: number;
  /** The letter spacing, in em: `"-0.025em"`. */
  spacing: string;
  weight: number;
}

export type TypeScale = Readonly<Record<TextStyle, Readonly<TypeStep>>>;

export interface TypeScaleOptions {
  /** The size of body text where there is room, in px at the browser's normal text size. */
  base: number;
  /** How much larger each step is than the one below it, from 1 to 2: 1.2 is calm, 1.5 is loud. */
  ratio: number;
  /** The size of body text at `from`. Default: `base`. */
  minBase?: number | undefined;
  /** The ratio at `from`. Default: half as far above 1 as `ratio`. */
  minRatio?: number | undefined;
  /** The width in px, of the container or else the window, up to which everything has its smallest size. Default 320. */
  from?: number | undefined;
  /**
   * The width in px by which everything has its largest size, for a reader who has set the browser's
   * text to 200% too. With normal text that is reached halfway from `from`. Default 1280.
   */
  to?: number | undefined;
}

interface Look {
  /** What the style is of the base: a power of the ratio, or a plain factor. */
  power?: number | undefined;
  factor?: number | undefined;
  line: number;
  spacing: number;
  weight: number;
}

const looks: Readonly<Record<TextStyle, Look>> = {
  "display-lg": { power: 5, line: 1.05, spacing: -0.025, weight: 650 },
  "display-md": { power: 4, line: 1.1, spacing: -0.0225, weight: 650 },
  "display-sm": { power: 3, line: 1.15, spacing: -0.02, weight: 650 },
  "title-xl": { power: 2, line: 1.2, spacing: -0.015, weight: 600 },
  "title-lg": { power: 1.5, line: 1.3, spacing: -0.01, weight: 600 },
  "title-md": { power: 1, line: 1.35, spacing: 0, weight: 600 },
  "title-sm": { power: 0.5, line: 1.4, spacing: 0, weight: 600 },
  lead: { factor: 1.25, line: 1.5, spacing: 0, weight: 400 },
  "body-lg": { factor: 1.125, line: 1.6, spacing: 0, weight: 400 },
  body: { factor: 1, line: 1.6, spacing: 0, weight: 400 },
  "body-sm": { factor: 0.875, line: 1.55, spacing: 0, weight: 400 },
  label: { factor: 0.875, line: 1.4, spacing: 0, weight: 500 },
  caption: { factor: 0.75, line: 1.45, spacing: 0.01, weight: 400 },
  eyebrow: { factor: 0.75, line: 1.4, spacing: 0.08, weight: 600 },
  code: { factor: 0.875, line: 1.6, spacing: 0, weight: 400 },
};

/** In px, `[smallest, largest]` for what grows. `lines` are those that differ from the table above. */
interface Drawn {
  sizes: Readonly<Record<TextStyle, number | readonly [number, number]>>;
  lines?: Partial<Record<TextStyle, number>> | undefined;
}

const scales: Readonly<Record<TypeScaleName, Drawn | TypeScaleOptions>> = {
  compact: {
    sizes: {
      "display-lg": [32, 48],
      "display-md": [28, 40],
      "display-sm": [26, 32],
      "title-xl": [22, 24],
      "title-lg": 20,
      "title-md": 17,
      "title-sm": 15,
      lead: 16,
      "body-lg": 15,
      body: 14,
      "body-sm": 13,
      label: 13,
      caption: 12,
      eyebrow: 12,
      code: 13,
    },
    lines: { lead: 1.45, "body-lg": 1.5, body: 1.5, "body-sm": 1.45, code: 1.5 },
  },
  standard: {
    sizes: {
      "display-lg": [40, 72],
      "display-md": [36, 60],
      "display-sm": [32, 48],
      "title-xl": [26, 30],
      "title-lg": [22, 24],
      "title-md": 20,
      "title-sm": 18,
      lead: [18, 20],
      "body-lg": 18,
      body: 16,
      "body-sm": 14,
      label: 14,
      caption: 12,
      eyebrow: 12,
      code: 14,
    },
  },
  reading: {
    sizes: {
      "display-lg": [42, 80],
      "display-md": [38, 64],
      "display-sm": [34, 52],
      "title-xl": [29, 36],
      "title-lg": [25, 28],
      "title-md": [22, 24],
      "title-sm": 20,
      lead: [21, 24],
      "body-lg": 20,
      body: 18,
      "body-sm": 16,
      label: 15,
      caption: 14,
      eyebrow: 13,
      code: 16,
    },
    lines: { lead: 1.55, "body-lg": 1.65, body: 1.7, "body-sm": 1.6, caption: 1.5 },
  },
  editorial: { base: 18, ratio: 1.333, minBase: 17, minRatio: 1.2 },
  showcase: { base: 16, ratio: 1.5, minRatio: 1.25 },
};

/**
 * No style's largest size may be over this many times its smallest. Browsers zoom to 500%, which leaves
 * a wide window a fifth of its width: text that shrinks further on the way never gets to twice its
 * size, and WCAG 1.4.4 asks for that.
 */
const MOST = 2.5;

/** What a bundler puts in: a copied file must compile without Node's types. */
declare const process: { env: { NODE_ENV?: string } };

function inDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== "production";
  } catch {
    return false;
  }
}

const rem = (px: number) => px / 16;
/** Without the 0.30000000000000004 of a computer. */
const tidy = (value: number) => Number(value.toFixed(4));

/**
 * From `min` to `max` (rem) as the container widens. All of the smallest size is in rem, so it follows
 * the browser's text size. The part that grows with the width does so twice as fast as it would have to:
 * only then does it reach the largest size by `to` when the reader's text, and with it `max`, is twice as large.
 */
function fluid(min: number, max: number, from: number, to: number): string {
  if (max <= min) return `${tidy(min)}rem`;
  // Per 1% of the width, rounded up: a little early is fine, never is not.
  const cqi = Math.ceil(tidy((3200 * (max - min)) / (to - from)) * 100) / 100;
  return `clamp(${tidy(min)}rem, ${tidy(min)}rem + ${tidy(cqi)}cqi - ${tidy((cqi * from) / 100)}px, ${tidy(max)}rem)`;
}

function build(
  size: (style: TextStyle) => readonly [number, number],
  { lines, from = 320, to = 1280 }: Pick<Drawn, "lines"> & Pick<TypeScaleOptions, "from" | "to">,
): TypeScale {
  const steps = textStyles.map((style): [TextStyle, TypeStep] => {
    const [min, max] = size(style).map(rem) as [number, number];
    const { line, spacing, weight } = looks[style];
    return [
      style,
      {
        min,
        max,
        size: fluid(min, max, from, to),
        line: lines?.[style] ?? line,
        spacing: `${spacing}em`,
        weight,
      },
    ];
  });
  return Object.fromEntries(steps) as Record<TextStyle, TypeStep>;
}

/** What is wrong with somebody's own scale, or nothing. */
function problemWith({
  base,
  ratio,
  minBase = base,
  minRatio = 1,
  from = 320,
  to = 1280,
}: TypeScaleOptions) {
  const bases = { base, minBase };
  for (const [name, value] of Object.entries(bases)) {
    if (!(value >= 10 && value <= 100))
      return `${name} is ${value}, and has to be px from 10 to 100`;
  }
  const ratios = { ratio, minRatio };
  for (const [name, value] of Object.entries(ratios)) {
    if (!(value >= 1 && value <= 2)) return `${name} is ${value}, and has to be from 1 to 2`;
  }
  if (minBase > base) return `minBase (${minBase}) is larger than base (${base})`;
  if (minRatio > ratio) return `minRatio (${minRatio}) is larger than ratio (${ratio})`;
  if (!(from >= 0 && to > from && to < Number.POSITIVE_INFINITY)) {
    return `from (${from}) and to (${to}) have to be widths in px, the smaller one first`;
  }
}

function ownScale(options: TypeScaleOptions): TypeScale {
  const { base, ratio, minBase = base, minRatio } = options;
  /** In whole px, and never under 12, which is as small as text can be read. */
  const at = ({ power, factor = 1 }: Look, base: number, ratio: number) =>
    Math.max(12, Math.round(base * (power === undefined ? factor : ratio ** power)));
  return build((style) => {
    const look = looks[style];
    const max = at(look, base, ratio);
    const min = at(look, minBase, minRatio ?? 1 + (ratio - 1) / 2);
    // The halfway ratio is ours, so a small size it makes too small is ours to mend. One that somebody chose isn't.
    if (max > min * MOST && minRatio !== undefined && inDevelopment()) {
      throw new Error(
        `typeScale: ${style} grows from ${min}px to ${max}px, over ${MOST} times as large, so zooming can't make it twice its size. Raise minRatio or lower ratio.`,
      );
    }
    return [Math.max(min, Math.ceil(max / MOST)), max];
  }, options);
}

/**
 * The fifteen text styles of a ready scale, or of one of your own from a base and a ratio. Numbers that
 * can't make a scale throw in development; in production they give the standard one.
 */
export function typeScale(scale: TypeScaleName | TypeScaleOptions): TypeScale {
  const wanted =
    typeof scale === "string" ? (Object.hasOwn(scales, scale) ? scales[scale] : undefined) : scale;
  const problem = !wanted
    ? `there is no scale "${scale}"`
    : "sizes" in wanted
      ? undefined
      : problemWith(wanted);
  if (problem && inDevelopment()) throw new Error(`typeScale: ${problem}.`);
  const used = problem || !wanted ? scales.standard : wanted;
  if (!("sizes" in used)) return ownScale(used);
  return build((style) => {
    const size = used.sizes[style];
    return typeof size === "number" ? [size, size] : size;
  }, used);
}

/** A scale as CSS: a rule that sets its sixty variables on `selector`, for a stylesheet or a style tag. */
export function typeScaleCss(scale: TypeScaleName | TypeScale, selector = ":root"): string {
  const steps = typeof scale === "string" ? typeScale(scale) : scale;
  const lines = textStyles.flatMap((style) => {
    const { size, line, spacing, weight } = steps[style];
    const values = { size, line, spacing, weight };
    return Object.entries(values).map(
      ([name, value]) => `  --glowyx-text-${style}-${name}: ${value};`,
    );
  });
  return `${selector} {\n${lines.join("\n")}\n}\n`;
}
