import type { ReactNode } from "react";
import { formatDate } from "./date-format.js";
import type { PlainDate } from "./date-utils.js";
import { type TimeZoneId, toWallTime } from "./time-zone.js";

export interface ClashField {
  name: string;
  label: string;
  /** What it was when one began. */
  base: unknown;
  /** What one has made of it. */
  mine: unknown;
  /** What is on the server now. */
  theirs: unknown;
  /** Draws a value that is more than a text, a number, a date or a list. */
  render?: ((value: unknown) => ReactNode) | undefined;
  /** An editor for a value of one's own. Without it there is none. */
  edit?:
    | ((props: { value: unknown; onValueChange: (value: unknown) => void }) => ReactNode)
    | undefined;
  /** Default: by what is in them. Dates by their time, 40 like "40", and nothing like an empty text. */
  equal?: ((a: unknown, b: unknown) => boolean) | undefined;
}

export type SaveClashSide = "mine" | "theirs" | "base" | "own";
export type SaveClashChoices = Readonly<Record<string, { side: SaveClashSide; value: unknown }>>;

/** Whether there is nothing to show for a value. */
export const isEmpty = (value: unknown): boolean =>
  value === null ||
  value === undefined ||
  (Array.isArray(value) && value.length === 0) ||
  ((value instanceof Set || value instanceof Map) && value.size === 0) ||
  (typeof value === "string" && value.trim() === "");

/** Files and the like say nothing of what is in them: each is only the same as itself. */
const things = new WeakMap<object, number>();
let count = 0;
function thing(value: object): string {
  if (!things.has(value)) things.set(value, ++count);
  return `#${things.get(value)}`;
}

/**
 * The same text for the same content. A form gives back "" for nothing, "40" for 40 and "\n" for
 * "\r\n": nobody has changed anything by that. The order of keys doesn't count, that of a list does.
 */
export function written(value: unknown, above: readonly unknown[] = []): string {
  if (isEmpty(value)) return "";
  if (typeof value === "string") {
    return JSON.stringify(value.normalize().replace(/\r\n?/g, "\n").trim());
  }
  if (typeof value === "number" || typeof value === "bigint") return `"${value}"`;
  if (typeof value !== "object" || value === null) return String(value);
  if (above.includes(value)) return `^${above.indexOf(value)}`;
  const inside = (one: unknown) => written(one, [...above, value]);
  if (Array.isArray(value)) return `[${value.map(inside)}]`;
  if (value instanceof Set) return `{${[...value].map(inside).sort()}}`;
  if (value instanceof Date && Number.isNaN(value.getTime())) return "no date";
  if ("toJSON" in value && typeof value.toJSON === "function") return inside(value.toJSON());
  const entries = value instanceof Map ? [...value] : Object.entries(value);
  const kind = Object.getPrototypeOf(value);
  const isPlain = kind === null || Object.getPrototypeOf(kind) === null;
  if (entries.length === 0 && !isPlain) return thing(value as object);
  return `{${entries
    .filter(([, one]) => !isEmpty(one))
    .map(([key, one]) => `${inside(key)}:${inside(one)}`)
    .sort()}}`;
}

/** How to write a value, for somebody who has to tell it from two others. */
export interface ClashWriting {
  locale: Intl.LocalesArgument;
  timeZone: TimeZoneId;
  words: Pick<SaveClashLabels, "empty" | "yes" | "no">;
}

const DAY = 86_400_000;
const styles = [undefined, "short", "medium"] as const;

/** A date that can be written: a real one, in the years that lib/time-zone knows. */
const isTime = (value: unknown): value is Date =>
  value instanceof Date && value.getUTCFullYear() > 1 && value.getUTCFullYear() < 9999;

/**
 * The values of one field as texts, `null` for an empty one. Dates have as much of their time as it
 * takes to tell them apart.
 */
