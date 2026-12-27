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
  /** Also lists what is the same. */
  same?: boolean | undefined;
  /** Runs where a value holds itself, which is not followed. */
  onCircle?: ((path: (string | number)[]) => void) | undefined;
}

/** A Map and a Set as what they hold; other things as they are. */
export function plainValue(value: unknown): unknown {
  if (value instanceof Map) return Object.fromEntries(value);
  if (value instanceof Set) return [...value];
  if (value instanceof RegExp || value instanceof URL) return String(value);
  return value;
}

/** The ids of a list's items, or `null` when they can't be told apart by the key. */
export function listIds(
  list: readonly unknown[],
  path: readonly (string | number)[],
  listKey: ObjectDiffOptions["listKey"],
): (string | number)[] | null {
  const key = typeof listKey === "function" ? listKey(path.map(String)) : listKey;
  if (!key) return null;
  const ids: (string | number)[] = [];
  for (const item of list) {
    const id = (item as Record<string, unknown> | null | undefined)?.[key];
    if (typeof id !== "string" && typeof id !== "number") return null;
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

const isDate = (value: unknown): value is Date => value instanceof Date;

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
  { listKey, ignore, same = false, onCircle }: ObjectDiffOptions = {},
): ObjectDiffEntry[] {
  const found: ObjectDiffEntry[] = [];
  const openBefore = new Set<unknown>();
  const openAfter = new Set<unknown>();
  const skipped = (path: (string | number)[]) => ignore?.(path.map(String)) ?? false;

  const note = (entry: ObjectDiffEntry) => {
    if (!entry.path.length || !skipped(entry.path)) found.push(entry);
  };

  function walk(rawBefore: unknown, rawAfter: unknown, path: (string | number)[]): void {
    if (path.length && skipped(path)) return;
    const a = plainValue(rawBefore);
    const b = plainValue(rawAfter);
    const kind = kindOf(a);
    if (kind !== kindOf(b) || kind === "leaf") {
      if (!sameLeaf(a, b)) found.push({ path, kind: "changed", before: a, after: b });
      else if (same) found.push({ path, kind: "same", before: a, after: b });
      return;
    }
    if (openBefore.has(rawBefore) || openAfter.has(rawAfter)) {
      onCircle?.(path);
      return;
    }
    openBefore.add(rawBefore);
    openAfter.add(rawAfter);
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
    const oldIds = listIds(a, path, listKey);
    const newIds = oldIds && listIds(b, path, listKey);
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
