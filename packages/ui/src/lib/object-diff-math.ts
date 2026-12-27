/*
 * What differs between two values, path by path. The order of the keys of an object doesn't count,
 * and dates are the same when their moments are.
 */

export type ObjectDiffKind = "added" | "removed" | "changed" | "moved";

export interface ObjectDiffEntry {
  /** The keys, places and ids that lead to it. */
  path: (string | number)[];
  /** `"same"` only when asked for. */
  kind: ObjectDiffKind | "same";
  /** The old value; for `"moved"` its old place, from 0. */
  before?: unknown | undefined;
  /** The new value; for `"moved"` its new place, from 0. */
  after?: unknown | undefined;
}

export interface ObjectDiffOptions {
  /** The property that tells the items of a list apart, or a function that names it for each list. */
  listKey?: string | ((path: string[]) => string | null) | undefined;
  /** Leaves out what this is true for. */
  ignore?: ((path: string[]) => boolean) | undefined;
  /**
   * What stands below such a path is not told: a change there is one of the path itself, and no list
   * is told apart by it.
   */
  hidden?: ((path: string[]) => boolean) | undefined;
  /** Also lists what is the same. */
  same?: boolean | undefined;
  /** Runs where a value holds itself or lies very deep, which is not followed. */
  onCircle?: ((path: (string | number)[]) => void) | undefined;
}

type Path = readonly (string | number)[];

/** How far down it goes. Nobody reads further, and a browser's stack has an end. */
const DEEPEST = 100;

const textsOf = (path: Path) => path.map(String);

const isDate = (value: unknown): value is Date => value instanceof Date;

/** A Map and a Set as what they hold, things with a text of their own as that, others as they are. */
export function plainValue(value: unknown): unknown {
  if (typeof value !== "object" || value === null || Array.isArray(value) || isDate(value)) {
    return value;
  }
  if (value instanceof Map) {
    // 1 and "1", or two objects, are different keys there, and would be the same one here.
    const texts = new Set(
      Array.from(value.keys(), (key) => (Object(key) === key ? "" : String(key))),
    );
    return texts.size === value.size && !texts.has("") ? Object.fromEntries(value) : [...value];
  }
  if (value instanceof Set) return [...value];
  const { toJSON } = value as { toJSON?: unknown };
  if (typeof toJSON === "function") return toJSON.call(value);
  // An error, an address or a pattern has no keys, but says what it is.
  if (!Object.keys(value).length && typeof value.toString === "function") {
    const text = String(value);
    if (!text.startsWith("[object ")) return text;
  }
  return value;
}

/** The ids of a list's items, or `null` when they can't be told apart by the key, or it is hidden. */
export function listIds(
  list: readonly unknown[],
  path: Path,
  listKey: ObjectDiffOptions["listKey"],
  hidden?: ObjectDiffOptions["hidden"],
): (string | number)[] | null {
  const key = typeof listKey === "function" ? listKey(textsOf(path)) : listKey;
  if (!key) return null;
  const ids: (string | number)[] = [];
  for (const item of list) {
    const id = (item as Record<string, unknown> | null | undefined)?.[key];
    if (typeof id !== "string" && typeof id !== "number") return null;
    if (hidden?.(textsOf([...path, id, key]))) return null;
    ids.push(id);
  }
  return new Set(ids).size === ids.length ? ids : null;
}

/** The places of a longest rising run, so that as few items as possible count as moved. */
function staying(places: readonly number[]): Set<number> {
  const ends: number[] = [];
  const back: number[] = [];
  places.forEach((place, at) => {
    let low = 0;
    let high = ends.length;
    while (low < high) {
      const middle = (low + high) >> 1;
      if ((places[ends[middle] as number] as number) < place) low = middle + 1;
      else high = middle;
    }
    back[at] = low ? (ends[low - 1] as number) : -1;
    ends[low] = at;
  });
  const run = new Set<number>();
  for (let at = ends.at(-1) ?? -1; at >= 0; at = back[at] as number) run.add(at);
  return run;
}

function sameLeaf(a: unknown, b: unknown): boolean {
  if (isDate(a) && isDate(b)) return Object.is(a.getTime(), b.getTime());
  // NaN is the same as NaN.
  return a === b || (Number.isNaN(a) && Number.isNaN(b));
}

