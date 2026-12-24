/*
 * What changed between two texts: lines, and the words in them. Kept free of "use client": a server
 * compares with the same functions as the browser, and sends only the hunks.
 */

/** A piece of a line, for a mark round what changed. All pieces together are the line. */
export interface DiffWord {
  text: string;
  changed: boolean;
}

export interface DiffLine {
  kind: "same" | "added" | "removed";
  /** Without its newline. A carriage return before that stays, since it can be what changed. */
  text: string;
  /** Its number in the first text, from 1. An added line has none. */
  before?: number | undefined;
  /** Its number in the second text. A removed line has none. */
  after?: number | undefined;
  /** The number of the line on the other side that is this one in another form, if there is one. */
  pair?: number | undefined;
  /** Which words changed between it and its pair. Missing when nearly all did: marks are no help then. */
  words?: readonly DiffWord[] | undefined;
  /** Set on a last line that has no newline after it. */
  noNewline?: true | undefined;
}

/** Lines that changed, with some equal ones round them. */
export interface DiffHunk {
  /** The number of its first line in the first text. The line before, if it has none of that text. */
  beforeStart: number;
  /** The same in the second text. */
  afterStart: number;
  lines: readonly DiffLine[];
  /** How many equal lines are left out between the hunk before and this one. */
  hiddenBefore: number;
  /** In a patch, what stands behind the numbers: mostly the function that the lines are in. */
  section?: string | undefined;
}

/** One file of a patch. */
export interface DiffPatchFile {
  /** Its name. For a deleted file the one it had. */
  file: string;
  /** Its name before. `null` for a new file. */
  oldFile: string | null;
  change: "modified" | "added" | "deleted" | "renamed" | "copied";
  hunks: readonly DiffHunk[];
  /** Why there are no hunks. `"merge"` is a patch against several parents, which has another form. */
  reason?: "renamed" | "copied" | "binary" | "mode" | "empty" | "merge" | undefined;
}

export interface DiffLinesOptions {
  /** How many equal lines stand before and after a change. `Infinity` gives all. Default 3. */
  context?: number | undefined;
  /** Whether lines are equal that differ only in spaces, tabs and line ends. Default `false`. */
  ignoreWhitespace?: boolean | undefined;
}

// ---- The shortest edit, by Myers' method in the space of one line of its table.

/** How far apart two texts may be before blocks are compared: its time grows with the square of this. */
const LINES_APART = 5000;
const WORDS_APART = 1000;

/** Two lists that differ from `aStart` to `aEnd` in the one, and from `bStart` to `bEnd` in the other. */
interface Change {
  aStart: number;
  aEnd: number;
  bStart: number;
  bEnd: number;
}

/** Where a shortest way through the table passes its middle, or `undefined` after `most` steps. */
function middleOf(
  a: Int32Array,
  b: Int32Array,
  { aStart, aEnd, bStart, bEnd }: Change,
  [ahead, back]: readonly [Int32Array, Int32Array],
  most: number,
): readonly [number, number] | undefined {
  const [n, m] = [aEnd - aStart, bEnd - bStart];
  const steps = Math.min(Math.ceil((n + m) / 2), most);
  // The diagonal k = x - y is at k + zero. Each holds how far x has come on it.
  const zero = steps + 1;
  ahead.fill(-1, 0, 2 * zero + 1);
  back.fill(-1, 0, 2 * zero + 1);
  ahead[zero + 1] = 0;
  back[zero + 1] = 0;
  const skew = n - m;
  // Diagonals that have left the table at either end.
  const over = [0, 0, 0, 0] as [number, number, number, number];

  for (let d = 0; d <= steps; d += 1) {
    for (const way of [0, 2] as const) {
      const [mine, other] = way === 0 ? [ahead, back] : [back, ahead];
      // Both ways meet on the way forward when the skew is odd, and on the way back when it is even.
      const canMeet = (skew % 2 !== 0) === (way === 0);
      for (let k = -d + over[way]; k <= d - over[(way + 1) as 1 | 3]; k += 2) {
        const at = k + zero;
        const [less, more] = [mine[at - 1] as number, mine[at + 1] as number];
        let x = k === -d || (k !== d && less < more) ? more : less + 1;
        let y = x - k;
        while (
          x < n &&
          y < m &&
          (way === 0 ? a[aStart + x] === b[bStart + y] : a[aEnd - 1 - x] === b[bEnd - 1 - y])
        ) {
          x += 1;
          y += 1;
        }
        mine[at] = x;
        if (x > n) over[(way + 1) as 1 | 3] += 2;
        else if (y > m) over[way] += 2;
        else if (canMeet) {
          const opposite = skew - k + zero;
          const met = opposite >= 0 && opposite <= 2 * zero ? (other[opposite] as number) : -1;
          if (met < 0 || x + met < n) continue;
          return way === 0 ? [aStart + x, bStart + y] : [aEnd - x, bEnd - y];
        }
      }
    }
  }
  return undefined;
}

