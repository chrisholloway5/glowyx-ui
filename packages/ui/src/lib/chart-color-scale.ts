/** How a chart turns its numbers into steps of colour. Plain data, so a server can send it. */
export interface ColorScaleOptions {
  /** "sequential" goes from little to much; "diverging" away from `midpoint` on both sides. Default "sequential". */
  type?: "sequential" | "diverging" | undefined;
  /** Default 5. */
  steps?: 3 | 5 | 7 | undefined;
  /**
   * Where one step ends and the next begins. "equal" gives each the same width. "quantile" gives each about as many
   * values, so that one outlier doesn't leave all others pale. "sqrt" makes the low steps narrow and the high ones
   * wide, for counts. Default "equal". Without a `domain`, "equal" and "sqrt" have round borders.
   */
  method?: "equal" | "quantile" | "sqrt" | undefined;
  /** The borders themselves, up to six, in place of steps and method. A value on one belongs to the step above it. */
  thresholds?: readonly number[] | undefined;
  /** The least and the most the scale is for, such as [0, 1], kept as they are. Default those of the values, rounded outwards. */
  domain?: readonly [number, number] | undefined;
  /** The middle of a diverging scale, such as 0 or an average. Default 0. */
  midpoint?: number | undefined;
}

export interface ColorScale {
  /** The step a value is in, from 0; null for a missing one, which takes `noValueFill`. Past an end, that end's step. */
  stepOf(value: number | null | undefined): number | null;
  /**
   * Where the steps meet, with both ends: one more than there are steps, in ascending order. An end is infinite where
   * a threshold has no value past it. Empty when there was nothing to measure.
   */
  edges: readonly number[];
  /** One for each step. */
  colors: readonly string[];
  /** The text colour that reads on each step. */
  onColors: readonly string[];
}

const LIGHT = "oklch(1 0 0)";
const DARK = "oklch(0 0 0)";

/** The theme's scales with the text colour on each, as custom properties. The fallbacks are its light values. */
const palettes = {
  sequential: [
    ["var(--chart-scale-1, oklch(0.94 0.028 265))", `var(--chart-scale-on-1, ${DARK})`],
    ["var(--chart-scale-2, oklch(0.838 0.079 265))", `var(--chart-scale-on-2, ${DARK})`],
    ["var(--chart-scale-3, oklch(0.737 0.135 265))", `var(--chart-scale-on-3, ${DARK})`],
    ["var(--chart-scale-4, oklch(0.635 0.178 265))", `var(--chart-scale-on-4, ${DARK})`],
    ["var(--chart-scale-5, oklch(0.533 0.175 265))", `var(--chart-scale-on-5, ${LIGHT})`],
    ["var(--chart-scale-6, oklch(0.432 0.149 265))", `var(--chart-scale-on-6, ${LIGHT})`],
    ["var(--chart-scale-7, oklch(0.33 0.106 265))", `var(--chart-scale-on-7, ${LIGHT})`],
  ],
  diverging: [
    ["var(--chart-diverging-1, oklch(0.42 0.137 38))", `var(--chart-diverging-on-1, ${LIGHT})`],
    ["var(--chart-diverging-2, oklch(0.593 0.105 38))", `var(--chart-diverging-on-2, ${DARK})`],
    ["var(--chart-diverging-3, oklch(0.767 0.052 38))", `var(--chart-diverging-on-3, ${DARK})`],
    ["var(--chart-diverging-4, oklch(0.94 0.004 265))", `var(--chart-diverging-on-4, ${DARK})`],
    ["var(--chart-diverging-5, oklch(0.767 0.052 265))", `var(--chart-diverging-on-5, ${DARK})`],
    ["var(--chart-diverging-6, oklch(0.593 0.105 265))", `var(--chart-diverging-on-6, ${DARK})`],
    ["var(--chart-diverging-7, oklch(0.42 0.15 265))", `var(--chart-diverging-on-7, ${LIGHT})`],
  ],
} as const satisfies Record<string, readonly (readonly [string, string])[]>;

/** Which of the seven colours a sequential scale of so many steps takes: far enough apart to match to a legend. */
const PICKS = [
  [],
  [4],
  [3, 6],
  [2, 4, 6],
  [1, 3, 5, 7],
  [2, 3, 4, 5, 6],
  [2, 3, 4, 5, 6, 7],
  [1, 2, 3, 4, 5, 6, 7],
] as const;

/**
 * The fill of a cell without a value: hatched, so that it never passes for zero, whose step is the palest. On the card
 * it lies on, also in forced colours.
 */