const kindOf = (value: unknown) =>
  Array.isArray(value)
    ? "list"
    : typeof value === "object" && value !== null && !isDate(value)
      ? "record"
      : "leaf";

export function diffObjects(
  before: unknown,
  after: unknown,
  { listKey, ignore, hidden, same = false, onCircle }: ObjectDiffOptions = {},
): ObjectDiffEntry[] {
  let found: ObjectDiffEntry[] = [];
  /** What holds the values looked at, and how far up. */
  const openBefore = new Map<unknown, number>();
  const openAfter = new Map<unknown, number>();
  /** Below a hidden path. */
  let covered = false;
  const skipped = (path: Path) => ignore?.(textsOf(path)) ?? false;

  const note = (entry: ObjectDiffEntry) => {
    if (!entry.path.length || !skipped(entry.path)) found.push(entry);
  };

  function walk(rawBefore: unknown, rawAfter: unknown, path: (string | number)[]): void {
    if (path.length && skipped(path)) return;
    if (covered || !path.length || !hidden?.(textsOf(path))) {
      compare(rawBefore, rawAfter, path);
      return;
    }
    const above = found;
    found = [];
    covered = true;
    compare(rawBefore, rawAfter, path);
    const kind = found.some((entry) => entry.kind !== "same") ? "changed" : "same";
    found = above;
    covered = false;
    if (kind === "changed" || same) {
      found.push({ path, kind, before: plainValue(rawBefore), after: plainValue(rawAfter) });
    }
  }

  function compare(rawBefore: unknown, rawAfter: unknown, path: (string | number)[]): void {
    // The very same thing has no changes in it, and can be large.
    if (rawBefore === rawAfter && !same) return;
    const a = plainValue(rawBefore);
    const b = plainValue(rawAfter);
    const kind = kindOf(a);
    if (kind !== kindOf(b) || kind === "leaf") {
      if (!sameLeaf(a, b)) found.push({ path, kind: "changed", before: a, after: b });
      else if (same) found.push({ path, kind: "same", before: a, after: b });
      return;
    }
    const upBefore = openBefore.get(rawBefore);
    const upAfter = openAfter.get(rawAfter);
    if (upBefore !== undefined || upAfter !== undefined || path.length >= DEEPEST) {
      onCircle?.(path);
      if (upBefore !== upAfter) {
        found.push({ path, kind: "changed", before: rawBefore, after: rawAfter });
      }
      return;
    }
    openBefore.set(rawBefore, path.length);
    openAfter.set(rawAfter, path.length);
    if (kind === "list") lists(a as unknown[], b as unknown[], path);
    else records(a as Record<string, unknown>, b as Record<string, unknown>, path);
    openBefore.delete(rawBefore);
    openAfter.delete(rawAfter);
  }

  function records(
    a: Record<string, unknown>,
    b: Record<string, unknown>,
    path: (string | number)[],
  ): void {
    for (const key of new Set([...Object.keys(a), ...Object.keys(b)])) {
      const at = [...path, key];
      if (!Object.hasOwn(b, key)) note({ path: at, kind: "removed", before: a[key] });
      else if (!Object.hasOwn(a, key)) note({ path: at, kind: "added", after: b[key] });
      else walk(a[key], b[key], at);
    }
  }

  function lists(a: unknown[], b: unknown[], path: (string | number)[]): void {
    const oldIds = listIds(a, path, listKey, hidden);
    const newIds = oldIds && listIds(b, path, listKey, hidden);
    if (!oldIds || !newIds) {
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const at = [...path, i];
        if (i >= b.length) note({ path: at, kind: "removed", before: a[i] });
        else if (i >= a.length) note({ path: at, kind: "added", after: b[i] });
        else walk(a[i], b[i], at);
      }
      return;
    }
    const oldPlaces = new Map(oldIds.map((id, place) => [id, place]));
    const kept = newIds.filter((id) => oldPlaces.has(id));
    const stay = staying(kept.map((id) => oldPlaces.get(id) as number));
    const stayed = new Set(kept.filter((_, at) => stay.has(at)));
    const newSet = new Set(newIds);
    oldIds.forEach((id, place) => {
      if (!newSet.has(id)) note({ path: [...path, id], kind: "removed", before: a[place] });
    });
    newIds.forEach((id, place) => {
      const old = oldPlaces.get(id);
      const at = [...path, id];
      if (old === undefined) {
        note({ path: at, kind: "added", after: b[place] });
        return;
      }
      if (!stayed.has(id)) note({ path: at, kind: "moved", before: old, after: place });
      walk(a[old], b[place], at);
    });
  }

  walk(before, after, []);
  return found;
}

