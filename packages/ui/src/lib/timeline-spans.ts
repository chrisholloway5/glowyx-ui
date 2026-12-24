import { labelOf } from "./chart-utils.js";
import { formatDuration } from "./duration-format.js";

/** A stretch of time in a lane, or a moment, in milliseconds. */
export interface TimelineSpan {
  /** Its place in what the chart was given. */
  row: number;
  /** The place of its lane. */
  lane: number;
  from: number;
  to: number;
  /** The place of its state among all, or -1. */
  state: number;
  /** Whether it is a moment: without an end, or with one at its start. */
  moment: boolean;
}

/** What is drawn as one: a span, a moment, or several that lie too close to be told apart. */
export interface TimelineItem<S extends TimelineSpan = TimelineSpan> {
  spans: readonly S[];
  lane: number;
  /** The row of the lane that it lies in. */
  track: number;
  from: number;
  to: number;
  /** The state that all of them have, or -1. */
  state: number;
  moment: boolean;
}

const byStart = (a: { from: number; to: number }, b: { from: number; to: number }) =>
  a.from - b.from || b.to - a.to;

/**
 * Gives each span a row of its lane, the first that is free by then, so that none covers another. One that begins as the
 * last one ends takes the same row. Moments don't take room: they lie over the first row. The answer has a row for each
 * span, and how many each lane has, one at least.
 */
export function laneTracks(
  spans: readonly TimelineSpan[],
  lanes: number,
): { tracks: Map<TimelineSpan, number>; counts: number[] } {
  const ends: number[][] = Array.from({ length: lanes }, () => []);
  const tracks = new Map<TimelineSpan, number>();
  for (const span of [...spans].sort(byStart)) {
    const free = ends[span.lane];
    if (span.moment || !free) {
      tracks.set(span, 0);
      continue;
    }
    let track = free.findIndex((end) => end <= span.from);
    if (track < 0) track = free.length;
    free[track] = span.to;
    tracks.set(span, track);
  }
  return { tracks, counts: ends.map((free) => Math.max(1, free.length)) };
}

/** In pixels: a shorter span is drawn this wide, and short ones nearer than `NEAR` are joined, up to `WIDE` together. */
export const SHORT = 2;
const NEAR = 3;
const WIDE = 8;
/** The same for moments, whose signs are 12px wide. */
const MOMENT_NEAR = 12;
const MOMENT_WIDE = 32;

/**
 * What to draw of the spans that touch the stretch from `low` to `high`, in the order of their lanes and then of time.
 * `pixel` is how long one pixel is, in milliseconds. Short spans of one state that lie close to each other become one, and
 * so do close moments, whatever their states: a year of alarms would be a smear. With `merge` every span that meets or
 * touches the last one of its state is joined with it, however long.
 */
export function timelineItems<S extends TimelineSpan>(
  spans: readonly S[],
  tracks: ReadonlyMap<TimelineSpan, number>,
  [low, high]: readonly [low: number, high: number],
  pixel: number,
  merge = false,
): TimelineItem<S>[] {
  type Open = TimelineItem<S> & { spans: S[] };
  const items: Open[] = [];
  /** The last item of each kind that the next span may join. */
  const open = new Map<string, Open>();
  for (const span of [...spans].sort(byStart)) {
    const { lane, from, to, state, moment } = span;
    // One that only touches the edge isn't in sight, but for a moment on it.
    if (moment ? from < low || from > high : to <= low || from >= high) continue;
    const track = merge ? 0 : (tracks.get(span) ?? 0);
    const short = to - from < SHORT * pixel;
    const kind = `${moment} ${lane} ${moment ? "" : `${track} ${state}`}`;
    const last = open.get(kind);
    if (last) {
      const gap = (from - last.to) / pixel;
      const wide = (Math.max(to, last.to) - last.from) / pixel;
      const joins = moment
        ? gap < MOMENT_NEAR && wide < MOMENT_WIDE
        : (merge && gap <= 0) ||
          (short && last.to - last.from < WIDE * pixel && gap < NEAR && wide < WIDE);
      if (joins) {
        last.spans.push(span);
        last.to = Math.max(last.to, to);
        if (last.state !== state) last.state = -1;
        continue;
      }
    }
    const item: Open = { spans: [span], lane, track, from, to, state, moment };
    items.push(item);
    open.set(kind, item);
  }
  return items.sort((a, b) => a.lane - b.lane || a.from - b.from || a.track - b.track);
}

