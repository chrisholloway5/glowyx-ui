/**
 * What a mentions field knows of its text: which letters are a mention, and what becomes of them when
 * the text changes. The text is the one people see, the ids are kept beside it by position.
 * Kept free of "use client" so any module can import it.
 */
import { formatMention, type Mention, parseMentions } from "../components/ui/mention-text.js";

/** A mention, and where it stands in the text that people see. */
export interface MentionMark extends Mention {
  start: number;
  end: number;
}

export interface MarkedText {
  text: string;
  /** In order, and never over each other. */
  marks: readonly MentionMark[];
}

/** A word that is being typed after a sign. */
export interface MentionWord {
  sign: string;
  /** Where the sign stands. */
  start: number;
  /** What is behind it. It may have spaces in it, as names do. */
  query: string;
}

/** Where a sign counts: only as the first letter of the text, or wherever a word begins. */
export interface MentionSign {
  char: string;
  at: "start" | "word";
  minLength: number;
}

/** Nobody has a name this long, and a server needn't be asked for half a paragraph. */
const longest = 60;

/** A stored text as people see it: `@[Ada](user:12)` becomes "@Ada" with a mark on it. */
export function readMarks(stored: string, signs: readonly string[]): MarkedText {
  const marks: MentionMark[] = [];
  let text = "";
  // As a text box keeps it, or every place after a line end would be wrong by one.
  for (const part of parseMentions(stored.replace(/\r\n?/g, "\n"), { triggers: signs })) {
    if (typeof part === "string") {
      text += part;
      continue;
    }
    const shown = `${part.trigger}${part.label || part.id}`;
    marks.push({ ...part, start: text.length, end: text.length + shown.length });
    text += shown;
  }
  return { text, marks };
}

/** The way back. */
export function writeMarks({ text, marks }: MarkedText): string {
  let stored = "";
  let at = 0;
  for (const mark of marks) {
    stored += text.slice(at, mark.start) + formatMention(mark);
    at = mark.end;
  }
  return stored + text.slice(at);
}

/** A part of the text by itself. A mention that is cut through is plain text in it. */
export function sliceMarks({ text, marks }: MarkedText, from: number, to: number): MarkedText {
  return {
    text: text.slice(from, to),
    marks: marks
      .filter(({ start, end }) => start >= from && end <= to)
      .map((mark) => ({ ...mark, start: mark.start - from, end: mark.end - from })),
  };
}

/**
 * The marks after a change of the text. `caret` is where the caret stands now: it tells which of two
 * same letters was typed. A mention with a change in it is plain text from then on.
 */
export function moveMarks(before: MarkedText, text: string, caret: number): MentionMark[] {
  const old = before.text;
  // What people type or delete ends at the caret, and what follows is as it was.
  let tail = text.length - caret;
  if (tail > old.length || !old.endsWith(text.slice(caret))) {
    // The caret is somewhere else, as after Undo.
    tail = 0;
    const most = Math.min(old.length, text.length);
    while (tail < most && old.at(-1 - tail) === text.at(-1 - tail)) tail += 1;
  }
  const most = Math.min(old.length, text.length) - tail;
  let from = 0;
  while (from < most && old[from] === text[from]) from += 1;
  const to = old.length - tail;
  const by = text.length - old.length;
  return before.marks.flatMap((mark) => {
    if (mark.end <= from) return [mark];
    if (mark.start >= to) return [{ ...mark, start: mark.start + by, end: mark.end + by }];
    return [];
  });
}

/** A space, an opening bracket or quote, or a letter of a script that is written without spaces. */
const beforeWord =
  /[\s([{«„“‘"'¿¡\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}\p{sc=Lao}\p{sc=Khmer}\p{sc=Myanmar}]$/u;

/**
 * The word before the caret, if it begins with one of the signs. Not in "user@example.org", nor in
 * "and/or". Of two signs the later one counts.
 */
export function findMentionWord(
  { text, marks }: MarkedText,
  caret: number,
  signs: readonly MentionSign[],
): MentionWord | null {
  // A mention that is there already belongs to no other word, and nor does the line before.
  const floor = Math.max(
    text.lastIndexOf("\n", caret - 1) + 1,
    ...marks.filter(({ start }) => start < caret).map(({ end }) => end),
  );
  let found: MentionWord | null = null;
  for (const { char, at, minLength } of signs) {
    const start = char ? text.slice(floor, caret).lastIndexOf(char) + floor : -1;
    if (start < floor || (found && start <= found.start)) continue;
    const lead = text.slice(0, start);
    if (at === "start" ? lead.trim() !== "" : lead !== "" && !beforeWord.test(lead)) continue;
    const query = text.slice(start + char.length, caret);
    if (/^\s/.test(query) || query.length > longest || query.trim().length < minLength) continue;
    found = { sign: char, start, query };
  }
  return found;
}