/** What is there exactly once on both sides, in the same order: enough to hold on to in a long text. */
function anchorsOf(a: Int32Array, b: Int32Array, { aStart, aEnd, bStart, bEnd }: Change) {
  const onceIn = (list: Int32Array, start: number, end: number) => {
    const places = new Map<number, number>();
    for (let i = start; i < end; i += 1) {
      const id = list[i] as number;
      places.set(id, places.has(id) ? -1 : i);
    }
    return places;
  };
  const inB = onceIn(b, bStart, bEnd);
  // The longest run that rises on both sides: each link knows the one before it.
  interface Link {
    x: number;
    y: number;
    last: Link | undefined;
  }
  const ends: Link[] = [];
  for (const [id, x] of onceIn(a, aStart, aEnd)) {
    const y = inB.get(id) ?? -1;
    if (x < 0 || y < 0) continue;
    let [low, high] = [0, ends.length];
    while (low < high) {
      const half = (low + high) >> 1;
      if ((ends[half] as Link).y < y) low = half + 1;
      else high = half;
    }
    ends[low] = { x, y, last: ends[low - 1] };
  }
  const anchors: Link[] = [];
  for (let link = ends.at(-1); link; link = link.last) anchors.push(link);
  return anchors.reverse();
}

/** The changes that make the second list out of the first, in order. */
function changesOf(a: readonly string[], b: readonly string[], apart: number): Change[] {
  const least = Math.min(a.length, b.length);
  let start = 0;
  while (start < least && a[start] === b[start]) start += 1;
  let end = 0;
  while (end < least - start && a.at(-1 - end) === b.at(-1 - end)) end += 1;
  if (start + end === a.length && start + end === b.length) return [];

  // Numbers compare faster. What one side alone has is a change in any case, so the search does without.
  const idsOf = (list: readonly string[]) => list.slice(start, list.length - end);
  const inB = new Set(idsOf(b));
  const ids = new Map<string, number>();
  for (const each of idsOf(a)) if (inB.has(each) && !ids.has(each)) ids.set(each, ids.size);
  const known = (list: readonly string[]) => {
    const places: number[] = [];
    for (let i = start; i < list.length - end; i += 1)
      if (ids.has(list[i] as string)) places.push(i);
    return { places, list: Int32Array.from(places, (i) => ids.get(list[i] as string) as number) };
  };
  const [one, other] = [known(a), known(b)];
  /** The pairs of places that stay. */
  const same: [number, number][] = [];

  const steps = Math.min(Math.ceil((one.list.length + other.list.length) / 2), apart / 2) + 1;
  const room = [new Int32Array(2 * steps + 1), new Int32Array(2 * steps + 1)] as const;
  function compare(part: Change, byBlocks: boolean) {
    let { aStart, aEnd, bStart, bEnd } = part;
    const keep = (x: number, y: number) =>
      same.push([one.places[x] as number, other.places[y] as number]);
    while (aStart < aEnd && bStart < bEnd && one.list[aStart] === other.list[bStart]) {
      keep(aStart, bStart);
      aStart += 1;
      bStart += 1;
    }
    let tail = 0;
    while (
      aStart < aEnd - tail &&
      bStart < bEnd - tail &&
      one.list[aEnd - 1 - tail] === other.list[bEnd - 1 - tail]
    ) {
      tail += 1;
    }
    aEnd -= tail;
    bEnd -= tail;
    if (aStart < aEnd && bStart < bEnd && !byBlocks) {
      const rest = { aStart, aEnd, bStart, bEnd };
      const middle = middleOf(one.list, other.list, rest, room, steps - 1);
      const stops = middle
        ? [{ x: middle[0], y: middle[1] }]
        : anchorsOf(one.list, other.list, rest);
      for (const { x, y } of [...stops, { x: aEnd, y: bEnd }]) {
        if (stops.length > 0) compare({ aStart, aEnd: x, bStart, bEnd: y }, !middle);
        [aStart, bStart] = [x, y];
      }
    }
    for (; tail > 0; tail -= 1) keep(part.aEnd - tail, part.bEnd - tail);
  }
  compare({ aStart: 0, aEnd: one.list.length, bStart: 0, bEnd: other.list.length }, false);

  const changes: Change[] = [];
  let [x, y] = [start, start];
  for (const [nextX, nextY] of [...same, [a.length - end, b.length - end] as const]) {
    if (nextX > x || nextY > y) changes.push({ aStart: x, aEnd: nextX, bStart: y, bEnd: nextY });
    [x, y] = [nextX + 1, nextY + 1];
  }
  return changes;
}