/**
 * The item of the next lane at the same time: the one that `at` lies in, or else the one nearest to it. Lanes without any
 * are passed over. Null at the first and the last.
 */
export function itemInNextLane(
  items: readonly Pick<TimelineItem, "lane" | "from" | "to">[],
  lane: number,
  by: 1 | -1,
  at: number,
): number | null {
  let best: number | null = null;
  let least: readonly number[] = [];
  items.forEach((item, i) => {
    const lanes = (item.lane - lane) * by;
    if (lanes <= 0) return;
    const away = Math.max(item.from - at, at - item.to, 0);
    // Of two that touch at this time the later one, and of two that hold it the shorter.
    const next = [
      lanes,
      away,
      item.to === at ? Number.POSITIVE_INFINITY : item.to - item.from,
    ] as const;
    const first = next.findIndex((part, k) => part !== least[k]);
    if (first >= 0 && (next[first] as number) < (least[first] ?? Number.POSITIVE_INFINITY)) {
      best = i;
      least = next;
    }
  });
  return best;
}

const YEAR = 365.25 * 86_400_000;

/** How long something took, in its two largest units: "45 minutes", "3 hours 20 minutes", "12 days". Long ones in years. */
export function spanLength(ms: number, locale: Intl.LocalesArgument): string {
  if (ms >= 2 * YEAR) {
    return new Intl.NumberFormat(locale, {
      style: "unit",
      unit: "year",
      unitDisplay: "long",
      maximumFractionDigits: ms < 10 * YEAR ? 1 : 0,
    }).format(ms / YEAR);
  }
  const seconds = ms / 1000;
  const units =
    seconds >= 86_400
      ? (["day", "hour"] as const)
      : seconds >= 3600
        ? (["hour", "minute"] as const)
        : (["minute", "second"] as const);
  return formatDuration(Math.round(seconds), { units, locale });
}

/** A span that stands for a row of the data. */
export interface TimelineRowSpan extends TimelineSpan {
  id: string;
  name: string;
  /** Whether it had no end. */
  open: boolean;
}

export interface TimelineRowsOptions<State> {
  /** The fields of a row, all but the first two of them if there are any. */
  keys: Record<"laneKey" | "startKey", string> &
    Record<"endKey" | "stateKey" | "nameKey" | "idKey", string | undefined>;
  states: readonly State[];
  events: readonly { lane: string; at: unknown; label: string }[];
  now: number | null;
  laneOrder: "given" | "first" | "longest";
  /** A time as milliseconds, or null where it is none. */
  read: (at: unknown) => number | null;
}

/**
 * Reads the rows and the events: `all` of them as they are, the `spans` that can be drawn, the lanes in the order that is
 * asked for, and the states, with those that the list lacks after it. What is open ends at `now`, or where the data does.
 */
