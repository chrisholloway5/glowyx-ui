/**
 * What a Key Value Editor does with its rows: it reads a pasted .env file or a block of HTTP headers,
 * puts the pairs among those that are there, and looks for names that are wrong.
 * Kept free of "use client" so any module can import it.
 */

/** A row. `key` is the name of the value, as in "PORT". */
export interface PairRow {
  id: string;
  key: string;
  value: string;
  secret?: boolean | undefined;
  locked?: boolean | undefined;
  off?: boolean | undefined;
}

export interface ParsedPairs {
  /**
   * In the order they were written. A name that is written twice counts once, with its last value, unless
   * names may repeat.
   */
  pairs: { key: string; value: string }[];
  /** How many lines hold something that isn't a pair. Comments and empty lines aren't among them. */
  skipped: number;
}

/** Whether two names are the same one. For headers, capitals make no difference. */
export const nameKey = (name: string, isHeader: boolean) =>
  isHeader ? name.trim().toLowerCase() : name.trim();

function collect(isHeader: boolean, repeats: boolean) {
  const pairs = new Map<string, { key: string; value: string }>();
  let skipped = 0;
  return {
    add: (key: string, value: string) => {
      const id = repeats ? `${pairs.size}` : nameKey(key, isHeader);
      pairs.set(id, { key: pairs.get(id)?.key ?? key, value });
    },
    skip: () => {
      skipped += 1;
    },
    done: (): ParsedPairs => ({ pairs: [...pairs.values()], skipped }),
  };
}

const escapes: Record<string, string> = { n: "\n", r: "\r" };