// ---- Words.

/** Languages that write without spaces: each sign counts as a word. */
const noSpaces = "\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}";
/** A word, a run of spaces, or one sign, which may be put together from several. */
const wordPattern = new RegExp(
  `(?:(?![${noSpaces}])[\\p{L}\\p{N}_]\\p{M}*)+|\\s+|\\p{RI}{2}|[^\\s](?:[\\p{M}\\p{EMod}]|\\u200d[^\\s])*`,
  "gu",
);
const wordsOf = (text: string): string[] => text.match(wordPattern) ?? [];
const isSpace = (text: string) => !/\S/.test(text);

/** The words of one side as pieces, from the places that changed. */
function piecesOf(words: readonly string[], changes: readonly (readonly [number, number])[]) {
  const pieces: { text: string; changed: boolean }[] = [];
  const add = (start: number, end: number, changed: boolean) => {
    const text = words.slice(start, end).join("");
    if (!text) return;
    const last = pieces.at(-1);
    const before = pieces.at(-2);
    if (last?.changed === changed) last.text += text;
    // One mark over "24 May", not two with a gap.
    else if (changed && last && before?.changed && isSpace(last.text)) {
      pieces.pop();
      before.text += last.text + text;
    } else pieces.push({ text, changed });
  };
  let at = 0;
  for (const [start, end] of changes) {
    add(at, start, false);
    add(start, end, true);
    at = end;
  }
  add(at, words.length, false);
  return pieces;
}

const inkOf = (text: string) => text.replace(/\s+/g, "").length;

/**
 * Compares two versions of one line or paragraph word by word. `share` is how much of both changed,
 * from 0 to 1, spaces left out: from 0.6 on `diffLines` marks no words, since nearly all of them would be.
 */
export function diffWords(
  before: string,
  after: string,
): { before: DiffWord[]; after: DiffWord[]; share: number } {
  const [one, other] = [wordsOf(before), wordsOf(after)];
  const changes = changesOf(one, other, WORDS_APART);
  const ink = inkOf(before) + inkOf(after);
  const changed = changes.reduce(
    (sum, { aStart, aEnd, bStart, bEnd }) =>
      sum + inkOf(one.slice(aStart, aEnd).join("")) + inkOf(other.slice(bStart, bEnd).join("")),
    0,
  );
  return {
    before: piecesOf(
      one,
      changes.map(({ aStart, aEnd }) => [aStart, aEnd]),
    ),
    after: piecesOf(
      other,
      changes.map(({ bStart, bEnd }) => [bStart, bEnd]),
    ),
    share: ink ? changed / ink : 0,
  };
}

// ---- Lines that belong together.

