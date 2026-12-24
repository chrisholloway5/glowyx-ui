import { type DensityOptions, density, densityBandwidth, percentile } from "./chart-stats.js";
import { fillTemplate } from "./chart-summary.js";
import { exactFormat, labelOf, type Point, readValue } from "./chart-utils.js";

// What the charts of whole distributions share: Density Chart, Violin Chart and Ridgeline Chart.

/** From how many values on a curve says something about them. Fewer are drawn one by one. */
export const ENOUGH = 10;

export interface ValueGroup {
  name: string;
  /** In ascending order. */
  values: readonly number[];
}

/** What a group is drawn as: its single values, one line where all are the same, or a curve. */
export const shapeOf = ({ values }: ValueGroup): "ticks" | "line" | "curve" =>
  values.length < ENOUGH ? "ticks" : values[0] === values[values.length - 1] ? "line" : "curve";

/**
 * The values of each group, whatever the order of the rows. Groups come in the order of `names`, or as they first appear.
 * What isn't a number is left out, and so is a value past a limit.
 */
export function valueGroups(
  data: readonly object[],
  valueKey: string,
  groupKey?: string | undefined,
  { min, max, names }: { min?: number; max?: number; names?: readonly string[] | undefined } = {},
): ValueGroup[] {
  const groups = new Map<string, number[]>(names?.map((name) => [name, []]));
  for (const row of data) {
    const name = groupKey === undefined ? "" : labelOf(row, groupKey);
    let values = groups.get(name);
    if (!values) {
      if (names) continue;
      values = [];
      groups.set(name, values);
    }
    const value = readValue(row, valueKey);
    if (value !== null && value >= (min ?? value) && value <= (max ?? value)) values.push(value);
  }
  return [...groups].map(([name, values]) => ({ name, values: values.sort((a, b) => a - b) }));
}

/**
 * One width of smoothing for all groups, or a rough curve stands beside a smooth one. It goes by how far the values lie
 * from the median of their own group: groups that are far apart would otherwise smooth each other's shape away.
 */
export function sharedBandwidth(groups: readonly ValueGroup[]): number | undefined {
  const curved = groups.filter((group) => shapeOf(group) === "curve");
  const width = densityBandwidth(
    curved.flatMap(({ values }) => {
      const middle = percentile(values, 50) as number;
      return values.map((value) => value - middle);
    }),
  );
  // The rule makes it narrower for more values. Here it goes by the size of a group, and not by that of all.
  return width && width * curved.length ** 0.2;
}

/**
 * The curve of a group. Even points are enough until one value far out makes the axis hundreds of widths long: the peak
 * would then fall between two of them. So where nearly all values lie they stand close together.
 */
export function smoothCurve(
  { values }: ValueGroup,
  options: DensityOptions & { bandwidth: number | undefined; points: number },
): Point[] {
  const { bandwidth: width, points } = options;
  const even = density(values, options);
  const [first, last] = [even[0]?.x, even[even.length - 1]?.x];
  if (first === undefined || last === undefined || !width || last - first <= (points / 3) * width) {
    return even;
  }
  const from = Math.max(first, (percentile(values, 1) as number) - 4 * width);
  const to = Math.min(last, (percentile(values, 99) as number) + 4 * width);
  return [
    ...even.filter(({ x }) => x < from),
    ...density(values, {
      ...options,
      from,
      to,
      points: Math.max(points, Math.ceil(((to - from) / width) * 3)),
    }),
    ...even.filter(({ x }) => x > to),
  ];
}

/** How many of the values, which are in order, are below `at`, or with `including` at it or below. */
function countTo(values: readonly number[], at: number, including: boolean): number {
  let low = 0;
  let high = values.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    const value = values[middle] as number;
    if (value < at || (including && value === at)) low = middle + 1;
    else high = middle;
  }
  return low;
}

/** The share of a group's values from one place to another, both included. Without a start, all up to `to`. */
export function shareWithin({ values }: ValueGroup, to: number, from = -Infinity): number {
  return values.length === 0
    ? 0
    : (countTo(values, to, true) - countTo(values, from, false)) / values.length;
}

/**
 * About a hundred round places along an axis that has room for all groups: where the reader can be. Curves run three
 * widths past the last value, and nothing runs past a limit.
 */
