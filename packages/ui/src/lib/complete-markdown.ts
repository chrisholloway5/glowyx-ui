/*
 * Neither function parses Markdown. They know as much of it as it takes to say where a text can be cut
 * and what its last paragraph has left open. Whatever engine draws it does the rest.
 */

/** The marks in front of a line's words, with their spaces: of quotes and of points in a list. */
const lead = /^(?:[ \t]*(?:>|(?:[-*+]|\d{1,9}[.)])(?=[ \t]|$)))*[ \t]*/;
const point = /^[ \t]*(?:[-*+]|\d{1,9}[.)])(?=[ \t]|$)/;
const fence = /^(`{3,}(?=[^`]*$)|~{3,})/;
const heading = /^#{1,6}(?:[ \t]+|$)/;
/** The address of a link or a footnote, which any other part of the text may need. */
const definition = /^\[[^\]]+\]:/;
/** Nothing but an address for a link: a star in it is a part of it. Not a footnote, which has words. */
const target = /^\[(?!\^)[^\]]+\]:[ \t]*(?![ \t*_~`])\S*(?:[ \t]+["'(].*|[ \t]*)$/;
/** A tag that opens a line. Not one that holds nothing or is mostly left open, such as `<br>` or `<p>`. */
const tag =
  /^ {0,3}<(?!(?:br|col|hr|img|input|li|link|meta|p|source|td|th|tr|wbr)[\s/>])([a-z][\w-]*)(?=[\s/>]|$)/i;
/** The tags with no Markdown inside, whatever stands between. */
const raw = /^(?:pre|script|style|textarea)$/;

interface Fence {
  kind: "fence";
  char: string;
  size: number;
  /** What stands before the mark that closes it. */
  lead: string;
}

/** What goes on over blank lines. `until`: a comment, or a formula between two lines of `$$`. */
type Open = Fence | { kind: "until"; end: string };

interface Line {
  start: number;
  /** Where the next line starts. */
  end: number;
  /** The line without its break. */
  words: string;
  blank: boolean;
  /** Whether what stands above is done without it: the text can be cut in front of it. */
  cut: boolean;
  /** Whether it is code, a comment or a formula, so that a star in it is a star. */
  literal: boolean;
  /** Whether the line above is blank, or there is none. */
  apart: boolean;
  /** Whether what stands above is a list. */
  list: boolean;
}

/** How many tags of this name a line opens and doesn't close. */
function opened(words: string, name: string): number {
  let depth = 0;
  for (const [, slash, found, rest] of words.matchAll(/<(\/?)([a-z][\w-]*)([^<>]*)/gi)) {
    if (found?.toLowerCase() !== name) continue;
    if (slash) depth--;
    else if (!rest?.endsWith("/")) depth++;
  }
  return depth;
}

/** What a line opens and leaves open. */
function openedBy(words: string): Open | undefined {
  const before = lead.exec(words)?.[0] ?? "";
  const rest = words.slice(before.length);
  const mark = fence.exec(rest)?.[1];
  if (mark) {
    return {
      kind: "fence",
      char: mark.charAt(0),
      size: mark.length,
      // In a list the end stands below the words of its point.
      lead: before.replace(/[^>\s]/g, " "),
    };
  }
  for (const [begin, end] of [
    ["<!--", "-->"],
    ["$$", "$$"],
    ["\\[", "\\]"],
  ] as const) {
    if (rest.startsWith(begin) && !rest.includes(end, 2)) return { kind: "until", end };
  }
  return undefined;
}

/** Goes through the lines from a place where a piece begins, and says what is open after the last one. */
function walk(text: string, from: number, visit: (line: Line) => void): Open | undefined {
  let open: Open | undefined;
  let box: { name: string; depth: number } | undefined;
  let list = false;
  let code = false;
  let apart = true;
  let empty = true;

  for (let start = from; start < text.length; ) {
    const at = text.indexOf("\n", start);
    const end = at < 0 ? text.length : at + 1;
    const words = text.slice(start, at < 0 ? end : at).replace(/\r$/, "");
    const blank = !/\S/.test(words);
    // A quote ends where its marks do, and so does the code in it.
    if (open?.kind === "fence" && open.lead.includes(">") && !/^\s*>/.test(words)) open = undefined;

    const cut =
      !(open || box || blank || empty) &&
      apart &&
      // An indented line goes on with what is above, and so does the next point of a list: on its own
      // its number would begin again.
      !(/^(?: {2}| ?\t)/.test(words) || (list && point.test(words)));
    if (cut) {
      list = false;
      code = false;
    }

    const line: Line = { start, end, words, blank, cut, literal: true, apart, list };
    if (open?.kind === "fence") {
      const mark = words.replace(/^[\s>]+/, "").trimEnd();
      if (mark.length >= open.size && mark === open.char.repeat(mark.length)) open = undefined;
    } else if (open) {
      if (words.includes(open.end)) open = undefined;
    } else if (!blank) {
      code = !list && (apart || code) && /^(?: {4}| {0,3}\t)/.test(words);
      if (box) box.depth += opened(words, box.name);
      else if (!code) {
        const name = tag.exec(words)?.[1]?.toLowerCase();
        if (name) box = { name, depth: opened(words, name) };
      }
      if (!(code || (box && raw.test(box.name)))) {
        open = openedBy(words);
        line.literal = open !== undefined;
        list ||= point.test(words);
      }
      if (box && box.depth <= 0) box = undefined;
    }
    visit(line);
    if (!blank) empty = false;
    apart = blank;
    start = end;
  }
  return open;
}

/**
 * Cuts Markdown at blank lines into pieces that can be drawn one by one, so that only the last is drawn
 * again while an answer arrives. Joined up they are exactly the text. What belongs together stays in one
 * piece: code, a list with all its points, a tag with what it holds, and the whole text once it has the
 * address of a reference link or a footnote (`[a]: …`).
 *
 * Pass the pieces it gave for the text so far as `previous`, and it goes on from the end of them.
 */
export function splitMarkdownBlocks(text: string, previous: readonly string[] = []): string[] {
  let from = 0;
  let same = 0;
  for (const piece of previous) {
    if (!text.startsWith(piece, from)) break;
    from += piece.length;
    same++;
  }
  // The last line may have been half a line: "1" is a paragraph, and "1." goes on with the list above.
  // So the last piece that is still the same, and the one it may join, are looked at again.
  const pieces = previous.slice(0, Math.max(0, same === previous.length ? same - 2 : same - 1));
  from = pieces.reduce((length, piece) => length + piece.length, 0);

  let start = from;
  let whole = false;
  walk(text, from, (line) => {
    if (line.cut) {
      pieces.push(text.slice(start, line.start));
      start = line.start;
    }
    whole ||= !line.literal && definition.test(line.words.replace(lead, ""));
  });
  if (whole) return [text];
  if (start < text.length) pieces.push(text.slice(start));
  return pieces;
}

type Char = "*" | "_" | "~";

/** A run of marks that began something. */
interface Mark {
  char: Char;
  /** How many of them are still open. */
  count: number;
  at: number;
  /** Where the words behind it start. */
  after: number;
  /** Whether it could have ended something as well, as in the middle of a word. */
  closes: boolean;
}

const space = /^\s$/;
const sign = /^[\p{P}\p{S}]$/u;
/** All that means something within a line. Of an address only its beginning. */
const special = /\\|`+|!?\[|\]|\*+|_+|~+|<|\bhttps?:\/\//g;
const address = /[^\s<>*~`\])]*/y;
/** A tag, or an address in angle brackets. */
const angle = /<\/?[a-z][^<>]*>/iy;

/** Reads from `at` on with a pattern that sticks to its place. Gives where it ends. */
function skip(pattern: RegExp, words: string, at: number): number {
  pattern.lastIndex = at;
  return pattern.test(words) ? pattern.lastIndex : at;
}

/**
 * Where the address behind a link's words ends, which starts at `at` with a round bracket. -1 when it is
 * no address, and `undefined` when the text ends before it does.
 */
function endOfAddress(words: string, at: number): number | undefined {
  const next = (from: number) => skip(/\s*/y, words, from);
  let i = next(at + 1);
  if (words[i] === "<") {
    i = skip(/<(?:\\.|[^\\<>\n])*/y, words, i);
    if (i >= words.length) return undefined;
    if (words[i] !== ">") return -1;
    i++;
  } else {
    for (let depth = 0; i < words.length; i++) {
      const char = words.charAt(i);
      if (char === "\\") i++;
      else if (char === "(") {
        // What draws Markdown goes no deeper either, and a text full of them would take very long.
        if (++depth > 32) return -1;
      } else if (space.test(char) || (char === ")" && depth-- === 0)) break;
    }
  }
  i = next(i);
  const quote = words.charAt(i);
  if (quote === '"' || quote === "'" || quote === "(") {
    const last = quote === "(" ? ")" : quote;
    for (i++; i < words.length && words[i] !== last; i++) {
      if (words[i] === "\\") i++;
      // A title in round brackets has none in it.
      else if (words[i] === "(" && last === ")") return -1;
    }
    i = next(i + 1);
  }
  if (i >= words.length) return undefined;
  return words[i] === ")" ? i + 1 : -1;
}

/** Closes what one paragraph, heading, point or cell has left open. */
function closeWords(words: string): string {
  // The box of a task, before it is one.
  if (/^\[[ x]?$/i.test(words)) return "";

  const marks: Mark[] = [];
  const brackets: { at: number; after: number }[] = [];
  let end = words.length;
  /** The backticks of the code that is open, and where it starts. */
  let ticks = 0;
  let codeAt = 0;
  let slashed = false;

  /** Ends what is open with a run of marks. Gives how many of them are left over. */
  const close = (char: Char, size: number, opens: boolean, last: boolean): number => {
    let left = size;
    // Not all the way back, or a text full of marks would cost far more than its length.
    const furthest = Math.max(0, marks.length - 50);
    // The marks of another kind that lie above the one that is closed are no marks after all.
    for (let i = marks.length - 1; i >= furthest && left > 0; ) {
      const mark = marks[i];
      if (!mark) break;
      if (
        mark.char !== char ||
        // CommonMark's rule of three, by which *a**b* is one emphasis. A run that is still arriving
        // has no size yet.
        (!last && (opens || mark.closes) && (mark.count + left) % 3 === 0 && left % 3 !== 0)
      ) {
        i--;
        continue;
      }
      const used = char === "~" ? 2 : Math.min(2, left, mark.count);
      left -= used;
      mark.count -= used;
      marks.length = mark.count > 0 ? i + 1 : i;
      i = marks.length - 1;
    }
    return left;
  };

  const run = (char: Char, at: number, size: number) => {
    const after = at + size;
    const before = /[\s\S]$/u.exec(words.slice(Math.max(0, at - 2), at))?.[0] ?? " ";
    if (after === words.length) {
      if (char === "~" && size === 1) {
        // Half of an end, or of a beginning.
        if (space.test(before) || marks.some((mark) => mark.char === "~")) end = at;
        return;
      }
      if (char === "~" && size > 2) return;
      const left = space.test(before) ? size : close(char, size, false, true);
      // Marks with nothing behind them yet. A star behind a word may be a footnote's, and a long row of
      // lines is a place to write on.
      if (left < size) end -= left;
      else if (size <= 3 && (size > 1 || space.test(before) || sign.test(before))) end = at;
      return;
    }
    if (char === "~" && size !== 2) return;
    const behind = String.fromCodePoint(words.codePointAt(after) ?? 32);
    const [spaceBefore, spaceBehind] = [space.test(before), space.test(behind)];
    const [signBefore, signBehind] = [sign.test(before), sign.test(behind)];
    // CommonMark's rules: by them the stars in "2 * 3" and the lines in "snake_case" are no marks.
    const left = !spaceBehind && (!signBehind || spaceBefore || signBefore);
    const right = !spaceBefore && (!signBefore || spaceBehind || signBehind);
    const opens = left && (char !== "_" || !right || signBefore);
    const closes = right && (char !== "_" || !left || signBehind);
    const count = closes ? close(char, size, opens, false) : size;
    if (opens && count > 0) marks.push({ char, count, at, after, closes });
  };

  special.lastIndex = 0;
  for (let found = special.exec(words); found; found = special.exec(words)) {
    const [text] = found;
    const at = found.index;
    let next = at + text.length;
    const char = text.charAt(0);
    if (char === "\\") {
      slashed = next >= words.length;
      next++;
    } else if (char === "`") {
      const rest = words.slice(next);
      let after = -1;
      for (const other of rest.matchAll(/`+/g)) {
        if (other[0].length !== text.length) continue;
        after = next + other.index + text.length;
        break;
      }
      if (after < 0) {
        ticks = text.length;
        codeAt = at;
        break;
      }
      next = after;
    } else if (char === "<") next = Math.max(next, skip(angle, words, at));
    else if (char === "h") next = skip(address, words, next);
    else if (text.endsWith("[")) {
      // The number of a footnote, or a second pair of brackets, is no text to show before it is whole.
      if (
        /^\[(?:\^\S*)?$/.test(words.slice(at, at + 200).replace(/^!/, "")) ||
        words[at - 1] === "]"
      ) {
        if (!words.includes("]", next)) {
          end = at;
          break;
        }
      }
      brackets.push({ at, after: next });
    } else if (char === "]") {
      const bracket = brackets.pop();
      if (bracket) {
        const isImage = words[bracket.at] === "!";
        const until =
          words[next] === "("
            ? endOfAddress(words, next)
            : isImage && next === words.length
              ? undefined
              : -1;
        if (until === undefined) {
          // Only its words are kept, until all of the address is there.
          brackets.push(bracket);
          end = at;
          break;
        }
        if (until > 0) {
          next = until;
          // What the words of a link leave open ends with them.
          while ((marks.at(-1)?.at ?? -1) > bracket.at) marks.pop();
        }
      }
    } else run(char as Char, at, text.length);
    special.lastIndex = next;
  }

  if (ticks && !words.slice(codeAt + ticks).trim()) {
    end = codeAt;
    ticks = 0;
  }
  // What was opened last and has nothing in it goes: its words may still come.
  let trimmed: number;
  for (;;) {
    trimmed = words.slice(0, end).trimEnd().length;
    const mark = marks.at(-1);
    const bracket = brackets.at(-1);
    if (mark && mark.after >= trimmed) marks.pop();
    else if (bracket && bracket.after >= trimmed) brackets.pop();
    else break;
    end = Math.min(end, (mark && mark.after >= trimmed ? mark : bracket)?.at ?? end);
  }

  let closers = "";
  if (ticks) {
    let inEnd = 0;
    while (words[trimmed - 1 - inEnd] === "`") inEnd++;
    // Behind another number of backticks, a space keeps the end apart. Fewer are half of the end.
    closers = inEnd > ticks ? ` ${"`".repeat(ticks)}` : "`".repeat(ticks - inEnd);
  }
  for (const { char, count } of marks.reverse()) closers += char.repeat(count);
  // A last backslash would take the meaning from what comes behind it.
  if (slashed && closers && end === words.length) trimmed = end = words.length - 1;

  let text = "";
  let from = 0;
  for (const bracket of brackets) {
    text += words.slice(from, bracket.at);
    from = bracket.after;
  }
  return text + words.slice(from, trimmed) + closers + words.slice(trimmed, end);
}

/**
 * Closes what a text that is still arriving has left open, so that no star, backtick or half address
 * shows: bold, emphasis, struck words, code, and a fence. Of a link or a picture without its whole
 * address only the words are kept. A text with nothing open comes back as it is. Give it the last of
 * the pieces that `splitMarkdownBlocks` makes; the others are done.
 */
export function completeMarkdown(text: string): string {
  /** Where the words start that may have something open: marks end with their paragraph. */
  let from = 0;
  let fresh = true;
  let quoted = false;
  let last: Line | undefined;
  const open = walk(text, 0, (line) => {
    last = line;
    const { words, start, end, literal, blank } = line;
    const before = lead.exec(words)?.[0] ?? "";
    const rest = words.slice(before.length);
    const isRow = rest.startsWith("|");
    const isHeading = heading.exec(rest);
    const isTarget = (fresh || line.apart) && target.test(rest);
    if (literal || blank || !rest || isTarget) from = end;
    else if (isRow) {
      // A cell of a table. A pipe counts in code too, unless it is escaped.
      from = start;
      for (const pipe of words.matchAll(/\\.|\|/g)) {
        if (pipe[0] === "|") from = start + pipe.index + 1;
      }
    } else if (isHeading) from = start + before.length + isHeading[0].length;
    else if (end > start + words.length && /^([-*_])(?:[ \t]*\1){2,}[ \t]*$/.test(rest)) from = end;
    // The mark of a quote stands before each of its lines: only the first begins something.
    else if (fresh || line.apart || /[^>\s]/.test(before) || (!quoted && before.includes(">"))) {
      from = start + before.length;
    }
    quoted = before.includes(">");
    fresh = literal || blank || !rest || isRow || isTarget || isHeading !== null;
  });
  if (!last) return text;

  const { start, words, literal, apart, list } = last as Line;
  const arriving = start + words.length === text.length;
  if (open?.kind === "fence") {
    const end = open.lead + open.char.repeat(open.size);
    if (!arriving) return text + end;
    const mark = words.replace(/^[\s>]+/, "");
    // Half of the end, but not the line that begins it.
    const half = mark.length < open.size && mark && mark === open.char.repeat(mark.length);
    return half ? text + open.char.repeat(open.size - mark.length) : `${text}\n${end}`;
  }
  if (arriving && !literal) {
    // A single star may become a point or bold, also behind the mark of a point. Below words, a line or
    // two would make a heading of them, and the marks of a quote alone would end what they have open. All
    // of these at once: a call for each is too much for a long row of them.
    const held =
      /^(?:[ \t>]|(?:[-*+]|\d{1,9}[.)])[ \t])*(?=\*$)/.exec(words) ??
      (apart || list
        ? null
        : /^(?:[ \t]*(?=>[ \t>]*$)|[ \t>]*(?=(?:-{1,2}|={1,2})[ \t]*$))/.exec(words));
    if (held) return completeMarkdown(text.slice(0, start + held[0].length));
  }
  return text.slice(0, from) + closeWords(text.slice(from));
}
