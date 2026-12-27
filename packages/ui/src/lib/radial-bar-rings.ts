import { arcPath, pointOnCircle, shareAngles } from "./arc-path.js";
import { labelOf, niceTicks, readValue, round } from "./chart-utils.js";

// Which rings a radial bar chart has, and where they stand. All lengths are pixels of a page with 16px text: the chart
// writes them in rem, so that the names keep to their rings when the text grows.

export interface Ring {
  /** The row's place in the data, or -1 for the merged one. */
  row: number;
  /** What picks it. */
  id: string;
  name: string;
  /** A number for each series, or null for one that is missing or negative. */
  values: readonly (number | null)[];
  /** Their sum, or null where all are null. */
  total: number | null;
}

/** More rings than these are too thin to tell apart. */
const MOST_RINGS = 8;

/** A ring can't begin before its start, so a negative number is none. */
const usable = (value: number | null) => (value !== null && value >= 0 ? value : null);

const sumOf = (values: readonly (number | null)[]) =>
  values.reduce((sum, value) => (value === null ? sum : (sum ?? 0) + value), null);

/** The rings from the outside in: a row each, or the seven largest and one for the rest. */
export function readRings(
  data: readonly object[],
  { index, idKey, keys, other }: { index: string; idKey: string; keys: string[]; other: string },
): readonly Ring[] {
  const rings = data.map((each, row): Ring => {
    const values = keys.map((key) => usable(readValue(each, key)));
    return {
      row,
      id: labelOf(each, idKey),
      name: labelOf(each, index),
      values,
      total: sumOf(values),
    };
  });
  if (rings.length <= MOST_RINGS) return rings;
  // Sorting is stable, so the earlier of two equal rows keeps its ring.
  const rest = [...rings].sort((a, b) => (b.total ?? -1) - (a.total ?? -1)).slice(MOST_RINGS - 1);
  const values = keys.map((_, i) => sumOf(rest.map((ring) => ring.values[i] ?? null)));
  const merged = new Set(rest);
  return [
    ...rings.filter((ring) => !merged.has(ring)),
    { row: -1, id: other, name: other, values, total: sumOf(values) },
  ];
}

/** What a full ring stands for: `max` where it is a number above 0, or the end of an axis over the totals. */
export function ringMax(rings: readonly Ring[], max: number | undefined): number {
  if (max !== undefined && max > 0) return max;
  return niceTicks(0, Math.max(0, ...rings.map(({ total }) => total ?? 0))).at(-1) as number;
}

export type RingSweep = 180 | 270 | 360;

const radii = { sm: 96, md: 128, lg: 176 } as const;
/** How much of its room a ring fills. */
const fills = { thin: 0.4, md: 0.65, thick: 0.86 } as const;
/** The least a positive value is long. */
const LEAST = 4;
/** The least height of something to press. */
const TARGET = 24;
/** The space between two parts of a ring. */
const GAP = 2;

export interface RingBoxOptions {
  count: number;
  size: keyof typeof radii;
  sweep: RingSweep;
  thickness: keyof typeof fills;
  /** Whether a text stands in the middle, which takes a larger hole. */
  center: boolean;
  /** Whether names are pressed, which stand further apart where there is room for it. */
  pressed: boolean;
}

/**
 * The drawing and its rings from the outside in. `left` and `width` are where it begins and how wide it is, from the
 * middle of the rings: half a turn has nothing on that side but the text in the hole.
 */
export function ringBox({ count, size, sweep, thickness, center, pressed }: RingBoxOptions) {
  const radius = radii[size];
  const least = radius * (center ? 0.46 : 0.25);
  // Few rings would be as thick as a donut's. They stand further out instead.
  const most = Math.max(radius * 0.2, pressed ? TARGET : 0);
  const pitch = Math.min(most, (radius - least) / Math.max(1, count));
  const depth = pitch * fills[thickness];
  const hole = radius - pitch * count;
  const left = sweep === 180 ? (center ? hole : 0) : radius;
  return {
    radius,
    pitch,
    hole,
    left,
    width: left + radius,
    rings: Array.from({ length: count }, (_, i) => {
      const outer = radius - pitch * i;
      return { outer: round(outer), inner: round(outer - depth), middle: outer - depth / 2 };
    }),
  };
}