/** What two lines have to share, from 0 to 1, to be two versions of one. */
const ALIKE = 0.4;
/** Beyond this, words cost more time than they are worth: a script in one line, say. */
const LONG_LINE = 2000;

function inkCounts(text: string) {
  const counts = new Map<string, number>();
  const words = text.length > LONG_LINE ? [] : wordsOf(text).filter((word) => !isSpace(word));
  for (const word of words) counts.set(word, (counts.get(word) ?? 0) + word.length);
  return { counts, ink: words.reduce((sum, word) => sum + word.length, 0) };
}

/** How much two lines share, whatever its order. */
function likeness(a: ReturnType<typeof inkCounts>, b: ReturnType<typeof inkCounts>): number {
  let shared = 0;
  for (const [word, ink] of a.counts) shared += Math.min(ink, b.counts.get(word) ?? 0);
  return a.ink + b.ink > 0 ? (2 * shared) / (a.ink + b.ink) : 0;
}

/** The pairs among removed and added lines that make the most of what they share, in order. */
function pairsOf(removed: readonly string[], added: readonly string[]): [number, number][] {
  const [olds, news] = [removed.map(inkCounts), added.map(inkCounts)];
  const like = (i: number, j: number) => {
    const share = likeness(olds[i] as never, news[j] as never);
    return share >= ALIKE ? share : 0;
  };
  const pairs: [number, number][] = [];
  if (olds.length * news.length > 2500) {
    // A long block: each line looks only a little way ahead.
    let next = 0;
    for (let i = 0; i < olds.length; i += 1) {
      let best = { share: 0, j: -1 };
      for (let j = next; j < Math.min(next + 8, news.length); j += 1) {
        const share = like(i, j);
        if (share > best.share) best = { share, j };
      }
      if (best.j < 0) continue;
      pairs.push([i, best.j]);
      next = best.j + 1;
    }
    return pairs;
  }
  const width = news.length + 1;
  const best = new Float64Array((olds.length + 1) * width);
  const shares = new Float64Array(best.length);
  const at = (i: number, j: number) => best[i * width + j] as number;
  for (let i = olds.length - 1; i >= 0; i -= 1) {
    for (let j = news.length - 1; j >= 0; j -= 1) {
      const share = like(i, j);
      shares[i * width + j] = share;
      const paired = share && share + at(i + 1, j + 1);
      best[i * width + j] = Math.max(paired, at(i + 1, j), at(i, j + 1));
    }
  }
  for (let [i, j] = [0, 0]; i < olds.length && j < news.length; ) {
    const share = shares[i * width + j] as number;
    if (share && at(i, j) === share + at(i + 1, j + 1)) {
      pairs.push([i, j]);
      i += 1;
      j += 1;
    } else if (at(i, j) === at(i + 1, j)) i += 1;
    else j += 1;
  }
  return pairs;
}

/** Tells the removed and added lines of each change which belong together, and marks their words. */
function pairUp(lines: readonly DiffLine[]) {
  let block: DiffLine[] = [];
  const finish = () => {
    const removed = block.filter(({ kind }) => kind === "removed");
    const added = block.filter(({ kind }) => kind === "added");
    block = [];
    const texts = [removed, added].map((side) => side.map(({ text }) => text)) as [
      string[],
      string[],
    ];
    for (const [i, j] of pairsOf(...texts)) {
      const [one, other] = [removed[i] as DiffLine, added[j] as DiffLine];
      one.pair = other.after as number;
      other.pair = one.before as number;
      const { before, after, share } = diffWords(one.text, other.text);
      // The same words, but for a newline at the end, have nothing to mark.
      if (share > 0.6 || one.text === other.text) continue;
      one.words = before;
      other.words = after;
    }
  };
  for (const line of lines) {
    if (line.kind === "same") finish();
    else block.push(line);
  }
  finish();
}

// ---- Two texts.

/** The lines of a text. A newline at its end begins no other line. */
function linesOf(text: string): string[] {
  const lines = text.split("\n");
  if (lines.at(-1) === "") lines.pop();
  return lines;
}

