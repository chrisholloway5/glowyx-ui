import { type Arc, pointOnCircle, type Sector, sectorAt, shareAngles } from "./arc-path.js";
import { spreadLabels } from "./chart-layout.js";
import { seriesStyle } from "./chart-marks.js";
import { labelOf, readValue, round, shares } from "./chart-utils.js";

// Which slices a pie has, and where their names stand. All lengths are pixels of a page with 16px text: the chart writes
// them in rem, so that a server can place the names already, and they keep clear of each other when the text grows.

export interface Slice {
  /** The row's place in the data. */
  row: number;
  /** What picks it. */
  id: string;
  name: string;
  value: number | null;
}

/** The merged slice's place: no row of the data has it. */
const OTHER = -1;

export const isDrawn = (slice: Slice): slice is Slice & { value: number } => (slice.value ?? 0) > 0;

/** Past `max` slices the smallest become one last row, as in Donut Chart. A single one left keeps its name. */
export function mergeSlices(rows: readonly Slice[], max: number, name: string): readonly Slice[] {
  const drawn = rows.filter(isDrawn);
  if (drawn.length <= max) return rows;
  const rest = drawn.sort((a, b) => b.value - a.value).slice(Math.max(0, max));
  const value = rest.reduce((sum, slice) => sum + slice.value, 0);
  const last = rest.length === 1 ? rest : [{ row: OTHER, id: name, name, value }];
  const merged = new Set<Slice>(rest);
  return [...rows.filter((slice) => !merged.has(slice)), ...last];
}

export interface SliceFields {
  /** The fields of a row: what names it, what picks it, and its number. */
  index: string;
  idKey: string;
  key: string;
  sort: "data" | "value";
  /** How many slices to draw before the rest merge, and the name of those. */
  max: number;
  other: string;
}

/** The slices as given, those of the table after merging, and those that are drawn with their values. */
export function readSlices(data: readonly object[], fields: SliceFields) {
  const given = data.map(
    (each, row): Slice => ({
      row,
      id: labelOf(each, fields.idKey),
      name: labelOf(each, fields.index),
      value: readValue(each, fields.key),
    }),
  );
  if (fields.sort === "value") {
    const rank = ({ value }: Slice) => value ?? -Number.MAX_VALUE;
    given.sort((a, b) => rank(b) - rank(a) || a.row - b.row);
  }
  const rows = mergeSlices(given, fields.max, fields.other);
  const slices = rows.filter(isDrawn);
  const values = slices.map(({ value }) => value);
  return { given, rows, slices, values, sum: values.reduce((total, each) => total + each, 0) };
}

const ownColors = Array.from({ length: 8 }, (_, i) => seriesStyle(i).color);

/** The colour of each slice that is drawn, of `count` rows. */
export function sliceColors(
  slices: readonly Slice[],
  count: number,
  given: readonly string[] | undefined,
): string[] {
  const colors = given?.length ? given : ownColors;
  return slices.map(({ row }, i) => {
    if (row === OTHER) return "var(--muted-foreground)";
    // With a colour for every row, a slice keeps its own whichever others are drawn.
    if (colors.length >= count) return colors[row] as string;
    // The last slice touches the first.
    const meets = i > 0 && i === slices.length - 1 && i % colors.length === 0;
    return colors[(meets ? i + 1 : i) % colors.length] as string;
  });
}

/** The height of a line of text. */
const LINE = 16;
/** The space between two names, where there is room for it. */
const AIR = 4;
/** The most lines a name takes beside a pie. */
const MOST_LINES = 3;

/** About how wide a text is: rather too much than too little. Chinese, Japanese and Korean signs are square. */
const widthOf = (text: string) =>
  Array.from(text).reduce((sum, sign) => sum + (sign > "\u2e7f" ? 12 : 6.8), 0);

function linesOf(name: string, width: number): number {
  let lines = 1;
  let at = 0;
  for (const word of name.split(/\s+/)) {
    const length = widthOf(word);
    if (at > 0 && at + length > width) {
      lines += 1;
      at = 0;
    }
    lines += Math.max(0, Math.ceil(length / width) - 1);
    at += length + 4;
  }
  return Math.min(MOST_LINES, lines);
}

