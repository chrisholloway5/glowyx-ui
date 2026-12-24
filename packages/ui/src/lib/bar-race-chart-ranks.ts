// The sums of Bar Race Chart: who is in which place at each time, and where a bar is on the way to the next.
import { readTime } from "./chart-time.js";
import { labelOf, readValue, valueFormat } from "./chart-utils.js";

/** The rows of a race, put in order. */
export interface RaceRanks {
  /** Everybody who ever has a value, by first appearance, and at one time by place. */
  names: readonly string[];
  /** The times in their order: texts as written, numbers, or milliseconds. */
  steps: readonly (string | number)[];
  /** For each time the value of each name. Null for one that isn't there. */
  values: readonly (readonly (number | null)[])[];
  /** For each time the place of each name, from 0. Infinity for one that isn't there. */
  places: readonly (readonly number[])[];
  /** The most names there are at one time. */
  most: number;
  /** The most fraction digits of any value. */
  digits: number;
}

export interface RaceFields {
  index: string;
  nameKey: string;
  valueKey: string;
  /** Default "number" where every time is one, else "label". */
  indexScale?: "label" | "time" | "number" | undefined;
  timeZone?: string | undefined;
}

/** A bar on its way. */
export interface RaceBar {
  /** Its place in `names`. */
  name: number;
  /** From 0, and a number between two places while it moves. */
  place: number;
  value: number;
}

/** To twelve figures, which drops the noise of a sum: 0.1 + 0.2 has one digit, and not seventeen. */
function digitsOf(value: number): number {
  const [figures = "", exponent] = String(Number(value.toPrecision(12))).split("e");
  return Math.max(0, (figures.split(".")[1]?.length ?? 0) - Number(exponent ?? 0));
}

/** Largest first. Of equal ones the one that was in front stays there, or two bars would flicker. */
function placesOf(values: readonly (number | null)[], before: readonly number[]): number[] {
  const order = values.flatMap((value, name) => (value === null ? [] : [{ value, name }]));
  // Two that weren't there are both at Infinity, whose difference is no number.
  const was = (name: number) => Math.min(before[name] ?? values.length, values.length);
  order.sort((a, b) => b.value - a.value || was(a.name) - was(b.name) || a.name - b.name);
  const places = values.map(() => Number.POSITIVE_INFINITY);
  order.forEach(({ name }, place) => {
    places[name] = place;
  });
  return places;
}

/** Reads a race out of rows in any order. A row without a time or a value is nobody's, and of two for one time the last counts. */
export function raceRanks(
  data: readonly object[],
  { index, nameKey, valueKey, indexScale, timeZone }: RaceFields,
): RaceRanks {
  // Years are mostly numbers, and rows that come name by name have them out of order.
  const numeric = data.every((row) => typeof (row as Record<string, unknown>)[index] === "number");
  const scale = indexScale ?? (numeric ? "number" : "label");
  const times = new Map<string | number, Map<string, number>>();
  const known = new Set<string>();
  let digits = 0;
  for (const row of data) {
    const at = (row as Record<string, unknown>)[index];
    const step =
      scale === "time"
        ? readTime(at as string, timeZone)
        : scale === "number"
          ? at === "" || at === null || !Number.isFinite(Number(at))
            ? null
            : Number(at)
          : labelOf(row, index);
    const value = readValue(row, valueKey);
    if (step === null) continue;
    // Also without a value: texts have no other order than that in which they come.
    const there = times.get(step) ?? new Map<string, number>();
    times.set(step, there);
    if (value === null) continue;
    const name = labelOf(row, nameKey);
    known.add(name);
    digits = Math.max(digits, digitsOf(value));
    there.set(name, value);
  }
  const steps = [...times.keys()].filter((step) => times.get(step)?.size);
  if (scale !== "label") steps.sort((a, b) => Number(a) - Number(b));

  // First by the data's order, and then again by who came first: a colour goes by that.
  const listed = [...known];
  const ranked = (names: readonly string[]) => {
    const values = steps.map((step) => names.map((name) => times.get(step)?.get(name) ?? null));
    const places: number[][] = [];
    for (const line of values) places.push(placesOf(line, places[places.length - 1] ?? []));
    return { values, places };
  };
  const first = ranked(listed).places;
  const met = new Set<string>();
  for (const line of first) {
    listed
      .map((name, i) => ({ name, place: line[i] as number }))
      .filter(({ place }) => place !== Number.POSITIVE_INFINITY)
      .sort((a, b) => a.place - b.place)
      .forEach(({ name }) => {
        met.add(name);
      });
  }
  const names = [...met];
  return {
    names,
    steps,
    ...ranked(names),
    most: steps.reduce<number>((most, step) => Math.max(most, times.get(step)?.size ?? 0), 0),
    digits: Math.min(20, digits),
  };
}

