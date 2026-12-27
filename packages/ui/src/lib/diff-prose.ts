/*
 * What changed between two versions of a text that people read, in pieces that somebody can judge. Kept
 * free of "use client": a server compares with the same function, and sends only the changes.
 */
import { diffLines } from "./diff-lines.js";

/** One place at which a text changed. */
export interface ProseChange {
  /** Its number among the changes, from `"1"`. */
  id: string;
  /** What stands there. Empty where something was only added. */
  before: string;
  /** What comes in its place. Empty where something was only taken away. */
  after: string;
  /** Where `before` begins, as an index in the first text. */
  start: number;
}

export interface DiffProseOptions {
  /**
   * The smallest thing that changes. With `"word"`, changes with only a word or two between them are one,
   * as nobody can judge a sentence in shreds. Default `"word"`.
   */
  granularity?: "word" | "sentence" | "paragraph" | undefined;
  /** The language of the text, for where a word or a sentence ends. Default: that of the computer. */
  locale?: Intl.LocalesArgument | undefined;
}

/** Some 20,000 words. Beyond this, words take longer than anybody waits. */
const LONG = 120_000;

/** Pieces of one text that give way to pieces of the other. */
interface Span {
  from: number;
  to: number;
  newFrom: number;
  newTo: number;
}

/** Nobody can judge half a time or half a date: "9:30", "24/12/2026". */
function withNumbers(segments: readonly string[]): string[] {
  const pieces: string[] = [];
  segments.forEach((segment, at) => {
    const last = pieces.at(-1) ?? "";
    const goesOn =
      /\d[:/–-]$/.test(last) ||
      (/^[:/–-]$/.test(segment) && /\d$/.test(last) && /^\d/.test(segments[at + 1] ?? ""));
    if (goesOn) pieces[pieces.length - 1] = last + segment;
    else pieces.push(segment);
  });
  return pieces;
}

/** What a text is made of. All pieces together are the text. */
function piecesOf(text: string, { granularity = "word", locale }: DiffProseOptions): string[] {
  if (granularity === "paragraph") return text.match(/[^\n]+(?:\n\s*)?|\n\s*/g) ?? [];
  if (typeof Intl.Segmenter === "function") {
    const segments = new Intl.Segmenter(locale, { granularity }).segment(text);
    const pieces = Array.from(segments, ({ segment }) => segment);
    return granularity === "word" ? withNumbers(pieces) : pieces;
  }
  const pattern =
    granularity === "word" ? /\s+|[\p{L}\p{M}\p{N}_]+|./gu : /[^.!?\n]+[.!?]*\s*|[.!?]+\s*|\n\s*/g;
  return text.match(pattern) ?? [];
}

/** The shortest way from one list of pieces to the other, and which of them are two versions of one. */
function spansOf(a: readonly string[], b: readonly string[], sign: string) {
  // Each piece goes as a line of its own, with another sign for the line breaks in it.
  const lines = (pieces: readonly string[]) =>
    pieces.map((piece) => `${piece.replaceAll("\n", sign)}\n`).join("");
  return diffLines(lines(a), lines(b), { context: 0 }).map(
    ({ beforeStart, afterStart, lines: changed }) => {
      const gone = changed.filter(({ kind }) => kind === "removed");
      const came = changed.length - gone.length;
      // It counts from 1. Where a side has nothing, it names the one before, which is the next from 0.
      const from = gone.length > 0 ? beforeStart - 1 : beforeStart;
      const newFrom = came > 0 ? afterStart - 1 : afterStart;
      const pairs = gone.flatMap(({ before = 0, pair }) =>
        pair === undefined ? [] : [[before - 1, pair - 1] as const],
      );
      return { from, to: from + gone.length, newFrom, newTo: newFrom + came, pairs };
    },
  );
}

const hasLetters = (text: string) => /[\p{L}\p{N}]/u.test(text);
const lengthOf = (pieces: readonly string[]) => pieces.join("").length;