export function textsOf(
  values: readonly unknown[],
  { locale, timeZone, words }: ClashWriting,
): (string | null)[] {
  const dates = values.filter(isTime);
  // A day alone comes as midnight in UTC, which is the evening before in New York.
  const zone = dates.every((date) => date.getTime() % DAY === 0) ? "UTC" : timeZone;
  const wallOf = (date: Date) => toWallTime(date, zone, { seconds: true });

  const write = (value: unknown, detail: number, depth = 0): string => {
    if (isEmpty(value)) return words.empty;
    if (value === true) return words.yes;
    if (value === false) return words.no;
    if (typeof value === "number" || typeof value === "bigint") {
      // Without groups: it may be a year, or the number of an order.
      const options = { useGrouping: false, maximumFractionDigits: 20 };
      return new Intl.NumberFormat(locale, options).format(value);
    }
    if (isTime(value)) {
      const timeStyle = styles[detail];
      if (detail >= styles.length) return value.toISOString();
      return timeStyle
        ? formatDate(wallOf(value), { locale, dateStyle: "medium", timeStyle })
        : formatDate(wallOf(value).slice(0, 10) as PlainDate, { locale });
    }
    if (depth > 3) return "…";
    const inside = (one: unknown) => write(one, detail, depth + 1);
    if (Array.isArray(value) || value instanceof Set) {
      return new Intl.ListFormat(locale).format([...value].map(inside));
    }
    if (typeof value !== "object" || value === null) return String(value);
    if (value.toString !== undefined && value.toString !== Object.prototype.toString) {
      return String(value);
    }
    const entries = Object.entries(value);
    // A file.
    if (entries.length === 0 && "name" in value) return String(value.name);
    return entries
      .filter(([, one]) => !isEmpty(one))
      .map(([key, one]) => `${key}: ${inside(one)}`)
      .join(", ");
  };

  const isDay = dates.every((date) => wallOf(date).endsWith("T00:00:00"));
  for (let detail = isDay ? 0 : 1; ; detail += 1) {
    const texts = values.map((value) => (isEmpty(value) ? null : write(value, detail)));
    const alike = texts.some((text, at) => {
      const first = texts.indexOf(text);
      return first < at && written(values[first]) !== written(values[at]);
    });
    if (!alike || dates.length < 2 || detail >= styles.length) return texts;
  }
}

export const same = (field: ClashField, a: unknown, b: unknown) =>
  (field.equal ?? ((x, y) => written(x) === written(y)))(a, b);

export interface JoinedFields {
  /** What only one of the two changed, or both to the same. */
  joined: { name: string; value: unknown; from: "mine" | "theirs" | "both" }[];
  /** What both changed, differently. */
  open: string[];
}

/** What fits together by itself, and what somebody has to choose. Unchanged fields are in neither. */
export function joinFields(fields: readonly ClashField[]): JoinedFields {
  const result: JoinedFields = { joined: [], open: [] };
  for (const field of fields) {
    const { name, base, mine, theirs } = field;
    if (same(field, mine, theirs)) {
      if (!same(field, base, mine)) result.joined.push({ name, value: mine, from: "both" });
    } else if (same(field, base, mine)) {
      result.joined.push({ name, value: theirs, from: "theirs" });
    } else if (same(field, base, theirs)) {
      result.joined.push({ name, value: mine, from: "mine" });
    } else result.open.push(name);
  }
  return result;
}

/** Each choice, and the field as it was when it was made. */
export type MadeChoices = ReadonlyMap<
  string,
  { field: ClashField; choice: SaveClashChoices[string] }
>;

const choiceIn = (chosen: SaveClashChoices, { name }: ClashField) =>
  Object.hasOwn(chosen, name) ? chosen[name] : undefined;

/** What has been chosen, held against the fields as they are now. */
export function choicesOf(chosen: SaveClashChoices, made: MadeChoices) {
  /** Whether they have saved another value since this one was chosen. */
  const isOvertaken = (field: ClashField) => {
    const choice = choiceIn(chosen, field);
    const then = made.get(field.name);
    return (
      then !== undefined &&
      then.choice.side === choice?.side &&
      // Another value under the same side is one that the app has given meanwhile.
      (choice.side === "own" || same(field, then.choice.value, choice.value)) &&
      !same(field, then.field.theirs, field.theirs)
    );
  };
  /** The choice, unless it is about a value that is no longer there. */
  const fits = (field: ClashField) => {
    const choice = choiceIn(chosen, field);
    if (choice?.side === "own") return field.edit ? choice : undefined;
    return choice && !isOvertaken(field) && same(field, choice.value, field[choice.side])
      ? choice
      : undefined;
  };
  return { isOvertaken, fits };
}