export const noValueFill =
  "bg-card bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--muted-foreground)_45%,transparent)_0_1px,transparent_1px_5px)] forced-colors:forced-color-adjust-none forced-colors:bg-[Canvas] forced-colors:bg-[repeating-linear-gradient(135deg,CanvasText_0_1px,transparent_1px_5px)]";

const isNumber = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

const ascending = (a: number, b: number) => a - b;

/** Without the noise of float sums: 0.6, not 0.6000000000000001, and 0 where a wide range leaves next to nothing. */
const tidy = (value: number, range: number) =>
  Math.abs(value) < range * 1e-13 ? 0 : Number(value.toPrecision(15));

/** What a round width begins with. */
const ROUND = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8];

/** Read as text: a power of ten worked out differs in its last digit between browsers. */
const powerOfTen = (exponent: number, figure = 1) => Number(`${figure}e${exponent}`);
const exponentOf = (value: number) => Math.floor(Math.log10(value));

/** The first round number that is at least `width` and `fits`, or null where float numbers are too coarse for one. */
function roundWidth(width: number, fits: (round: number) => boolean = () => true): number | null {
  const exponent = exponentOf(width);
  for (const power of [exponent, exponent + 1]) {
    for (const figure of ROUND) {
      const round = powerOfTen(power, figure);
      if (round >= width * (1 - 1e-9) && Number.isFinite(round * 7) && fits(round)) return round;
    }
  }
  return null;
}

/** The range made a little wider, so that all steps meet at multiples of a round width: 0, 20, 40, not 0, 19.6, 39.2. */
function roundRange(lo: number, hi: number, steps: number): [number, number] {
  const first = (width: number) => Math.floor(lo / width + 1e-9);
  const width = roundWidth(
    hi / steps - lo / steps,
    (round) => Math.abs(lo / round) < 1e12 && hi / round <= first(round) + steps + 1e-9,
  );
  return width === null ? [lo, hi] : [first(width) * width, (first(width) + steps) * width];
}

/**
 * The borders that give each of `count` steps about as many values. Equal values stay in one step, so every border is
 * the first value of the step above it, and few different values make few steps.
 */
function quantiles(values: readonly number[], count: number): number[] {
  const sorted = [...values].sort(ascending);
  /** Where each different value begins. */
  const starts = sorted.flatMap((value, i) => (i === 0 || value !== sorted[i - 1] ? [i] : []));
  const at = (index: number) => starts[index] as number;
  const borders: number[] = [];
  let begin = 0;
  let next = 1;
  for (let steps = Math.min(count, starts.length); steps > 1; steps--) {
    const ideal = begin + (sorted.length - begin) / steps;
    // The nearest start, but one different value is kept for each step still to come.
    while (
      next <= starts.length - steps &&
      Math.abs(at(next + 1) - ideal) <= Math.abs(at(next) - ideal)
    ) {
      next++;
    }
    begin = at(next);
    borders.push(sorted[begin] as number);
    next++;
  }
  return borders;
}

/** The colours of a diverging scale, by number: the same strength for the same distance from the middle. */
function divergingPicks(below: number, neutral: boolean, above: number): number[] {
  const most = Math.max(below, above);
  const strengths = most === 1 ? [2] : most === 2 && !neutral ? [1, 3] : [1, 2, 3];
  return [
    ...strengths
      .slice(0, below)
      .map((strength) => 4 - strength)
      .reverse(),
    ...(neutral ? [4] : []),
    ...strengths.slice(0, above).map((strength) => 4 + strength),
  ];
}

/**
 * Sorts numbers into a few steps of colour. A few steps can be matched to a legend, where a smooth ramp can't, and the
 * text on each is known to read.
 *
 * A diverging scale reaches equally far on both sides of its midpoint, so +5 and -5 weigh the same; a value on a
 * border there belongs to the step further from the middle.
 */