export type RingBox = ReturnType<typeof ringBox>["rings"][number];

const degreesOf = (length: number, radius: number) => ((length / radius) * 180) / Math.PI;

/** The angle at which every ring ends. All the way round stops short, so that a full ring isn't an empty one. */
export const endOf = (sweep: RingSweep) => (sweep === 360 ? 356 : sweep);

export interface RingArcsOptions {
  ring: RingBox;
  values: readonly (number | null)[];
  max: number;
  sweep: RingSweep;
  round: boolean;
  /** How much of an entrance is done. */
  reveal: number;
}

/**
 * The outlines of a ring: its track, all of its value, and the parts of that. More than `max` fills the ring, and its
 * parts share it. A value that is next to nothing is still 4 pixels long.
 */
export function ringArcs({ ring, values, max, sweep, round: rounded, reveal }: RingArcsOptions) {
  const { inner, outer, middle } = ring;
  const end = endOf(sweep);
  const corner = rounded ? Number.POSITIVE_INFINITY : 0;
  const some = values.filter((value) => (value ?? 0) > 0).length;
  const total = sumOf(values) ?? 0;
  const least = degreesOf(LEAST, middle);
  const long = Math.min(end, Math.max(some * least, (total / max) * end)) * reveal;
  const space = degreesOf(GAP / 2, middle);
  return {
    track: arcPath({ start: 0, end, inner, outer, corner }),
    whole: some > 0 ? arcPath({ start: 0, end: long, inner, outer, corner }) : "",
    parts: shareAngles(values, { to: some > 0 ? long : 0, least }).map((part) => {
      if (part.end <= part.start) return "";
      // The first part begins where the ring does, and the last one ends where the value does.
      const start = part.start > 0 ? part.start + space : 0;
      return arcPath({ start, end: part.end < long ? part.end - space : long, inner, outer });
    }),
    chevron: total > max && reveal === 1 ? chevronAt(ring, end) : "",
  };
}

/** An arrowhead just before the end of a ring: the value goes on. */
function chevronAt({ inner, outer, middle }: RingBox, end: number): string {
  const depth = outer - inner;
  const tip = end - degreesOf(depth * 0.4, middle);
  const back = tip - degreesOf(depth * 0.25, middle);
  const points = [
    pointOnCircle(back, middle + depth * 0.25),
    pointOnCircle(tip, middle),
    pointOnCircle(back, middle - depth * 0.25),
  ];
  return `M${points.map(({ x, y }) => `${x} ${y}`).join("L")}`;
}

/** Between the names and the line where the rings begin. */
export const NAME_SPACE = 8;
/** The height of a line of text, less what two lines above each other may share. */
const LINE = 14;

/** About how wide a text of 12px is: rather too much than too little. Chinese, Japanese and Korean signs are square. */
const widthOf = (text: string) =>
  Array.from(text).reduce((sum, sign) => sum + (sign > "\u2e7f" ? 12 : 6.8), 0);

/** The widths of a chart, in rem, from which on names may stand beside the rings. */
const WIDTHS = [18, 20, 24, 28, 32, 36] as const;
export type NamesFrom = (typeof WIDTHS)[number];

/**
 * How wide a chart has to be for the names to stand where their rings begin, in one line each: a step of Tailwind's
 * container sizes. Null where a legend has to do it at any width: the names are too long, or the rings too close.
 */
export function namesFrom(
  texts: readonly string[],
  { pitch, left, width }: Pick<ReturnType<typeof ringBox>, "pitch" | "left" | "width">,
  pressed: boolean,
): NamesFrom | null {
  if (pitch < (pressed ? TARGET : LINE)) return null;
  const longest = Math.max(0, ...texts.map(widthOf));
  // The drawing stands in the middle of the chart, and the names from the line where it begins to the chart's edge.
  const need = 2 * (longest + NAME_SPACE + width / 2 - left);
  return WIDTHS.find((rem) => rem * 16 >= Math.max(need, width)) ?? null;
}
