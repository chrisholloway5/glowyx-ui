import type { ReactNode } from "react";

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
  /** Default: by what is in them, dates by their time. */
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
  if (typeof value !== "object") return String(value);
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
  /** Default "5 fields joined". */
  joined: (count: number) => string;
  /** Default "2 fields still to choose: Title, Price". */
  still: (labels: readonly string[]) => string;
  /** After a second save by them. Default "Ben saved again. …". */
  again: (name: string, lost: number) => string;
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
  joined: (count) => `${count} ${count === 1 ? "field" : "fields"} joined`,
  still: (labels) =>
    `${labels.length} ${labels.length === 1 ? "field" : "fields"} still to choose: ${labels.join(", ")}`,
  again: (name, lost) =>
    lost === 0
      ? `${name} saved again. Your choices still fit`
      : `${name} saved again. ${lost} ${lost === 1 ? "choice no longer fits" : "choices no longer fit"}`,
  save: "Save",
  cancel: "Cancel",
  deleted: (name) => `${name} deleted this record`,
  keep: "Keep mine as a new record",
  drop: "Let my changes go",
  failed: "That didn’t work. Try again.",
};