export function colorSteps(
  values: readonly (number | null | undefined)[],
  {
    type = "sequential",
    steps = 5,
    method = "equal",
    thresholds = [],
    domain,
    midpoint = 0,
  }: ColorScaleOptions = {},
): ColorScale {
  const known = values.filter(isNumber);
  let least = Number.POSITIVE_INFINITY;
  let most = Number.NEGATIVE_INFINITY;
  for (const value of known) {
    least = Math.min(least, value);
    most = Math.max(most, value);
  }
  /** Whether the borders may be round: ends that the caller gave are kept. */
  const free = !domain?.every(isNumber);
  const [from, to] = free ? [least, most] : domain;
  const lo = Math.min(from, to);
  const hi = Math.max(from, to);
  const measured = known.length > 0 || (Number.isFinite(lo) && lo < hi);
  const diverging = type === "diverging";
  const middle = isNumber(midpoint) ? midpoint : 0;
  /** How far along each border is, when all steps are as wide. */
  const parts = Array.from({ length: steps - 1 }, (_, i) => (i + 1) / steps);
  /** The borders of steps from `low` to `high`, narrow ones first with "sqrt". */
  const spread = (low: number, high: number, at: readonly number[]) => {
    if (method !== "sqrt") return at.map((part) => low * (1 - part) + high * part);
    const plain = at.map((part) => low * (1 - part * part) + high * part * part);
    // To the size of the first step's leading figure: no border moves by more than half of that step.
    const unit = powerOfTen(exponentOf((plain[0] as number) - low));
    return free && Number.isFinite(1 / unit)
      ? plain.map((border) => Math.round(border / unit) * unit)
      : plain;
  };

  let borders = [...new Set(thresholds.filter(isNumber))].sort(ascending);
  const given = borders.length > 0;
  let start = Math.min(lo, least);
  let end = Math.max(hi, most);
  if (given && diverging) {
    // Three colours on a side: past that, the thresholds furthest out go.
    const side = borders.includes(middle) ? 2 : 3;
    borders = [
      ...borders.filter((border) => border < middle).slice(-side),
      ...borders.filter((border) => border === middle),
      ...borders.filter((border) => border > middle).slice(0, side),
    ];
  } else if (given) {
    borders = borders.slice(0, 6);
  } else if (measured && diverging) {
    const furthest = Math.max(hi - middle, middle - lo);
    const width = free && method === "equal" ? roundWidth((furthest / steps) * 2) : null;
    const reach = width === null ? furthest : (width * steps) / 2;
    const distances =
      method === "quantile"
        ? // With the middle itself: a value away from it never counts as neutral for want of others.
          quantiles([0, ...known.map((value) => Math.abs(value - middle))], (steps + 1) / 2)
        : spread(
            0,
            reach,
            parts.filter((part) => part > 0.5).map((part) => 2 * part - 1),
          );
    const away = distances.filter((distance) => distance > 0);
    borders = [
      ...away.map((distance) => tidy(middle - distance, reach)).reverse(),
      ...away.map((distance) => tidy(middle + distance, reach)),
    ];
    // With the borders: one that is the furthest value itself may be a hair past it once it is tidy.
    start = Math.min(start, middle - reach, ...borders);
    end = Math.max(end, middle + reach, ...borders);
  } else if (measured && method === "quantile") {
    borders = quantiles(known, steps);
  } else if (lo < hi) {
    const [low, high] = free && method === "equal" ? roundRange(lo, hi, steps) : [lo, hi];
    borders = spread(low, high, parts)
      .map((border) => tidy(border, hi / 2 - lo / 2))
      .filter((border, i, all) => border > low && border < high && border !== all[i - 1]);
    start = Math.min(start, tidy(low, hi / 2 - lo / 2));
    end = Math.max(end, tidy(high, hi / 2 - lo / 2));
  }

  /** Whether a value belongs above a border. Float noise in either doesn't count. */
  const isPast = (value: number, border: number) =>
    Math.abs(value - border) <= Math.abs(border) * 1e-15
      ? !(diverging && border < middle)
      : value > border;
  if (given) {
    // A step that a threshold cuts off, with no value in it, has no end: "under 10".
    if (isPast(start, borders[0] as number)) start = Number.NEGATIVE_INFINITY;
    if (!isPast(end, borders.at(-1) as number)) end = Number.POSITIVE_INFINITY;
  }

  const split = borders.includes(middle) ? 1 : 0;
  const picks = diverging
    ? divergingPicks(
        borders.filter((border) => border < middle).length + split,
        split === 0,
        borders.filter((border) => border > middle).length + split,
      )
    : (PICKS[borders.length + 1] as readonly number[]);
  const pairs = picks.map((pick) => palettes[type][pick - 1] as readonly [string, string]);
  return {
    stepOf: (value) => {
      if (!isNumber(value)) return null;
      let step = 0;
      while (step < borders.length && isPast(value, borders[step] as number)) step++;
      return step;
    },
    edges: given || measured ? [start, ...borders, end] : [],
    colors: pairs.map(([color]) => color),
    onColors: pairs.map(([, onColor]) => onColor),
  };
}