/** How bad it looks to cut a text before a line, so that a whole function counts as new and not its half. */
function cutCost(lines: readonly string[], at: number): number {
  const line = lines[at];
  if (line === undefined || isSpace(line)) return 0;
  const indent = (/^\s*/.exec(line) as RegExpExecArray)[0].length;
  const isAfterSpace = at === 0 || isSpace(lines[at - 1] as string);
  return 2 * indent + (isAfterSpace ? 0 : 1) + (/^\s*(?:[\])}]|<\/|end\b)/.test(line) ? 3 : 0);
}

/**
 * Lines that only came or only went can often be cut in several ways: "}, blank, function b {" is as
 * right as "function b {, }, blank". Moves each to the place where it reads best.
 */
function slide(
  changes: readonly Change[],
  a: { keys: readonly string[]; lines: readonly string[] },
  b: { keys: readonly string[]; lines: readonly string[] },
) {
  changes.forEach((change, i) => {
    const isAdded = change.aStart === change.aEnd;
    if (!isAdded && change.bStart !== change.bEnd) return;
    const { keys, lines } = isAdded ? b : a;
    let [start, end] = isAdded ? [change.bStart, change.bEnd] : [change.aStart, change.aEnd];
    const first = start;
    const last = changes[i - 1];
    const next = changes[i + 1];
    // An equal line stays between two changes, or they would be one.
    const floor = last ? (isAdded ? last.bEnd : last.aEnd) + 1 : 0;
    const ceiling = next ? (isAdded ? next.bStart : next.aStart) - 1 : keys.length;
    while (start > floor && keys[start - 1] === keys[end - 1]) {
      start -= 1;
      end -= 1;
    }
    let best = { start, cost: cutCost(lines, start) + cutCost(lines, end) };
    while (end < ceiling && keys[start] === keys[end]) {
      start += 1;
      end += 1;
      const cost = cutCost(lines, start) + cutCost(lines, end);
      if (cost <= best.cost) best = { start, cost };
    }
    const by = best.start - first;
    change.aStart += by;
    change.aEnd += by;
    change.bStart += by;
    change.bEnd += by;
  });
}

/**
 * Compares two texts line by line, and gives what changed with some equal lines round it, numbered as
 * in the texts. It finds the shortest edit. Two texts that are thousands of lines apart are compared by
 * whole blocks between the lines that are there once, so that the page doesn't freeze.
 */
export function diffLines(
  before: string,
  after: string,
  { context = 3, ignoreWhitespace = false }: DiffLinesOptions = {},
): DiffHunk[] {
  if (before === after) return [];
  const side = (text: string) => {
    const lines = linesOf(text);
    const isOpen = text !== "" && !text.endsWith("\n");
    const keys = ignoreWhitespace ? lines.map((line) => line.replace(/\s+/g, "")) : [...lines];
    // A newline that is missing makes it another line. No other line can hold one.
    if (isOpen && !ignoreWhitespace) keys[keys.length - 1] += "\n";
    return { lines, keys, openAt: isOpen ? lines.length - 1 : -1 };
  };
  const [a, b] = [side(before), side(after)];
  const changes = changesOf(a.keys, b.keys, LINES_APART);
  slide(changes, a, b);

  const line = (kind: DiffLine["kind"], i: number, j: number): DiffLine => ({
    kind,
    text: (kind === "removed" ? a.lines[i] : b.lines[j]) as string,
    ...(kind !== "added" && { before: i + 1 }),
    ...(kind !== "removed" && { after: j + 1 }),
    ...((kind === "removed" ? i === a.openAt : j === b.openAt) && { noNewline: true as const }),
  });
  const room = Math.max(0, context);
  const hunks: DiffHunk[] = [];
  /** What the last hunk ended before, in the first text. */
  let shown = 0;
  for (let from = 0; from < changes.length; ) {
    const { aStart, bStart } = changes[from] as Change;
    const lead = Math.min(room, aStart - shown);
    let [i, j] = [aStart - lead, bStart - lead];
    const lines: DiffLine[] = [];
    const [firstA, firstB] = [i, j];
    const hiddenBefore = i - shown;
    const goOn = (end: number) => {
      for (; i < end; i += 1, j += 1) lines.push(line("same", i, j));
    };
    let to = from;
    for (; to < changes.length; to += 1) {
      const change = changes[to] as Change;
      if (to > from && change.aStart - i > 2 * room) break;
      goOn(change.aStart);
      for (; i < change.aEnd; i += 1) lines.push(line("removed", i, j));
      for (; j < change.bEnd; j += 1) lines.push(line("added", i, j));
    }
    goOn(Math.min(a.lines.length, i + room));
    shown = i;
    from = to;
    pairUp(lines);
    hunks.push({
      beforeStart: i > firstA ? firstA + 1 : firstA,
      afterStart: j > firstB ? firstB + 1 : firstB,
      lines,
      hiddenBefore,
    });
  }
  return hunks;
}

