import { type DiffHunk, type DiffLine, type DiffWord, diffLines } from "./diff-lines.js";
import type { CodeToken, CodeTokenKind } from "./highlight-code.js";

/*
 * What Diff Viewer draws, worked out from lines: which are hidden, which stand side by side, and which
 * pieces of a line have a colour and a mark. Kept free of "use client", as it only counts.
 */

/** How the lines of a text end. A text of one line without an end has none. */
export type LineEnds = "CRLF" | "LF" | "mixed" | undefined;

function lineEndsOf(text: string): LineEnds {
  const all = text.split("\n").length - 1;
  const long = text.split("\r\n").length - 1;
  if (all === 0) return undefined;
  return long === 0 ? "LF" : long === all ? "CRLF" : "mixed";
}

export interface Comparison {
  /** Every line of both texts. Empty when nothing changed that can be shown. */
  lines: readonly DiffLine[];
  /** Set when the lines end in another way than before. */
  ends?: readonly [LineEnds, LineEnds] | undefined;
  /** Set when the texts differ only in spaces, and those were not asked for. */
  onlySpaces: boolean;
}

/**
 * Compares two texts. Another kind of line end is told by itself: taken as part of each line, it would
 * mark all of them and hide what changed.
 */
export function compareTexts(before: string, after: string, ignoreWhitespace: boolean): Comparison {
  const ends = [lineEndsOf(before), lineEndsOf(after)] as const;
  const [old, now] = [before, after].map((text) => text.replaceAll("\r\n", "\n")) as [
    string,
    string,
  ];
  const context = Number.POSITIVE_INFINITY;
  const lines = diffLines(old, now, { context, ignoreWhitespace }).flatMap((hunk) => hunk.lines);
  return {
    lines,
    ends: ends[0] && ends[1] && ends[0] !== ends[1] ? ends : undefined,
    onlySpaces: lines.length === 0 && old !== now,
  };
}

export interface LineBlock {
  type: "lines";
  lines: readonly DiffLine[];
}

export interface GapBlock {
  type: "gap";
  /** Known by this while it gets smaller. */
  id: number;
  /** How many lines are still hidden. */
  count: number;
  /** The first and the last of them. A patch doesn't hold them. */
  first?: DiffLine | undefined;
  last?: DiffLine | undefined;
  /** What a patch says about the lines that follow: mostly the function that they are in. */
  section?: string | undefined;
}

export type DiffBlock = LineBlock | GapBlock;

/** How many lines were opened at the top and at the bottom of each gap. */
export type OpenedLines = Readonly<Record<number, readonly [top: number, bottom: number]>>;

/**
 * Hides the lines that are further than `context` from a change, or from a line that `isKept`. One line
 * alone is shown: the row that says it is hidden would take as much room.
 */
export function foldLines(
  lines: readonly DiffLine[],
  context: number,
  opened: OpenedLines = {},
  isKept: (line: DiffLine) => boolean = () => false,
): DiffBlock[] {
  const blocks: DiffBlock[] = [];
  /** The lines that go on where the last ones ended. */
  let run: DiffLine[] | undefined;
  const show = (from: number, to: number) => {
    if (from >= to) return;
    if (!run) {
      run = [];
      blocks.push({ type: "lines", lines: run });
    }
    for (let i = from; i < to; i += 1) run.push(lines[i] as DiffLine);
  };
  /** The lines between two that matter, both of which are shown. */
  const between = (from: number, to: number) => {
    const start = from === 0 ? 0 : Math.min(to, from + context);
    const end = to === lines.length ? to : Math.max(start, to - context);
    const [top, bottom] = opened[start] ?? [0, 0];
    const [first, after] = [start + top, end - bottom];
    if (after - first < 2) {
      show(from, to);
      return;
    }
    show(from, first);
    run = undefined;
    blocks.push({
      type: "gap",
      id: start,
      count: after - first,
      first: lines[first],
      last: lines[after - 1],
    });
    show(after, to);
  };
  let from = 0;
  lines.forEach((line, i) => {
    if (line.kind === "same" && !isKept(line)) return;
    between(from, i);
    show(i, i + 1);
    from = i + 1;
  });
  between(from, lines.length);
  return blocks;
}

/** The hunks of a patch, and how much stands between them. */
export function blocksOfHunks(hunks: readonly DiffHunk[]): DiffBlock[] {
  return hunks.flatMap(({ hiddenBefore, section, lines }, id): DiffBlock[] => [
    ...(hiddenBefore > 0 || section
      ? [{ type: "gap" as const, id, count: hiddenBefore, section }]
      : []),
    { type: "lines", lines },
  ]);
}

export type SplitRow = readonly [before: DiffLine | undefined, after: DiffLine | undefined];

/** The same lines side by side. Two versions of a line share a row, others fill the rows between. */
export function splitRows(lines: readonly DiffLine[]): SplitRow[] {
  const rows: SplitRow[] = [];
  let [removed, added]: [DiffLine[], DiffLine[]] = [[], []];
  const fill = (olds: readonly DiffLine[], news: readonly DiffLine[]) => {
    for (let i = 0; i < Math.max(olds.length, news.length); i += 1) rows.push([olds[i], news[i]]);
  };
  const finish = () => {
    let next = 0;
    let waiting: DiffLine[] = [];
    for (const line of removed) {
      const pair = line.pair === undefined ? -1 : added.findIndex((it) => it.after === line.pair);
      if (pair < next) {
        waiting.push(line);
        continue;
      }
      fill(waiting, added.slice(next, pair));
      rows.push([line, added[pair]]);
      waiting = [];
      next = pair + 1;
    }
    fill(waiting, added.slice(next));
    [removed, added] = [[], []];
  };
  for (const line of lines) {
    if (line.kind === "removed") removed.push(line);
    else if (line.kind === "added") added.push(line);
    else {
      finish();
      rows.push([line, line]);
    }
  }
  finish();
  return rows;
}