export function timelineRows<State extends { value: string; label: string }>(
  data: readonly object[],
  { keys, states: listed, events, now, laneOrder, read }: TimelineRowsOptions<State>,
) {
  const { laneKey, startKey, endKey, stateKey, nameKey, idKey } = keys;
  const states = [...listed];
  const laneNames: string[] = [];
  const laneOf = (name: string) => {
    const at = laneNames.indexOf(name);
    return at < 0 ? laneNames.push(name) - 1 : at;
  };
  const stateOf = (value: string) => {
    if (stateKey !== undefined && value === "") return -1;
    const at = states.findIndex((state) => state.value === value);
    return at < 0 ? states.push({ value, label: value } as State) - 1 : at;
  };
  const seen = new Map<string, number>();
  const idOf = (id: string) => {
    const times = (seen.get(id) ?? 0) + 1;
    seen.set(id, times);
    return times > 1 ? `${id} ${times}` : id;
  };

  const rows = data.map((row, i) => {
    const fields = row as Record<string, unknown>;
    const lane = labelOf(row, laneKey);
    const start = fields[startKey];
    const from = read(start);
    // A Date as text depends on the clock and the language of the device.
    const begins =
      start instanceof Date && from !== null ? start.toISOString() : labelOf(row, startKey);
    const end = endKey === undefined ? undefined : fields[endKey];
    const open = endKey !== undefined && (end === null || end === undefined);
    return {
      row: i,
      lane: laneOf(lane),
      from,
      to: endKey === undefined ? from : open ? null : read(end),
      open,
      state: stateOf(stateKey === undefined ? "" : labelOf(row, stateKey)),
      name: nameKey === undefined ? "" : labelOf(row, nameKey),
      id: idOf(idKey === undefined ? `${lane} ${begins}` : labelOf(row, idKey)),
    };
  });
  const happened = events.map(({ lane, at, label }, i) => ({
    row: data.length + i,
    lane: laneOf(lane),
    from: read(at),
    to: read(at),
    open: false,
    state: -1,
    name: label,
    id: idOf(`${lane} ${label}`),
  }));
  const known = [...rows, ...happened];
  const times = [now, ...known.flatMap(({ from, to }) => [from, to])].filter((at) => at !== null);
  const first = times.reduce((a, b) => Math.min(a, b), Number.POSITIVE_INFINITY);
  const last = times.reduce((a, b) => Math.max(a, b), Number.NEGATIVE_INFINITY);
  const all = known.map((row) =>
    row.open && row.from !== null ? { ...row, to: Math.max(row.from, now ?? last) } : row,
  );
  const spans = all.flatMap(({ from, to, ...rest }): TimelineRowSpan[] =>
    from === null || to === null || to < from
      ? []
      : [{ ...rest, from, to, moment: to === from && !rest.open }],
  );

  const lanes = laneNames.map((name, i) => {
    const own = spans.filter(({ lane }) => lane === i);
    return {
      name,
      i,
      first: own.reduce((least, { from }) => Math.min(least, from), Number.POSITIVE_INFINITY),
      length: own.reduce((sum, { from, to }) => sum + to - from, 0),
    };
  });
  if (laneOrder === "first") lanes.sort((a, b) => (a.first === b.first ? 0 : a.first - b.first));
  if (laneOrder === "longest") lanes.sort((a, b) => b.length - a.length);
  const placeOf = new Map(lanes.map(({ i }, place) => [i, place]));
  for (const span of spans) span.lane = placeOf.get(span.lane) ?? 0;
  return { all, spans, states, laneNames, lanes, first, last, times };
}

/** The states of an item, and how many of its spans are in each. */
export function timelineStates({ spans }: Pick<TimelineItem, "spans">) {
  const counts = new Map<number, number>();
  for (const { state } of spans) if (state >= 0) counts.set(state, (counts.get(state) ?? 0) + 1);
  return [...counts].map(([state, count]) => ({ state, count }));
}

/** How long the spans of an item took together. Where they overlap the time counts once, and gaps don't count. */
export function timelineSum({ spans }: Pick<TimelineItem, "spans">): number {
  let reached = Number.NEGATIVE_INFINITY;
  let sum = 0;
  for (const { from, to } of [...spans].sort(byStart)) {
    sum += Math.max(0, to - Math.max(reached, from));
    reached = Math.max(reached, to);
  }
  return sum;
}

/** What the pointer may miss a mark by, in pixels. */
const REACH = 24;

/**
 * The mark under the pointer, or the nearest one. Places and sizes of marks are in percent. Of several under it the
 * shortest is meant: the others can be reached beside it.
 */
export function itemAt(
  marks: readonly {
    x: number;
    y: number;
    width?: number | undefined;
    height?: number | undefined;
  }[],
  pointer: { x: number; y: number; width: number; height: number },
): number | null {
  let best: number | null = null;
  let least = [REACH ** 2, Number.POSITIVE_INFINITY] as const;
  marks.forEach(({ x, y, width = 0, height = 0 }, i) => {
    const off = (at: number, size: number, place: number, whole: number) =>
      Math.max(0, Math.abs((at / 100) * whole - place) - (size / 200) * whole);
    // Two pixels more on both sides for one that is only two wide.
    const across = Math.max(0, off(x, width, pointer.x, pointer.width) - 2);
    const away = across ** 2 + off(y, height, pointer.y, pointer.height) ** 2;
    if (away < least[0] || (away === least[0] && width < least[1])) {
      best = i;
      least = [away, width];
    }
  });
  return best;
}