const mix = (from: number, to: number, share: number) => from * (1 - share) + to * share;

/** The value of a name at a time and a share of the way to the next. Null for one that isn't at both. */
function between(race: RaceRanks, step: number, share: number, name: number): number | null {
  const from = race.values[step]?.[name] ?? null;
  const to = race.values[step + 1]?.[name] ?? null;
  if (share === 0) return from;
  if (share === 1) return to;
  return from === null || to === null ? null : mix(from, to, share);
}

/**
 * The bars to draw at a position between two times, each with a place before `top` or on its way there. Places change where
 * the values cross: the way is cut into `parts`, and within one a bar glides from its place at the start to the one at
 * the end. Who comes or goes does so below the last place.
 */
export function raceBars(race: RaceRanks, position: number, top: number, parts: number): RaceBar[] {
  const step = Math.floor(position);
  const share = position - step;
  const part = Math.floor(share * parts + 1e-9);
  const placesAt = (at: number) => {
    const whole = race.places[step + at];
    if (whole && (at === 0 || at === 1)) return whole;
    const values = race.names.map((_, name) => between(race, step, at, name));
    return placesOf(values, race.places[step] ?? []);
  };
  const from = placesAt(part / parts);
  const to = share > 0 ? placesAt((part + 1) / parts) : from;
  const way = share * parts - part;
  const eased = way > 0 ? way * way * (3 - 2 * way) : 0;
  return race.names.flatMap((_, name) => {
    const [a, b] = [Math.min(top, from[name] ?? top), Math.min(top, to[name] ?? top)];
    const place = mix(a, b, eased);
    if (!(place < top)) return [];
    const value =
      between(race, step, share, name) ??
      race.values[step]?.[name] ??
      race.values[step + 1]?.[name] ??
      0;
    return [{ name, place, value }];
  });
}

/**
 * How far the axis has to reach at a position: the least and the largest value of anybody in sight so far. It only grows,
 * and is never short of a bar on its way, since values between two times lie between theirs. Only one that comes in with
 * its first value may be longer.
 */
export function raceReach(race: RaceRanks, position: number, top: number): [number, number] {
  let ends: [number, number] = [0, 0];
  for (let step = 0; step < race.steps.length; step++) {
    const next: [number, number] = [...ends];
    race.values[step]?.forEach((value, name) => {
      if (value === null || (race.places[step]?.[name] ?? top) >= top) return;
      next[0] = Math.min(next[0], value);
      next[1] = Math.max(next[1], value);
    });
    if (step >= position) {
      const share = step - position;
      return [mix(next[0], ends[0], share), mix(next[1], ends[1], share)];
    }
    ends = next;
  }
  return ends;
}

/** How it ended for a name, and how well it ever did. */
export interface RaceResult {
  /** Its place in `names`. */
  name: number;
  /** At the last time. Null for one that isn't there any more. */
  value: number | null;
  place: number | null;
  best: number;
  /** The first time at which it had its best place. */
  bestStep: number;
}

/** Everybody by their last place, and then those who left before the end by their best one. */
export function raceResults(race: RaceRanks): RaceResult[] {
  const last = race.steps.length - 1;
  const results = race.names.map((_, name): RaceResult => {
    const places = race.places.map((line) => line[name] as number);
    const best = places.reduce((least, place) => Math.min(least, place));
    const place = places[last] as number;
    return {
      name,
      value: race.values[last]?.[name] ?? null,
      place: Number.isFinite(place) ? place : null,
      best,
      bestStep: places.indexOf(best),
    };
  });
  const rank = (place: number | null) => place ?? race.names.length;
  return results.sort((a, b) => rank(a.place) - rank(b.place) || a.best - b.best);
}

/**
 * `number` for values on their way, all with the digits of the data: from 7.9 to 8.1 there is an "8", which would make the
 * text jump. A compact format has its own way with digits, and keeps it.
 */
export function steadyFormat(
  number: Intl.NumberFormat,
  digits: number,
  locale: Intl.LocalesArgument,
  format?: Intl.NumberFormatOptions,
): Intl.NumberFormat {
  const own = number.resolvedOptions();
  if (own.notation !== "standard") return number;
  const most = own.maximumFractionDigits ?? 0;
  const wanted = Math.min(most, digits - (own.style === "percent" ? 2 : 0));
  return valueFormat(locale, {
    ...format,
    minimumFractionDigits: Math.max(own.minimumFractionDigits ?? 0, wanted),
    maximumFractionDigits: most,
  });
}
