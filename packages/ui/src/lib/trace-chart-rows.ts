import { formatDuration } from "./duration-format.js";
import { formatElapsed } from "./format-usage.js";
import type { TraceGap, TraceNode } from "./trace-tree.js";

/** The time axis of a trace, on which long pauses may be folded. All times are milliseconds from its start. */
export interface TraceAxis {
  /** How long the axis is as drawn. Without folds it is the length of the trace. */
  readonly length: number;
  /** The pauses that are folded, in order. */
  readonly folds: readonly TraceGap[];
  /** Where on the axis as drawn a time is. */
  at: (time: number) => number;
  /** The time at a place of the axis as drawn. */
  invert: (place: number) => number;
}

/** How much of the work's own length a folded pause takes. */
const FOLDED = 0.08;

/**
 * An axis of `length`. With `fold`, a pause that is longer than all the work together is drawn as a narrow stretch:
 * without that, a run that slept for a night would be two dots.
 */
export function traceAxis(length: number, gaps: readonly TraceGap[], fold: boolean): TraceAxis {
  const work = gaps.reduce((left, gap) => left - gap.length, length);
  const folds = fold && work > length * 1e-9 ? gaps.filter((gap) => gap.length > work) : [];
  const width = work * FOLDED;
  return {
    length: folds.reduce((left, gap) => left - gap.length + width, length),
    folds,
    at: (time) => {
      let place = time;
      for (const gap of folds) {
        const into = Math.min(Math.max(time - gap.offset, 0), gap.length);
        place -= into * (1 - width / gap.length);
      }
      return place;
    },
    invert: (place) => {
      let cut = 0;
      for (const gap of folds) {
        const into = place - (gap.offset - cut);
        if (into <= 0) break;
        if (into < width) return gap.offset + (into / width) * gap.length;
        cut += gap.length - width;
      }
      return place + cut;
    },
  };
}

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
/** Above a second people count by sixties. */
const steps = [
  ...[1, 2, 5, 10, 15, 30].map((n) => n * 1000),
  ...[1, 2, 5, 10, 15, 30].map((n) => n * MINUTE),
  ...[1, 2, 3, 6, 12].map((n) => n * HOUR),
];

/** The first round length that is no shorter. */
function roundStep(least: number): number {
  const found = least > 500 ? steps.find((step) => step >= least) : undefined;
  if (found) return found;
  const unit = least > DAY / 2 ? DAY : 1;
  const power = 10 ** Math.floor(Math.log10(least / unit));
  return unit * power * ([1, 2, 5].find((n) => n * power >= (least / unit) * (1 - 1e-9)) ?? 10);
}

/** About `count` round times between two places of the axis as drawn. None is in a fold, or too near to another. */
export function traceTicks(axis: TraceAxis, from: number, to: number, count = 5): number[] {
  if (!(to > from)) return [];
  const step = roundStep((to - from) / count);
  const end = axis.invert(to) + step * 1e-6;
  const ticks: number[] = [];
  let last = Number.NEGATIVE_INFINITY;
  for (let i = Math.max(0, Math.ceil(axis.invert(from) / step - 1e-6)); i * step <= end; i += 1) {
    const fold = axis.folds.find(
      (gap) => i * step > gap.offset && i * step < gap.offset + gap.length,
    );
    if (fold) {
      // A night has thousands of these steps.
      i = Math.ceil((fold.offset + fold.length) / step) - 1;
      continue;
    }
    const place = axis.at(i * step);
    if (place - last < step * 0.6) continue;
    last = place;
    ticks.push(i * step);
  }
  return ticks;
}

export interface TraceTimeOptions {
  /** Default "auto": milliseconds below a second, seconds below a minute, then the two largest parts. */
  unit?: "auto" | "ms" | "s" | undefined;
  locale?: Intl.LocalesArgument | undefined;
  /** Writes the unit as a word, for a screen reader. Default false. */
  long?: boolean | undefined;
  /** How far it is from the time beside it, in milliseconds. It then has the parts and digits that tell the two apart. */
  apart?: number | undefined;
}

const formats = new Map<string, Intl.NumberFormat>();

/** How many digits after the point tell numbers apart that lie `apart` from each other. */
const digitsOf = (apart: number) => Math.max(0, Math.ceil(-Math.log10(apart) - 1e-9));