/** A piece of a line with one look. */
export interface DiffPiece {
  text: string;
  kind: CodeTokenKind;
  changed: boolean;
}

/** Cuts a line wherever its colour or its mark changes. */
export function piecesOfLine(
  text: string,
  tokens: readonly CodeToken[] | undefined,
  words: readonly DiffWord[] | undefined,
): DiffPiece[] {
  const isWhole = (parts: readonly { text: string }[]) =>
    parts.reduce((sum, part) => sum + part.text.length, 0) === text.length;
  // A highlighter of somebody's own may lose a character. Then the text is worth more than its colours.
  const colors =
    tokens && isWhole(tokens) ? tokens : [{ text, kind: "plain" as const } satisfies CodeToken];
  const marks = words && isWhole(words) ? words : [{ text, changed: false }];
  const pieces: DiffPiece[] = [];
  let [color, mark, atColor, atMark, at] = [0, 0, 0, 0, 0];
  while (at < text.length) {
    const [token, word] = [colors[color], marks[mark]];
    if (!token || !word) break;
    const colorEnd = atColor + token.text.length;
    const markEnd = atMark + word.text.length;
    const end = Math.min(colorEnd, markEnd);
    const last = pieces.at(-1);
    // One mark over all that changed, whatever colours it had.
    if (last?.changed && word.changed) last.text += text.slice(at, end);
    else if (end > at) {
      pieces.push({ text: text.slice(at, end), kind: token.kind, changed: word.changed });
    }
    at = end;
    if (colorEnd === end) [color, atColor] = [color + 1, end];
    if (markEnd === end) [mark, atMark] = [mark + 1, end];
  }
  return pieces;
}

/** The colours of lines, by their numbers in either text. */
export interface LineColors {
  before: ReadonlyMap<number, readonly CodeToken[]>;
  after: ReadonlyMap<number, readonly CodeToken[]>;
}

/** Colours each side as a text of its own, since a comment may begin many lines above. */
export function colorLines(
  parts: readonly (readonly DiffLine[])[],
  highlight: (code: string) => unknown,
): LineColors {
  const colors = { before: new Map(), after: new Map() };
  for (const lines of parts) {
    for (const side of ["before", "after"] as const) {
      const own = lines.filter((line) => line[side] !== undefined);
      const drawn = highlight(own.map((line) => line.text).join("\n"));
      if (!Array.isArray(drawn)) continue;
      own.forEach((line, i) => {
        if (Array.isArray(drawn[i])) colors[side].set(line[side] as number, drawn[i]);
      });
    }
  }
  return colors;
}

/** A run of words in one paragraph. */
export interface ProsePiece {
  kind: DiffLine["kind"];
  text: string;
}

const wordPattern =
  /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}]\p{M}*|[\p{L}\p{N}_][\p{L}\p{N}\p{M}_'’]*|\s+|\S\p{M}*/gu;

/** Two versions of a paragraph as one, with what went before what came. */
function mergeWords(before: string, after: string): ProsePiece[] {
  // A word to a line: what finds the shortest edit of lines finds that of words too.
  const asLines = (text: string) => (text.match(wordPattern) ?? []).map((word) => `${word}\n`);
  const words = diffLines(asLines(before).join(""), asLines(after).join(""), {
    context: Number.POSITIVE_INFINITY,
  }).flatMap((hunk) => hunk.lines);
  const pieces: ProsePiece[] = [];
  const add = (kind: ProsePiece["kind"], text: string) => {
    if (!text) return;
    const last = pieces.at(-1);
    if (last?.kind === kind) last.text += text;
    else pieces.push({ kind, text });
  };
  let [removed, added] = ["", ""];
  const finish = () => {
    add("removed", removed);
    add("added", added);
    [removed, added] = ["", ""];
  };
  words.forEach(({ kind, text }, i) => {
    if (kind === "removed") removed += text;
    else if (kind === "added") added += text;
    // Several words that were replaced read better as one change than as one for each.
    else if (removed && added && !text.trim() && words[i + 1] && words[i + 1]?.kind !== "same") {
      removed += text;
      added += text;
    } else {
      finish();
      add("same", text);
    }
  });
  finish();
  return pieces;
}

/** The paragraphs of a text with what was struck out and what was written in. */
export function proseOf(lines: readonly DiffLine[]): ProsePiece[][] {
  return splitRows(lines).flatMap(([before, after]): ProsePiece[][] => {
    // The same words with or without a newline at the end are no change to read.
    if (before && before.text === after?.text) return [[{ kind: "same", text: before.text }]];
    if (before?.words && after && before.pair === after.after) {
      return [mergeWords(before.text, after.text)];
    }
    return [before, after].flatMap((line) =>
      line ? [[{ kind: line.kind, text: line.text }]] : [],
    );
  });
}