/** What a path is made of, for writing a value without what is hidden or ignored in it. */
export type ObjectDiffWriting = Pick<ObjectDiffOptions, "listKey" | "ignore" | "hidden">;

/** Whether a path or one above it is hidden. */
export function isHiddenPath(path: Path, hidden: ObjectDiffOptions["hidden"]): boolean {
  const names = textsOf(path);
  return names.some((_, at) => hidden?.(names.slice(0, at + 1)));
}

/** What the value at a path stands in, from the root on. */
function holdersOf(root: unknown, path: Path, how: ObjectDiffWriting): Set<unknown> {
  const holders = new Set<unknown>();
  let value = root;
  path.forEach((part, at) => {
    holders.add(value);
    const plain = plainValue(value);
    const ids = Array.isArray(plain)
      ? listIds(plain, path.slice(0, at), how.listKey, how.hidden)
      : null;
    const place = ids ? ids.indexOf(part) : -1;
    value = (plain as Record<string | number, unknown> | undefined)?.[place < 0 ? part : place];
  });
  return holders;
}

/** Inside a list or a record it looks like JSON, so that "1" and 1 differ. */
function write(
  value: unknown,
  path: Path,
  how: ObjectDiffWriting,
  open: Set<unknown>,
  nested: boolean,
): string {
  const plain = plainValue(value);
  if (typeof plain === "string") return nested ? JSON.stringify(plain) : plain;
  if (typeof plain === "function") return "function";
  if (isDate(plain)) return Number.isNaN(plain.getTime()) ? "Invalid Date" : plain.toISOString();
  if (typeof plain !== "object" || plain === null) return String(plain);
  // Its holder is written already, or hidden at its own path.
  if (open.has(value) || open.size > DEEPEST) return "…";
  open.add(value);
  const inner = (item: unknown, part: string | number, name = "") => {
    const at = [...path, part];
    if (how.ignore?.(textsOf(at))) return [];
    return [name + (isHiddenPath(at, how.hidden) ? "•••" : write(item, at, how, open, true))];
  };
  let text: string;
  if (Array.isArray(plain)) {
    const ids = listIds(plain, path, how.listKey, how.hidden);
    text = `[${plain.flatMap((item, i) => inner(item, ids?.[i] ?? i)).join(", ")}]`;
  } else {
    const items = Object.entries(plain);
    text = `{${items.flatMap(([key, item]) => inner(item, key, `${JSON.stringify(key)}: `)).join(", ")}}`;
  }
  open.delete(value);
  return text;
}

/** How a text looks to somebody who can't see blanks and marks. */
const looks = (text: string) =>
  text
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .replace(/\s+/g, " ")
    .trim();

/** Signs that can't be seen, and accents that stand alone, by their numbers. */
const spelt = (text: string) =>
  text.replace(/[\p{Cf}\p{M}]|[^\S ]/gu, (sign) =>
    sign.replace(/[\s\S]/g, (unit) => `\\u${unit.charCodeAt(0).toString(16).padStart(4, "0")}`),
  );

/**
 * The new and the old value of an entry as texts, without what is hidden or ignored in them. A text
 * stands in quotes where one would miss its blanks, or take it for the other value.
 */
export function writeEntry(
  { path, before, after }: ObjectDiffEntry,
  roots: { before: unknown; after: unknown },
  how: ObjectDiffWriting,
): { before: string; after: string } {
  const texts = {
    before: write(before, path, how, holdersOf(roots.before, path, how), false),
    after: write(after, path, how, holdersOf(roots.after, path, how), false),
  };
  const alike = looks(texts.before) === looks(texts.after);
  const clear = (value: unknown, text: string) => {
    if (typeof value === "bigint" && alike) return `${text}n`;
    const quoted =
      typeof plainValue(value) === "string" && (alike || /^\s|\s$|\s\s|[\n\r\t]/.test(text))
        ? JSON.stringify(text)
        : text;
    return alike ? spelt(quoted) : quoted;
  };
  return { before: clear(before, texts.before), after: clear(after, texts.after) };
}