/** A length of time from milliseconds, as exact as three digits are: "240ms", "1.24s", "1m 12s". */
export function traceTime(
  ms: number,
  { unit = "auto", locale, long = false, apart }: TraceTimeOptions = {},
): string {
  // What rounds to 60 seconds is a minute.
  if (unit === "auto" && ms >= MINUTE - 50) {
    // The least that is written of so long a time.
    const least = ms < HOUR ? 1000 : ms < DAY ? MINUTE : HOUR;
    if (!apart || apart >= least) return formatElapsed(Math.max(ms, MINUTE), { locale, long });
    const size = 10 ** digitsOf(apart / 1000);
    const all = Math.round((ms / 1000) * size) / size;
    const rest = Math.round((all % 60) * size) / size;
    if (all >= 60) {
      const style = long ? "long" : "narrow";
      const whole = formatDuration(Math.round(all - rest), { locale, style });
      if (rest === 0) return whole;
      const parts = [whole, traceTime(rest * 1000, { unit: "s", locale, long, apart })];
      return new Intl.ListFormat(locale as string, { type: "unit", style: "narrow" }).format(parts);
    }
  }
  const seconds = unit === "s" || (unit === "auto" && ms >= 999.5);
  const value = seconds ? ms / 1000 : ms;
  let digits = value >= (seconds ? 100 : 10) ? 0 : value >= 10 || !seconds ? 1 : 2;
  // Nothing that took a while is written as zero, down to a thousandth.
  if (value > 0 && value < 0.1) digits = Math.min(3, Math.max(digits, digitsOf(value)));
  if (apart) digits = Math.min(9, Math.max(digits, digitsOf(seconds ? apart / 1000 : apart)));
  const key = `${String(locale)} ${seconds} ${digits} ${long}`;
  let format = formats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      style: "unit",
      unit: seconds ? "second" : "millisecond",
      unitDisplay: long ? "long" : "narrow",
      maximumFractionDigits: digits,
    });
    if (formats.size >= 100) formats.clear();
    formats.set(key, format);
  }
  // Versions of the locale data differ in which narrow space they write, and hydration would notice.
  return format.format(value).replace(/\u202f/g, "\u00a0");
}

/** How much earlier a span said that it started than its place in the tree. 0 for one that wasn't moved by itself. */
export function shiftOf(node: TraceNode, start: number): number {
  const moved = ({ offset, span }: TraceNode) => offset - (span.start - start);
  if (!node.flags.includes("shifted")) return 0;
  const by = moved(node) - (node.parent ? moved(node.parent) : 0);
  // One that came along with its parent shares its shift, up to a rounding.
  return by > 1e-6 ? moved(node) : 0;
}

/**
 * The stretches of a span in which none of its children ran, without those shorter than `least`. A folded pause doesn't
 * count either: nothing worked in it.
 */
export function ownStretches(
  node: TraceNode,
  least = 0,
  folds: readonly TraceGap[] = [],
): TraceGap[] {
  const found: TraceGap[] = [];
  let reached = node.offset;
  const reach = (from: number, to: number) => {
    if (from - reached > least) found.push({ offset: reached, length: from - reached });
    reached = Math.max(reached, to);
  };
  const end = node.offset + node.length;
  const others: readonly TraceGap[] =
    folds.length > 0
      ? [...node.children, ...folds].sort((a, b) => a.offset - b.offset)
      : node.children;
  for (const { offset, length } of others) reach(Math.min(offset, end), offset + length);
  reach(end, end);
  return found;
}

/** A line of the tree. */
export interface TraceRow {
  node: TraceNode;
  /** Its place among those shown beside it, from 1, and how many they are. */
  place: number;
  among: number;
  /** Whether what is below it shows. Null for one with nothing below. */
  open: boolean | null;
  /** How many spans are below it, at any depth, when it is closed. */
  inside: number;
  /** Whether it is one that was looked for, and not only on the way to one. */
  match: boolean;
}

/**
 * The lines that show, from top to bottom. With `matches`, those that it takes and all above them, which then stand open.
 * Without recursion, so that a deep trace doesn't overflow the stack.
 */
export function traceRows(
  roots: readonly TraceNode[],
  isOpen: (node: TraceNode) => boolean,
  matches?: ((node: TraceNode) => boolean) | undefined,
): TraceRow[] {
  const found = new Set<TraceNode>();
  const kept = new Set<TraceNode>();
  if (matches) {
    const waiting = [...roots];
    for (let node = waiting.pop(); node; node = waiting.pop()) {
      for (const child of node.children) waiting.push(child);
      if (!matches(node)) continue;
      found.add(node);
      for (let at: TraceNode | null = node; at && !kept.has(at); at = at.parent) kept.add(at);
    }
  }
  const rows: TraceRow[] = [];
  const waiting: Omit<TraceRow, "open" | "inside">[] = [];
  const add = (nodes: readonly TraceNode[]) => {
    const shown = matches ? nodes.filter((node) => kept.has(node)) : nodes;
    for (let i = shown.length - 1; i >= 0; i -= 1) {
      const node = shown[i] as TraceNode;
      waiting.push({ node, place: i + 1, among: shown.length, match: !matches || found.has(node) });
    }
  };
  add(roots);
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    const { children } = next.node;
    const below = matches ? children.some((child) => kept.has(child)) : children.length > 0;
    const open = below ? matches !== undefined || isOpen(next.node) : null;
    rows.push({ ...next, open, inside: open === false ? countBelow(next.node) : 0 });
    if (open) add(children);
  }
  return rows;
}

function countBelow(node: TraceNode): number {
  let count = 0;
  const waiting = [...node.children];
  for (let next = waiting.pop(); next; next = waiting.pop()) {
    count += 1;
    for (const child of next.children) waiting.push(child);
  }
  return count;
}