// ---- Patches.

/** "caf\303\251.txt" in quotes: version control writes the bytes of what isn't plain. */
function unquote(name: string): string {
  if (!/^".*"$/.test(name)) return name;
  const signs: Record<string, string> = { n: "\n", t: "\t", r: "\r" };
  const bytes: number[] = [];
  for (const [part, octal, sign] of name.slice(1, -1).matchAll(/\\([0-7]{3})|\\([\s\S])|[^\\]+/g)) {
    if (octal) bytes.push(Number.parseInt(octal, 8));
    else bytes.push(...new TextEncoder().encode(sign ? (signs[sign] ?? sign) : part));
  }
  return new TextDecoder().decode(Uint8Array.from(bytes));
}

/** The two names behind "diff --git ", which has no sign between them that a name can't have. */
function namesOfHead(text: string): [string, string] {
  const quoted = /^("(?:\\.|[^"\\])*"|\S+) ("(?:\\.|[^"\\])*"|\S+)$/.exec(text);
  const twice = /^(?:\w\/)?(.+) (?:\w\/)?\1$/.exec(text);
  const [one, other] = quoted ? [quoted[1], quoted[2]] : [twice?.[1], twice?.[1]];
  return [unquote(one ?? text), unquote(other ?? text)];
}

/**
 * Takes "a/" and "b/" away, which version control puts before the names. Another folder stays, and so
 * does one called "a" on both sides: the two marks are never the same.
 */
function plainNames(one: string, other: string): [string, string] {
  const marks = /^[abciwo]\//;
  const isNone = (name: string) => name === "/dev/null";
  const isMarked =
    one[0] !== other[0] && [one, other].every((name) => isNone(name) || marks.test(name));
  const plain = (name: string) => (isMarked && !isNone(name) ? name.slice(2) : name);
  return [plain(one), plain(other)];
}

/**
 * Reads a patch in the unified form, as `git diff` and `diff -u` print it, into its files, with hunks in
 * the shape of `diffLines`. What stands round it, such as the message of a commit, is passed over. A
 * file without lines, such as a picture, is there too, and says why it has none.
 */