/** Whether lines of text around the point `x`, `y` lie well inside a slice, with all four corners. */
export function fitsOn(
  texts: readonly string[],
  { x, y }: { x: number; y: number },
  sector: Sector,
): boolean {
  const w = Math.max(...texts.map(widthOf)) / 2;
  const h = (LINE * texts.length) / 2;
  const inner = { ...sector, outer: sector.outer - 4 };
  return [-w, w].every((dx) => [-h, h].every((dy) => sectorAt(x + dx, y + dy, [inner]) === 0));
}

/**
 * The arcs of a disc from the top, or of its upper half from left to right. Two degrees at least, so that every slice
 * can be seen: the text has the true share. `share` is how much of an entrance is done.
 */
export function pieArcs(values: readonly (number | null)[], half: boolean, share = 1): Arc[] {
  const from = half ? -90 : 0;
  return shareAngles(values, { from, to: from + (half ? 180 : 360) * share, least: 2 });
}

/** Whole percentages that add up to 100. One that is lost in the rounding is still not nothing. */
export function writeShares(values: readonly number[], locale: Intl.LocalesArgument): string[] {
  const { format } = new Intl.NumberFormat(locale, { style: "percent" });
  return shares(values).map((share) => (share > 0 ? format(share / 100) : `<${format(0.01)}`));
}

/** What is written at a slice. */
export interface PieText {
  name: string | undefined;
  text: string | undefined;
}

export interface PieMarksOptions {
  half: boolean;
  radius: number;
  /** The ids of the slices pulled out, and the place of the picked one, which comes out a little too. */
  explode: readonly string[];
  picked: number;
  /** Whether texts stand on the slices that are large enough. */
  inside: boolean;
}

/** Where each slice points to, how far it is pulled out, and where a text on it stands. */
export function pieMarks(
  slices: readonly Slice[],
  texts: readonly PieText[],
  { half, radius, explode, picked, inside }: PieMarksOptions,
) {
  const alone = slices.length === 1;
  return pieArcs(
    slices.map(({ value }) => value),
    half,
  ).map((arc, i) => {
    const { row, id } = slices[i] as Slice;
    const parts = texts[i] as PieText;
    const middle = alone ? (half ? 45 : 90) : (arc.start + arc.end) / 2;
    const out = alone
      ? 0
      : radius * ((explode.includes(id) ? 0.06 : 0) + (i === picked ? 0.04 : 0));
    const at = alone ? { x: 0, y: half ? -radius / 2 : 0 } : pointOnCircle(middle, radius * 0.64);
    const lines = [parts.name, parts.text].filter((each) => each !== undefined);
    const push = pointOnCircle(middle, out);
    return {
      i,
      row,
      id,
      parts,
      middle,
      out,
      push,
      // The text's middle, from the middle of the pie.
      x: at.x + push.x,
      y: at.y + push.y,
      inside: inside && fitsOn(lines, at, { ...arc, inner: 0, outer: radius }),
    };
  });
}

export interface PieName {
  /** The angle of its slice's middle, and how far that is pulled out. */
  middle: number;
  out: number;
  /** The name, if it is written there, and the number below it. */
  parts: PieText;
}

/** The radii, and the chart's width from which on names stand beside the pie. */
const sizes = {
  sm: { full: 60, half: 72, from: 320 },
  md: { full: 88, half: 104, from: 448 },
  lg: { full: 128, half: 144, from: 576 },
} as const;

/** From the rim to where the names begin, and the room above and below for what is pulled out. */
const LEAD = 20;
const PAD = 12;

export interface PieBox {
  radius: number;
  width: number;
  height: number;
  /** Where the box begins, from the middle of the pie. */
  top: number;
  /** How wide a column of names beside it is at least. */
  column: number;
}