/** After another save of theirs: which choices still stand, and which have to be made or looked at again. */
export function overtake(
  last: { fields: readonly ClashField[]; chosen: SaveClashChoices },
  now: { fields: readonly ClashField[]; chosen: SaveClashChoices },
  before: MadeChoices,
): { made: MadeChoices; kept: SaveClashChoices; lost: string[] } {
  const made = new Map(before);
  for (const field of last.fields) {
    // Those that were there from the start, or that the app has made.
    const choice = choiceIn(last.chosen, field);
    const then = made.get(field.name)?.choice;
    if (choice && (then?.side !== choice.side || !same(field, then.value, choice.value))) {
      made.set(field.name, { field, choice });
    }
  }
  const { isOvertaken, fits } = choicesOf(now.chosen, made);
  const chosen = now.fields.filter((field) => choiceIn(now.chosen, field));
  return {
    made,
    kept: Object.fromEntries(
      chosen.filter(fits).map(({ name }) => [name, now.chosen[name] as SaveClashChoices[string]]),
    ),
    lost: chosen.filter((field) => !fits(field) || isOvertaken(field)).map(({ name }) => name),
  };
}

/** What is joined and what is asked: also a field in `moved`, which would join by itself. */
export function partsOf(fields: readonly ClashField[], moved: readonly string[]) {
  const { joined, open } = joinFields(fields);
  const isJoined = ({ name, from }: JoinedFields["joined"][number]) =>
    from === "both" || !moved.includes(name);
  const again = joined.filter((one) => !isJoined(one)).map(({ name }) => name);
  return {
    joined: joined.filter(isJoined),
    asks: fields.filter(({ name }) => open.includes(name) || again.includes(name)),
  };
}

/** What is saved: a value for each field. What nobody has changed stays as the server has it. */
export function valuesOf(
  fields: readonly ClashField[],
  fits: (field: ClashField) => { value: unknown } | undefined,
): Record<string, unknown> {
  const { joined } = joinFields(fields);
  return Object.fromEntries(
    fields.map((field) => {
      const settled = fits(field) ?? joined.find(({ name }) => name === field.name);
      return [field.name, settled ? settled.value : field.theirs];
    }),
  );
}

export interface SaveClashLabels {
  /** Default "Ben saved this while you were editing". */
  title: (name: string) => string;
  /** Default "Mine". */
  mine: string;
  /** Default "Ben’s". */
  theirs: (name: string) => string;
  /** Default "Before". */
  base: string;
  /** Default "Another value". */
  own: string;
  /** For a value that is empty. Default "Empty". */
  empty: string;
  /** For a value that is true. Default "Yes". */
  yes: string;
  /** For a value that is false. Default "No". */
  no: string;
  /** Default "5 fields joined". */
  joined: (count: number) => string;
  /** Default "2 fields still to choose: Title, Price". */
  still: (labels: readonly string[]) => string;
  /** After a second save by them. Default "Ben saved again. …". */
  again: (name: string, lost: number) => string;
  /** At a field that they have changed after one had chosen. Default "Ben has changed this since you chose". */
  moved: (name: string) => string;
  /** Default "Save". */
  save: string;
  /** Default "Cancel". */
  cancel: string;
  /** Default "Ben deleted this record". */
  deleted: (name: string) => string;
  /** Default "Keep mine as a new record". */
  keep: string;
  /** Default "Let my changes go". */
  drop: string;
  /** Default "That didn’t work. Try again.". */
  failed: string;
}

export const saveClashWords: SaveClashLabels = {
  title: (name) => `${name} saved this while you were editing`,
  mine: "Mine",
  theirs: (name) => `${name}’s`,
  base: "Before",
  own: "Another value",
  empty: "Empty",
  yes: "Yes",
  no: "No",
  joined: (count) => `${count} ${count === 1 ? "field" : "fields"} joined`,
  still: (labels) =>
    `${labels.length} ${labels.length === 1 ? "field" : "fields"} still to choose: ${labels.join(", ")}`,
  again: (name, lost) =>
    lost === 0
      ? `${name} saved again. Your choices still fit`
      : `${name} saved again. ${lost} ${lost === 1 ? "choice no longer fits" : "choices no longer fit"}`,
  moved: (name) => `${name} has changed this since you chose`,
  save: "Save",
  cancel: "Cancel",
  deleted: (name) => `${name} deleted this record`,
  keep: "Keep mine as a new record",
  drop: "Let my changes go",
  failed: "That didn’t work. Try again.",
};