/** Joins changes that stand close to each other in one sentence. */
function joined(spans: readonly Span[], a: readonly string[], b: readonly string[]): Span[] {
  const sizeOf = ({ from, to, newFrom, newTo }: Span) =>
    Math.max(lengthOf(a.slice(from, to)), lengthOf(b.slice(newFrom, newTo)));
  const all: Span[] = [];
  for (const span of spans) {
    const last = all.at(-1);
    const between = last ? a.slice(last.to, span.from) : [];
    const words = between.filter(hasLetters).length;
    const isNear =
      last !== undefined &&
      // The end of the sentence may be in what changed.
      !/[.!?…](?:\s|$)|[。！？\n]/.test(a.slice(last.from, span.from).join("")) &&
      (words < 2 || (words < 4 && lengthOf(between) <= Math.max(sizeOf(last), sizeOf(span))));
    if (isNear) {
      last.to = span.to;
      last.newTo = span.newTo;
    } else {
      all.push({ from: span.from, to: span.to, newFrom: span.newFrom, newTo: span.newTo });
    }
  }
  // What was joined may begin or end with the same space in both.
  for (const span of all) {
    const isLeft = () => span.from < span.to && span.newFrom < span.newTo;
    while (isLeft() && a[span.from] === b[span.newFrom]) {
      span.from++;
      span.newFrom++;
    }
    while (isLeft() && a[span.to - 1] === b[span.newTo - 1]) {
      span.to--;
      span.newTo--;
    }
  }
  return all;
}

/** One change for each sentence or paragraph, where it is clear which one became which. */
function parted(spans: ReturnType<typeof spansOf>): Span[] {
  const all: Span[] = [];
  for (const { pairs, to: end, newTo: newEnd, ...span } of spans) {
    let { from, newFrom } = span;
    const goTo = (to: number, newTo: number) => {
      const isEven = to - from === newTo - newFrom;
      while (from < to || newFrom < newTo) {
        const next = isEven ? { to: from + 1, newTo: newFrom + 1 } : { to, newTo };
        all.push({ from, newFrom, ...next });
        from = next.to;
        newFrom = next.newTo;
      }
    };
    for (const [at, newAt] of pairs) {
      goTo(at, newAt);
      goTo(at + 1, newAt + 1);
    }
    goTo(end, newEnd);
  }
  return all;
}

/**
 * Compares two versions of a text that people read, and gives what changed in pieces that make sense by
 * themselves. The first text with all of them in it is the second one, to the letter. Texts of more than
 * some 20,000 words are compared by paragraph.
 *
 * ```ts
 * diffProse("We will decide.", "We decide."); // [{ id: "1", before: "will ", after: "", start: 3 }]
 * ```
 */
export function diffProse(
  before: string,
  after: string,
  options: DiffProseOptions = {},
): ProseChange[] {
  if (before === after) return [];
  const { locale } = options;
  const granularity =
    Math.max(before.length, after.length) > LONG ? "paragraph" : (options.granularity ?? "word");
  const [a, b] = [before, after].map((text) => piecesOf(text, { granularity, locale })) as [
    string[],
    string[],
  ];
  // One that neither text has, or two different pieces would look the same.
  const sign =
    ["\u2028", "\u2029", "\v", "\f"].find((each) => !(before + after).includes(each)) ?? "\u2028";
  const spans = spansOf(a, b, sign);

  let at = 0;
  let start = 0;
  return (granularity === "word" ? joined(spans, a, b) : parted(spans)).map(
    ({ from, to, newFrom, newTo }, index) => {
      start += lengthOf(a.slice(at, from));
      at = from;
      return {
        id: String(index + 1),
        before: a.slice(from, to).join(""),
        after: b.slice(newFrom, newTo).join(""),
        start,
      };
    },
  );
}

type Place = Pick<ProseChange, "before" | "after" | "start">;

/** The changes in their order, without those that don't fit the text or lie over another one. */
export function fitProse<Change extends Place>(
  before: string,
  changes: readonly Change[],
): Change[] {
  let end = 0;
  return [...changes]
    .sort((one, other) => one.start - other.start)
    .filter(({ start, before: part }) => {
      const to = start + part.length;
      const fits = start >= end && to <= before.length && before.startsWith(part, start);
      if (fits) end = to;
      return fits;
    });
}

/** A text with some of its changes in it. They are in order and fit. */
export function applyProse(before: string, changes: readonly Place[]): string {
  let text = "";
  let at = 0;
  for (const change of changes) {
    text += before.slice(at, change.start) + change.after;
    at = change.start + change.before.length;
  }
  return text + before.slice(at);
}