/** What a quoted value stands for. Only in double quotes a backslash means something. */
function unquote(text: string): string {
  const inside = text.slice(1, -1);
  if (text[0] !== '"') return inside;
  return inside.replace(/\\([nr"\\$])/g, (_, letter: string) => escapes[letter] ?? letter);
}

/** The name with an "=" behind it, and "export" before it as in a shell. An address isn't a name. */
const start = /[ \t]*(?:export[ \t]+)?((?!\w+:\/\/)[^\s=#'"`]+)[ \t]*=/y;
/** A value in quotes, over several lines too, with nothing but a comment behind it. */
const quoted = /[ \t]*("(?:\\[\s\S]|[^"\\])*"|'[^']*'|`[^`]*`)[ \t]*(?:#.*)?(?=\n|$)/y;
const restOfLine = /.*/y;

function match(pattern: RegExp, text: string, at: number) {
  pattern.lastIndex = at;
  return pattern.exec(text);
}

/** A .env file. A "#" begins a comment only behind a space, so that a password with one stays whole. */
export function parseEnv(source: string, repeats = false): ParsedPairs {
  const text = source.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const found = collect(false, repeats);
  let at = 0;
  while (at < text.length) {
    const name = match(start, text, at);
    let next: number;
    if (name) {
      const from = at + name[0].length;
      const inQuotes = match(quoted, text, from);
      const line = match(restOfLine, text, from)?.[0] ?? "";
      const value = inQuotes ? unquote(inQuotes[1] ?? "") : line.replace(/\s#.*$/, "").trim();
      found.add(name[1] ?? "", value);
      next = from + (inQuotes?.[0] ?? line).length;
    } else {
      const line = match(restOfLine, text, at)?.[0] ?? "";
      if (/^\s*[^\s#]/.test(line)) found.skip();
      next = at + line.length;
    }
    at = next + 1;
  }
  return found.done();
}

/** The characters that HTTP allows in a name, and a colon that isn't the one of an address. */
const header = /^\s*([\w!#$%&'*+.^`|~-]+)[ \t]*:(?!\/\/)(.*)$/;

/**
 * Headers as a browser's tools copy them. A line that begins with a space goes on with the one above,
 * unless it is a header itself: a block that was copied out of a file may stand further in as a whole.
 */
export function parseHeaders(source: string, repeats = false): ParsedPairs {
  const found = collect(true, repeats);
  const lines: string[] = [];
  for (const line of source.replace(/\r\n?/g, "\n").split("\n")) {
    if (lines.length > 0 && /^[ \t]+\S/.test(line) && !header.test(line)) {
      lines.push(`${lines.pop()} ${line.trim()}`);
    } else {
      lines.push(line);
    }
  }
  for (const line of lines) {
    const [, key, value = ""] = header.exec(line) ?? [];
    if (key) found.add(key, value.trim());
    else if (line.trim()) found.skip();
  }
  return found.done();
}

/** Neither a name nor a value, so there is nothing to send. */
export const isEmptyPair = ({ key, value, locked }: PairRow) =>
  key.trim() === "" && value === "" && !locked;

interface MergeOptions {
  isHeader: boolean;
  /** Whether a name may be there more than once: every pair is a new row then. */
  repeats?: boolean | undefined;
  /** How many rows may come. */
  room: number;
  /** The id of the row they are pasted into, if that is an empty one: the first new row takes its place. */
  empty: string | undefined;
  newId: () => string;
}

export interface MergedPairs {
  rows: PairRow[];
  /** The ids of the new rows. */
  added: Set<string>;
  /** Those that have another value now, as they were before. */
  changed: PairRow[];
  /** How many had no room. */
  over: number;
}

/** Puts pasted pairs behind the first `at` rows. One whose name is there already gives that row its value. */
export function mergePairs(
  rows: readonly PairRow[],
  at: number,
  pairs: ParsedPairs["pairs"],
  { isHeader, repeats = false, room, empty, newId }: MergeOptions,
): MergedPairs {
  const places = new Map<string, number>();
  rows.forEach(({ key, off }, place) => {
    const id = nameKey(key, isHeader);
    if (repeats || !id) return;
    // The one in use goes before one that is switched off, or both would be in use afterwards.
    const known = rows[places.get(id) ?? -1];
    if (!known || (known.off && !off)) places.set(id, place);
  });
  const next = [...rows];
  const fresh: PairRow[] = [];
  const changed: PairRow[] = [];
  let over = 0;
  for (const { key, value } of pairs) {
    const place = places.get(nameKey(key, isHeader)) ?? -1;
    const old = rows[place];
    if (old) {
      if (old.value === value && !old.locked && !old.off) continue;
      changed.push(old);
      // One that was switched off is wanted again.
      next[place] = { ...old, value, locked: false, ...(old.off && { off: false }) };
    } else if (fresh.length < room) {
      fresh.push({ id: (fresh.length === 0 ? empty : undefined) ?? newId(), key, value });
    } else {
      over += 1;
    }
  }
  const isReplaced = fresh.length > 0 && next[at]?.id === empty;
  next.splice(at, isReplaced ? 1 : 0, ...fresh);
  return { rows: next, added: new Set(fresh.map(({ id }) => id)), changed, over };
}

interface CheckOptions {
  isHeader: boolean;
  /** Whether a name may be there more than once. */
  repeats?: boolean | undefined;
  /** The row somebody is writing in: it is looked at when they are done. */
  skip?: string | null | undefined;
  /** Your own rule, which says why a name can't be used. */
  validateKey?: ((key: string, pairs: readonly PairRow[]) => string | null | undefined) | undefined;
  missing: string;
  twice: (key: string) => string;
}

/** What is wrong with the names, by the ids of the rows. One that is switched off can wait. */
export function wrongNames(
  rows: readonly PairRow[],
  { isHeader, repeats = false, skip, validateKey, missing, twice }: CheckOptions,
): Map<string, string> {
  const looked = rows.filter((row) => row.id !== skip && !row.off && !isEmptyPair(row));
  const counts = new Map<string, number>();
  for (const { key } of looked) {
    const id = nameKey(key, isHeader);
    counts.set(id, (counts.get(id) ?? 0) + 1);
  }
  const wrong = new Map<string, string>();
  for (const { id, key } of looked) {
    const name = key.trim();
    let message: string | null | undefined;
    if (name === "") message = missing;
    else if (!repeats && (counts.get(nameKey(key, isHeader)) ?? 0) > 1) message = twice(name);
    else message = validateKey?.(name, rows);
    if (message) wrong.set(id, message);
  }
  return wrong;
}