/** The box around the pie and the lines to its names. */
export function pieBox(size: keyof typeof sizes, half: boolean): PieBox {
  const { from, ...radii } = sizes[size];
  const radius = half ? radii.half : radii.full;
  const width = 2 * (radius + LEAD);
  return {
    radius,
    width,
    height: (half ? radius : 2 * radius) + 2 * PAD,
    top: -(radius + PAD),
    column: (from - width) / 2,
  };
}

export interface NamePlace {
  /** 1 on the right, -1 on the left. */
  side: number;
  /** Its middle, from the top of the room. */
  top: number;
  /** How many lines the name may take. */
  lines: number;
  /** The path of the line from its slice. */
  leader: string;
}

/**
 * Places names in a column on either side of a pie, each as near to its slice as the others let it. Null when they don't
 * all fit: half of them beside the pie and half below it would be hard to follow. `least` is the least height of a name,
 * for one that can be pressed.
 */
export function placeNames<T extends PieName>(
  names: readonly T[],
  { radius, width, height, top, column }: PieBox,
  least: number,
): (T & NamePlace)[] | null {
  const placed: (T & NamePlace)[] = [];
  for (const side of [1, -1]) {
    const own = names.flatMap((mark) => {
      const { name, text } = mark.parts;
      const { x, y } = pointOnCircle(mark.middle, 1);
      if (x >= 0 !== side > 0) return [];
      const lines = name === undefined ? 0 : linesOf(name, column);
      return [{ mark, y, lines, height: Math.max(least, LINE * (lines + (text ? 1 : 0))) }];
    });
    // From the top down, which is the slices' order on the right only.
    if (side < 0) own.reverse();
    const heights = own.map((each) => each.height);
    const edge = Math.max(0, ...heights) / 2;
    const room = height - 2 * edge;
    const needed = own
      .slice(1)
      .reduce((sum, each, i) => sum + (each.height + (heights[i] as number)) / 2, 0);
    if (needed > room) return null;
    const air = Math.min(AIR, (room - needed) / Math.max(1, own.length - 1));
    const middles = spreadLabels(
      own.map(({ y }) => y * (radius + 8) - top - edge),
      heights.map((each) => each + air),
      room,
    );
    own.forEach(({ mark, y, lines }, n) => {
      // The lines from nearest the top or the bottom lie outermost, so that none crosses another.
      const inner = own.filter((other, m) =>
        y < 0 ? other.y < 0 && m > n : other.y >= 0 && m < n,
      ).length;
      const reach = radius + 5 + Math.min(2.5, 6 / own.length) * inner;
      const at = (middles[n] as number) + edge;
      const { middle, out } = mark;
      const rim = radius + out;
      placed.push({
        ...mark,
        side,
        top: at,
        lines,
        leader: leaderPath(
          middle,
          rim,
          // Always out of a slice that is pulled far out, too.
          Math.max(reach + out / 2, rim + 2),
          side * (width / 2 - 4),
          at + top,
        ),
      });
    });
  }
  return placed;
}

/**
 * The line from a slice to its name: from `rim` out to `reach`, and over to the name at `x`, `y`. Where the straight way
 * would cut through the pie, along the circle first until it is level with the name.
 */
export function leaderPath(
  angle: number,
  rim: number,
  reach: number,
  x: number,
  y: number,
): string {
  const start = pointOnCircle(angle, rim);
  const from = pointOnCircle(angle, reach);
  const out = `M${start.x} ${start.y}L${from.x} ${from.y}`;
  const end = `L${x} ${round(y)}`;
  const [dx, dy] = [x - from.x, y - from.y];
  // How far the straight way passes from the middle of the pie, if it comes nearer at all.
  const away = Math.abs(from.x * dy - from.y * dx) / Math.hypot(dx, dy);
  const nears = from.x * dx + from.y * dy < 0;
  if (!nears || away > reach - 2 || Math.abs(y) >= reach) return out + end;
  const level = Math.sign(x) * Math.sqrt(reach * reach - y * y);
  const way = dy > 0 === x > 0 ? 1 : 0;
  return `${out}A${round(reach)} ${round(reach)} 0 0 ${way} ${round(level)} ${round(y)}${end}`;
}