export function axisPlaces(
  groups: readonly ValueGroup[],
  bandwidth: number | undefined,
  { min = -Infinity, max = Infinity }: { min?: number; max?: number } = {},
): number[] {
  const known = groups.filter(({ values }) => values.length > 0);
  if (known.length === 0) return [];
  const first = Math.min(...known.map(({ values }) => values[0] as number));
  const last = Math.max(...known.map(({ values }) => values[values.length - 1] as number));
  const air = bandwidth ? 3 * bandwidth : (last - first) / 20 || Math.abs(first) / 10 || 1;
  const from = Math.max(min, first - air);
  const to = Math.min(max, last + air);
  if (!(to > from)) return [from];
  const raw = (to - from) / 100;
  // Powers of ten are read, not calculated: engines differ in the last digit of 10 ** -7.
  const power = Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10]
    .map((size) => Number(`${size}e${power}`))
    .find((size) => size >= raw * (1 - 1e-9)) as number;
  const places: number[] = [];
  for (let i = Math.floor(from / step + 1e-9); i <= Math.ceil(to / step - 1e-9); i++) {
    const place = Math.min(max, Math.max(min, Number((i * step).toPrecision(12))));
    if (place !== places[places.length - 1]) places.push(place);
  }
  return places;
}

/** The height of a curve at a place between its points, and 0 beyond its ends. */
export function levelAt(curve: readonly Point[], x: number): number {
  const next = curve.findIndex((point) => point.x >= x);
  const after = curve[next];
  if (!after) return 0;
  if (after.x === x) return after.y;
  const before = curve[next - 1];
  return before ? before.y + ((after.y - before.y) * (x - before.x)) / (after.x - before.x) : 0;
}

/** The fraction digits a number is written with. A small one is text such as "1.5e-7". */
function digitsOf(value: number): number {
  const [figures = "", power = 0] = String(value).split("e");
  return Math.max(0, (figures.split(".")[1]?.length ?? 0) - Number(power));
}

/**
 * How to write values and what is worked out from them: a median of 31.3333 has one digit more than the values it lies
 * between, and no four. A format that chooses its digits stays as it is.
 */
export function measuredOptions(
  values: readonly number[],
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
): Intl.NumberFormatOptions | undefined {
  const { maximumFractionDigits: most = 3, style } = exactFormat(
    values,
    locale,
    format,
  ).resolvedOptions();
  const chosen = Object.keys(format ?? {}).some((key) => /digits$|notation/i.test(key));
  if (chosen || style === "currency") return format;
  const own = values.reduce((digits, value) => Math.max(digits, digitsOf(value)), 0);
  return { ...format, maximumFractionDigits: Math.min(own + 1, most) };
}

export const measuredFormat = (
  values: readonly number[],
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
): Intl.NumberFormat => exactFormat(values, locale, measuredOptions(values, locale, format));

/** What is known of a group, as the chart writes it. */
export interface GroupFacts {
  label: string;
  /** How many values it has. */
  count: number;
  /** The same as text, in the reader's language. */
  countText: string;
  median: string;
  /** Where the middle half of the values begins and ends. */
  low: string;
  high: string;
  min: string;
  max: string;
}

/** The facts of a group with values, and null of one without any. */
export function groupFacts(
  label: string,
  { values }: ValueGroup,
  write: (value: number) => string,
  locale: Intl.LocalesArgument,
): GroupFacts | null {
  if (values.length === 0) return null;
  const at = (percent: number) => write(percentile(values, percent) as number);
  return {
    label,
    count: values.length,
    countText: new Intl.NumberFormat(locale).format(values.length),
    median: at(50),
    low: at(25),
    high: at(75),
    min: at(0),
    max: at(100),
  };
}

/** The sentence about a group in a chart's summary. A chart takes another one, for another language. */
export function describeGroup({
  label,
  count,
  countText,
  median,
  low,
  high,
  min,
  max,
}: GroupFacts): string {
  const name = label ? `${label}: ` : "";
  return count === 1
    ? `${name}1 value, ${median}.`
    : `${name}${countText} values from ${min} to ${max}, median ${median}, middle half ${low} to ${high}.`;
}

/** Up to this many groups are all spoken of. */
const TOLD = 6;

/** The sentences about all groups with values. Of many the first are told, and the others counted. */
export function tellGroups(
  groups: readonly (GroupFacts | null)[],
  tell: (facts: GroupFacts) => string = describeGroup,
  more = "{count} more series.",
): string {
  const known = groups.filter((facts) => facts !== null);
  const told = known.length > TOLD ? known.slice(0, TOLD - 1) : known;
  const rest = known.length - told.length;
  return [...told.map(tell), ...(rest > 0 ? [fillTemplate(more, { count: rest })] : [])].join(" ");
}
