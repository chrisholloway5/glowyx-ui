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

/** The same text for the same content, whatever the order of keys. */
export function written(value: unknown): string {
  // A date becomes its time by itself.
  return `${JSON.stringify(value, function (this: Record<string, unknown>, key, after) {
    // Before toJSON has had its turn.
    const raw = this[key];
    if (raw instanceof Set || raw instanceof Map) return [...raw];
    if (after && typeof after === "object" && !Array.isArray(after)) {
      return Object.fromEntries(Object.entries(after).sort(([a], [b]) => (a < b ? -1 : 1)));
    }
    return after;
  })}`;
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

/** Whether there is nothing to show for a value. */
export const isEmpty = (value: unknown) =>
  value === null ||
  value === undefined ||
  (Array.isArray(value) && value.length === 0) ||
  (typeof value === "string" && value.trim() === "");