export function parsePatch(text: string): DiffPatchFile[] {
  const isCrlf = /^@@ .*\r$/m.test(text);
  const all = text.split("\n").map((line) => (isCrlf ? line.replace(/\r$/, "") : line));
  const files: DiffPatchFile[] = [];

  interface Draft {
    names: [string, string];
    change: DiffPatchFile["change"];
    reason?: DiffPatchFile["reason"] | undefined;
    hunks: DiffHunk[];
    /** The line of the first text that comes after the last hunk, from 1. */
    next: number;
  }
  let draft: Draft | undefined;
  const begin = (names: [string, string]): Draft => {
    finish();
    draft = { names, change: "modified", hunks: [], next: 1 };
    return draft;
  };
  function finish() {
    if (!draft) return;
    const { names, change, reason, hunks } = draft;
    const [one, other] = plainNames(...names);
    const moved = change === "renamed" || change === "copied" ? change : undefined;
    files.push({
      file: change === "deleted" ? one : other,
      oldFile: change === "added" ? null : one,
      change,
      hunks,
      ...(hunks.length === 0 && { reason: reason ?? moved ?? "empty" }),
    });
    draft = undefined;
  }

  for (let at = 0; at < all.length; at += 1) {
    const line = all[at] as string;
    const head = /^diff --(git|cc|combined) (.+)$/.exec(line);
    if (head) {
      const isMerge = head[1] !== "git";
      const name = unquote(head[2] as string);
      const next = begin(isMerge ? [name, name] : namesOfHead(head[2] as string));
      if (isMerge) next.reason = "merge";
      continue;
    }
    const under = /^\+\+\+ ([^\t]+)/.exec(all[at + 1] ?? "");
    const above = under && /^--- ([^\t]+)/.exec(line);
    if (above) {
      const names: [string, string] = [unquote(above[1] as string), unquote(under[1] as string)];
      const own =
        draft && draft.hunks.length === 0 && draft.reason !== "merge" ? draft : begin(names);
      const [isNew, isGone] = names.map((name) => name === "/dev/null");
      if (isNew) own.change = "added";
      if (isGone) own.change = "deleted";
      // The names of a rename have no marks before them, and are known already.
      if (own.change !== "renamed" && own.change !== "copied") own.names = names;
      at += 1;
      continue;
    }
    if (!draft) continue;
    const [, what = "", name = ""] =
      // Behind the lines of a file may stand the message of the next commit.
      (draft.hunks.length === 0 &&
        /^(new file|deleted file|old|rename from|rename to|copy from|copy to|Binary files|GIT binary patch)(?: mode \d+| (.+))?/.exec(
          line,
        )) ||
      [];
    if (what === "new file") draft.change = "added";
    else if (what === "deleted file") draft.change = "deleted";
    else if (what === "old") draft.reason = "mode";
    else if (/binary/i.test(what)) draft.reason = "binary";
    else if (/ from$/.test(what)) {
      draft.change = what === "rename from" ? "renamed" : "copied";
      // Another name says more than other rights.
      if (draft.reason === "mode") draft.reason = undefined;
      draft.names[0] = `a/${unquote(name)}`;
    } else if (/ to$/.test(what)) draft.names[1] = `b/${unquote(name)}`;

    const numbers = /^@@ -(\d+)(?:,(\d+))? \+(\d+)(?:,(\d+))? @@ ?(.*)$/.exec(line);
    if (!numbers || draft.reason === "merge") continue;
    const [beforeStart, afterStart] = [Number(numbers[1]), Number(numbers[3])];
    let [olds, news] = [Number(numbers[2] ?? 1), Number(numbers[4] ?? 1)];
    // Of a side that has no line here, the number is that of the line before.
    let [i, j] = [beforeStart + (olds ? 0 : 1), afterStart + (news ? 0 : 1)];
    const hiddenBefore = Math.max(0, i - draft.next);
    const lines: DiffLine[] = [];
    // By their number: a removed "-- note" looks like the head of a file.
    for (; olds > 0 || news > 0 || all[at + 1]?.startsWith("\\"); at += 1) {
      const each = all[at + 1];
      const sign = each?.[0];
      const isEnd = each === undefined || (each === "" && at + 2 === all.length);
      if (isEnd || !/^[ +\-\\]?$/.test(sign ?? "")) break;
      const last = lines.at(-1);
      if (sign === "\\") {
        if (last) last.noNewline = true;
      } else if (sign === "+") {
        lines.push({ kind: "added", text: each.slice(1), after: j++ });
        news -= 1;
      } else if (sign === "-") {
        lines.push({ kind: "removed", text: each.slice(1), before: i++ });
        olds -= 1;
      } else {
        // Some programs cut the space of an empty line.
        lines.push({ kind: "same", text: each.slice(1), before: i++, after: j++ });
        olds -= 1;
        news -= 1;
      }
    }
    draft.next = i;
    pairUp(lines);
    const section = numbers[5]?.trim();
    draft.hunks.push({
      beforeStart,
      afterStart,
      lines,
      hiddenBefore,
      ...(section && { section }),
    });
  }
  finish();
  return files;
}
