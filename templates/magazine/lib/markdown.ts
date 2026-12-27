import { headingId } from "glowyx-ui/heading-id";
import { paper } from "../content/paper";
import { hasPicture, sizeOfPicture } from "./files";

/*
 * Reads the Markdown of articles, briefs and letters while the site is built. It knows what a magazine needs, and
 * says in which file and line something stands that it doesn't know, so nothing is left out in silence:
 *
 *   ## and ###            headings, with an address each
 *   - and 1.              lists, one in the other too
 *   > words               a quotation, and `> — Who said it` as its last line
 *   > [!WARNING] Title    a note in a box; also [!NOTE] and [!TIP]. The title may be left out
 *   > [!CORRECTION] day   what you put right, for the foot of the piece: > [!CORRECTION] 2026-05-28
 *   > [!UPDATE] moment    news of a story that goes on: > [!UPDATE] 2026-06-09T14:20
 *   | a | b |             a table. `--:` below its head sets a column of numbers to the right
 *   ![What](a.svg "…")    a picture from public/pictures/, with its caption
 *   words[^oak]           a note at the foot, and [^oak]: in a line of its own what it says
 *   words[^side-oak]      the same, but it stands in the margin beside the words
 *   [words](file.md#y)    a link to another article, by its file; <https://…> and <mailto:…> show their address
 *   **strong**, *slanted* and `code`, the first two also with _
 *
 * Straight quotes, -- and ... become what a typesetter would have taken, in the signs of content/paper.ts.
 * A sign with \ before it means itself.
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; inside: Inline[] }
  | { kind: "em"; inside: Inline[] }
  | { kind: "link"; href: string; inside: Inline[] }
  | { kind: "note"; id: string };

export type NoteTone = "note" | "tip" | "warning";

export type Block =
  | { kind: "heading"; level: 2 | 3; id: string; inside: Inline[] }
  | { kind: "paragraph"; inside: Inline[] }
  | { kind: "list"; ordered: boolean; start: number; items: Block[][] }
  | { kind: "code"; text: string }
  | { kind: "note"; tone: NoteTone; title: Inline[]; inside: Block[] }
  | { kind: "quote"; inside: Block[]; source: Inline[] }
  | {
      kind: "picture";
      src: string;
      alt: string;
      caption: Inline[];
      width: number;
      height: number;
    }
  | { kind: "table"; head: Inline[][]; numeric: boolean[]; rows: Inline[][][] };

/** What a file says beside its text. */
export interface Extras {
  /** The words of its notes, by their names. */
  notes: Map<string, Inline[]>;
  corrections: { date: string; inside: Block[] }[];
  updates: { time: string; inside: Block[] }[];
}

/** A place in a file that the reader can't go on from. */
export class MarkdownError extends Error {
  constructor(file: string, line: number, what: string) {
    super(`${file}:${line}: ${what}`);
    this.name = "MarkdownError";
  }
}

const FENCE = /^(`{3,}|~{3,})/;
const HEADING = /^(#{1,6})\s+(.*)$/;
const POINT = /^( {0,3})([-*+]|\d{1,9}[.)])( +)(?=\S)/;
const PICTURE = /^!\[((?:\\.|[^\]\\])*)\]\((\S+?)(?:\s+"((?:\\.|[^"\\])*)")?\)\s*$/;
const BOX = /^\[!(\w+)\]\s*(.*)$/;
const NOTES =
  "a note leads from the text of an article, and not from news, a correction or another note";
const NOTE = /^\[\^([\w-]+)\]:\s*(.*)$/;
const SOURCE = /^(?:—|--)\s*(\S.*)$/;
const ROW = /^\s*\|.*\|\s*$/;
const RULE = /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/;
/** A line below others that would make a heading of them, or a rule. */
const LINE = /^\s*(?:={2,}|-{2,}|\*{3,}|_{3,})\s*$/;
const CLOCK = /^T(?:[01]\d|2[0-3]):[0-5]\d(?:Z|[+-]\d\d:\d\d)?$/;

/** Whether a text is a day that there is: "2026-06-09". */
export function isDay(text: string): boolean {
  if (!/^\d{4}-\d\d-\d\d$/.test(text)) return false;
  const day = new Date(`${text}T00:00Z`);
  return !Number.isNaN(day.getTime()) && day.toISOString().startsWith(text);
}

/** Whether a text is a day and a time: "2026-06-09T14:20", on the paper's own clock or with a zone. */
export const isMoment = (text: string) => isDay(text.slice(0, 10)) && CLOCK.test(text.slice(10));

const TONES: readonly string[] = ["note", "tip", "warning"] satisfies NoteTone[];

const INLINE = new RegExp(
  [
    /\\([!-/:-@[-`{-~])/, // 1: a sign that means itself
    /(?<!`)(`+)(?!`)([\s\S]*?[^`])\2(?!`)/, // 2, 3: code
    /\*\*(?!\*\*)(?=\S)([\s\S]*?\S)\*\*(?!\*)/, // 4: strong
    /\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/, // 5: emphasis
    /\[\^([\w-]+)\]/, // 6: a note
    /\[((?:\\.|`[^`]*`|[^\]\\`])+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)/, // 7, 8: a link
    /<((?:https?:\/\/|mailto:)[^\s<>]+)>/, // 9: an address that is its own words
    // The same with _, but not inside a name such as two_words_here.
    /(?<![\p{L}\p{N}_])__(?=[^\s_])([\s\S]*?[^\s_])__(?![\p{L}\p{N}_])/u, // 10: strong
    /(?<![\p{L}\p{N}_])_(?=[^\s_])([\s\S]*?[^\s_])_(?![\p{L}\p{N}_])/u, // 11: emphasis
  ]
    .map(({ source }) => source)
    .join("|"),
  "gu",
);

/**
 * What is left of a text once all that is known has been read, though whoever wrote it meant something by it.
 * It would stand on the page with all its signs.
 */
const MEANT: readonly [RegExp, string][] = [
  [
    /!?\[[^[\]]*\]\([^)]*\)?/,
    "can't be read: an address has no blank in it, and no title behind it",
  ],
  [/\[\^[^[\]]*\]/, "is no note: its name has letters from a to z, numbers, - and _"],
  [
    /<\/?[a-z][a-z\d-]*(?:\s[^<>]*)?\/?>|&(?:[a-z]{2,8}|#\d{2,6}|#x[\da-f]{2,6});/i,
    "is HTML, which isn't read here",
  ],
  [/<[^\s<>@]+@[^\s<>@]+>/, "needs mailto: before the address"],
  [/~~\S[^~]*~~/, "strikes words out, which isn't read here"],
];

/** Words that can't be read. Who reads a file adds its name and the line. */
class Unread extends Error {}

const [open, close, openInner, closeInner] = paper.quotes;
/** What stays as it is, and between that the signs to set. */
const SIGNS =
  /\\.|(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)|\]\([^)]*\)|<(?:https?|mailto):[^>]*>|"|'|\.{3}|(?<=\s)--(?=\s)/g;

/** Sets the signs of a typesetter for those of a keyboard. */
export function typeset(text: string): string {
  return text.replace(SIGNS, (found: string, _, at: number) => {
    if (found === "...") return "…";
    if (found === "--") return "–";
    if (found !== '"' && found !== "'") return found;
    // The signs of Markdown between a word and its quote don't count, nor does another quote.
    const before = text.slice(Math.max(0, at - 8), at).replace(/[*_"']+$/, "");
    const after = text.slice(at + 1, at + 9).replace(/^[*_"']+/, "");
    const opens = /(?:^|[\s([{/\u2013\u2014-])$/.test(before) && /^[^\s)\]]/.test(after);
    if (found === '"') return opens ? open : close;
    return opens && !/^\d\ds?\b/.test(after) ? openInner : closeInner;
  });
}

/** Reads the words of a line, whose quotes are set already. */
function readSet(text: string): Inline[] {
  const found: Inline[] = [];
  const add = (words: string) => {
    const last = found.at(-1);
    if (!words) return;
    if (last?.kind === "text") last.text += words;
    else found.push({ kind: "text", text: words });
  };
  let from = 0;
  let rest = "";
  for (const match of text.matchAll(INLINE)) {
    const [all, sign, , code, star, slant, note, words, href, address, line, low] = match;
    const [strong, em] = [star ?? line, slant ?? low];
    const before = text.slice(from, match.index);
    if (words && before.endsWith("!")) {
      throw new Unread(`!${all} is a picture, which stands in a line of its own`);
    }
    add(before);
    rest += `${before}\0`;
    from = match.index + all.length;
    if (sign) add(sign);
    else if (code) found.push({ kind: "code", text: code.replace(/^ (.*) $/, "$1") });
    else if (strong) found.push({ kind: "strong", inside: readSet(strong) });
    else if (em) found.push({ kind: "em", inside: readSet(em) });
    else if (note) found.push({ kind: "note", id: note });
    else if (words && href) found.push({ kind: "link", href, inside: readSet(words) });
    else if (address) {
      const words = address.replace(/^mailto:/, "");
      found.push({ kind: "link", href: address, inside: [{ kind: "text", text: words }] });
    }
  }
  add(text.slice(from));
  rest += text.slice(from);
  for (const [sign, why] of MEANT) {
    const [meant] = sign.exec(rest) ?? [];
    if (meant) throw new Unread(`${meant.replaceAll("\0", "…")} ${why}`);
  }
  return found;
}

const readInline = (text: string): Inline[] => readSet(typeset(text));

/** The words alone, for a search and for the name of a heading. */
export const wordsOf = (inside: readonly Inline[]): string =>
  inside
    .map((each) => {
      if (each.kind === "note") return "";
      return "text" in each ? each.text : wordsOf(each.inside);
    })
    .join("");

/** The cells of a row of a table. A | in a cell is written \|. */
const cellsOf = (row: string) =>
  row
    .trim()
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll("\\|", "|"));

interface ReadOptions {
  /** Its name in what is said about a mistake. */
  file: string;
  /** The number of the first line. */
  line: number;
  /** The addresses that headings of this page have already. */
  ids: Set<string>;
  extras: Extras;
}

function readBlocks(lines: readonly string[], options: ReadOptions): Block[] {
  const { file, line: first, ids, extras } = options;
  const blocks: Block[] = [];
  let at = 0;
  const stop = (what: string, line = at): never => {
    throw new MarkdownError(file, first + line, what);
  };
  const lineAt = (index: number) => lines[index] ?? "";
  /** The words of a line, or of several that belong together. */
  const words = (text: string, line = at): Inline[] => {
    try {
      return readInline(text);
    } catch (thrown) {
      if (thrown instanceof Unread) return stop(thrown.message, line);
      throw thrown;
    }
  };
  const inner = (part: readonly string[], from: number) =>
    readBlocks(part, { ...options, line: first + from });
  /** Whether something else begins with this line, so that it doesn't go on with the one above. */
  const begins = (index: number) => {
    const text = lineAt(index);
    const [, , point = ""] = POINT.exec(text) ?? [];
    return (
      !text.trim() ||
      FENCE.test(text) ||
      HEADING.test(text) ||
      NOTE.test(text) ||
      /^>/.test(text) ||
      PICTURE.test(text) ||
      LINE.test(text) ||
      (ROW.test(text) && RULE.test(lineAt(index + 1))) ||
      // A line that happens to begin with a year is no list: only one that counts from 1 may follow so closely.
      (point !== "" && (!/\d/.test(point) || Number.parseInt(point, 10) === 1))
    );
  };

  while (at < lines.length) {
    const line = lineAt(at);
    if (!line.trim()) {
      at++;
      continue;
    }

    const [mark] = FENCE.exec(line) ?? [];
    if (mark) {
      const from = at + 1;
      let end = from;
      while (end < lines.length && !lineAt(end).startsWith(mark)) end++;
      if (end === lines.length) stop(`what begins here with ${mark} has no end`);
      blocks.push({ kind: "code", text: lines.slice(from, end).join("\n") });
      at = end + 1;
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const [, marks = "", all = ""] = heading;
      const level = marks.length;
      if (level === 1) stop("the title stands at the top of the file, so begin with ##");
      if (level > 3) stop("an article has headings with ## and ###, and none below them");
      // Some close a heading with the same signs.
      const inside = words(
        all
          .trimEnd()
          .replace(/(?:^|(?<=\s))#+$/, "")
          .trimEnd(),
      );
      if (!wordsOf(inside).trim()) stop("this heading has no words");
      const id = headingId(wordsOf(inside), ids);
      blocks.push({ kind: "heading", level: level === 2 ? 2 : 3, id, inside });
      at++;
      continue;
    }

    const note = NOTE.exec(line);
    if (note) {
      const [, id = "", first = ""] = note;
      if (extras.notes.has(id)) stop(`there are two notes with the name ${id}`);
      const from = at;
      do at++;
      while (!begins(at));
      const all = [first, ...lines.slice(from + 1, at).map((each) => each.trim())].join(" ").trim();
      if (!all) stop(`the note ${id} has no words`, from);
      extras.notes.set(id, words(all, from));
      continue;
    }

    if (line.startsWith(">")) {
      const from = at;
      while (lineAt(at).startsWith(">")) at++;
      const inside = lines.slice(from, at).map((each) => each.replace(/^> ?/, ""));
      const [box, name = "", behind = ""] = BOX.exec(inside[0] ?? "") ?? [];
      if (box) {
        const title = behind.trim();
        const kind = name.toLowerCase();
        const content = inner(inside.slice(1), from + 1);
        if (content.length === 0) stop("nothing stands in this box", from);
        if (kind === "correction") {
          if (!isDay(title)) stop("a correction has its day: > [!CORRECTION] 2026-05-28", from);
          extras.corrections.push({ date: title, inside: content });
        } else if (kind === "update") {
          if (!isMoment(title)) stop("news has its moment: > [!UPDATE] 2026-06-09T14:20", from);
          extras.updates.push({ time: title, inside: content });
        } else if (TONES.includes(kind)) {
          const tone = kind as NoteTone;
          blocks.push({ kind: "note", tone, title: words(title, from), inside: content });
        } else {
          stop(`a box is NOTE, TIP, WARNING, CORRECTION or UPDATE, and not ${name}`, from);
        }
        continue;
      }
      const [, source = ""] = SOURCE.exec(inside.at(-1) ?? "") ?? [];
      const quoted = inner(source ? inside.slice(0, -1) : inside, from);
      if (quoted.length === 0) stop("nothing stands in this quotation", from);
      blocks.push({ kind: "quote", inside: quoted, source: words(source, at - 1) });
      continue;
    }

    const point = POINT.exec(line);
    if (point) {
      const ordered = /\d/.test(point[2] ?? "");
      const isOurs = (text: string) => {
        const other = POINT.exec(text);
        return other !== null && /\d/.test(other[2] ?? "") === ordered;
      };
      const items: Block[][] = [];
      while (isOurs(lineAt(at))) {
        const from = at;
        const width = POINT.exec(lineAt(at))?.[0].length ?? 0;
        at++;
        // What belongs to it stands further in, also after an empty line.
        const goesOn = (index: number) => /^\s/.test(lineAt(index)) && lineAt(index).trim() !== "";
        while (at < lines.length) {
          if (goesOn(at)) at++;
          else if (!lineAt(at).trim() && goesOn(at + 1)) at++;
          else break;
        }
        const own = lines
          .slice(from, at)
          .map((each, i) =>
            i === 0 ? each.slice(width) : each.replace(new RegExp(`^ {0,${width}}`), ""),
          );
        items.push(inner(own, from));
        if (!lineAt(at).trim() && isOurs(lineAt(at + 1))) at++;
      }
      const start = Number.parseInt(point[2] ?? "1", 10) || 1;
      blocks.push({ kind: "list", ordered, start, items });
      continue;
    }

    if (ROW.test(line) && RULE.test(lineAt(at + 1))) {
      const head = cellsOf(line).map((cell) => words(cell));
      const numeric = lineAt(at + 1)
        .trim()
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.trim().endsWith(":"));
      const rows: Inline[][][] = [];
      for (at += 2; ROW.test(lineAt(at)); at++) {
        const cells = cellsOf(lineAt(at)).map((cell) => words(cell));
        if (cells.length !== head.length)
          stop(`this row has ${cells.length} cells, and its table ${head.length}`);
        rows.push(cells);
      }
      if (/^\s*\|/.test(lineAt(at))) stop("a row of a table begins and ends with |");
      blocks.push({ kind: "table", head, numeric, rows });
      continue;
    }

    const picture = PICTURE.exec(line);
    if (picture) {
      const [, alt = "", src = "", caption = ""] = picture;
      if (!alt.trim()) stop("say between the square brackets what this picture shows");
      if (!hasPicture(src)) stop(`public/pictures/${src} isn't there`);
      blocks.push({
        kind: "picture",
        src,
        alt: typeset(alt),
        caption: words(caption),
        ...sizeOfPicture(src),
      });
      at++;
      continue;
    }

    if (/^\s*<[a-z!/]/i.test(line)) stop("HTML isn't read here");
    if (LINE.test(line)) stop("a heading with ## parts an article, and no line does");
    if (/^#{2,}[^#\s]/.test(line)) stop("between ## and the words of a heading stands a blank");
    if (/^\s*(?:[-*+]|\d{1,9}[.)])\s*$/.test(line)) stop("this point of a list has no words");
    if (/^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(lineAt(at + 1)))
      stop("a row of a table begins and ends with |");
    if (/^\s*\|/.test(line))
      stop("a table begins with its head, and below that stands | --- | with as many parts");
    if (/^\[[^\]]+\]:\s/.test(line))
      stop("write the address of a link behind its words: [words](address)");
    const from = at;
    do at++;
    while (!begins(at));
    const all = lines.slice(from, at).map((each) => each.trim());
    const broken = all.findIndex((each, i) => i < all.length - 1 && /(?<!\\)\\$/.test(each));
    if (broken >= 0) stop("a line can't be broken with \\ here", from + broken);
    blocks.push({ kind: "paragraph", inside: words(all.join(" "), from) });
  }
  return blocks;
}

/** Calls `see` with every piece of text in some blocks. */
export function eachInline(blocks: readonly Block[], see: (inline: Inline) => void): void {
  const look = (all: readonly Inline[]) => {
    for (const each of all) {
      see(each);
      if ("inside" in each) look(each.inside);
    }
  };
  for (const block of blocks) {
    if (block.kind === "list") for (const item of block.items) eachInline(item, see);
    else if (block.kind === "table")
      for (const row of [block.head, ...block.rows]) row.forEach(look);
    else if (block.kind === "picture") look(block.caption);
    else if (block.kind === "note") {
      look(block.title);
      eachInline(block.inside, see);
    } else if (block.kind === "quote") {
      eachInline(block.inside, see);
      look(block.source);
    } else if (block.kind !== "code") look(block.inside);
  }
}

/** All words of some blocks, with a space between two of them. */
export const textOf = (blocks: readonly Block[]): string =>
  blocks
    .map((block) => {
      if (block.kind === "list") return block.items.map(textOf).join(" ");
      if (block.kind === "table")
        return [block.head, ...block.rows].map((row) => row.map(wordsOf).join(" ")).join(" ");
      if (block.kind === "picture") return wordsOf(block.caption);
      if (block.kind === "code") return block.text;
      if (block.kind === "note") return `${wordsOf(block.title)} ${textOf(block.inside)}`;
      if (block.kind === "quote") return `${textOf(block.inside)} ${wordsOf(block.source)}`;
      return wordsOf(block.inside);
    })
    .map((words) => words.trim())
    .filter(Boolean)
    .join(" ");

export interface MarkdownFile extends Extras {
  /** What stands between the two lines of --- at its top, by name. */
  head: Record<string, string>;
  /** The number of the line on which each of them stands. */
  lineOf: Record<string, number>;
  blocks: Block[];
}

/** Reads the lines below a head, and checks that each note is there and used. */
export function readText(
  source: readonly string[],
  file: string,
  line: number,
  /** The addresses that the page itself has given to its parts. No heading gets one of them. */
  taken: readonly string[] = [],
) {
  // Some editors move the points of a list in with tabs.
  const lines = source.map((each) =>
    each
      .replace(/^[ \t]+/, (blank) => blank.replaceAll("\t", "    "))
      .replace(/^( *(?:[-*+]|\d{1,9}[.)]))\t/, "$1 "),
  );
  const extras: Extras = { notes: new Map(), corrections: [], updates: [] };
  const blocks = readBlocks(lines, { file, line, ids: new Set(["main", ...taken]), extras });
  const used = new Set<string>();
  eachInline(blocks, (inline) => {
    if (inline.kind === "note") used.add(inline.id);
  });
  const placeOf = (sign: string) =>
    line +
    Math.max(
      0,
      lines.findIndex((each) => each.includes(sign)),
    );
  const aside = [
    ...[...extras.corrections, ...extras.updates].map(({ inside }) => inside),
    ...[...extras.notes.values()].map((inside): Block[] => [{ kind: "paragraph", inside }]),
  ];
  for (const inside of aside) {
    eachInline(inside, (inline) => {
      if (inline.kind !== "note") return;
      // Its last place: the first is the one in the text, where there is one.
      const has = lines.map((each) => each.replace(NOTE, "$2").includes(`[^${inline.id}]`));
      const at = has.lastIndexOf(true);
      throw new MarkdownError(file, line + Math.max(0, at), NOTES);
    });
  }
  // The newest stands first, however they were written.
  extras.updates.sort((a, b) => b.time.localeCompare(a.time, "en"));
  extras.corrections.sort((a, b) => b.date.localeCompare(a.date, "en"));
  for (const id of used) {
    if (!extras.notes.has(id)) {
      throw new MarkdownError(
        file,
        placeOf(`[^${id}]`),
        `no line says [^${id}]: and the words of this note`,
      );
    }
  }
  for (const id of extras.notes.keys()) {
    if (!used.has(id)) {
      throw new MarkdownError(
        file,
        placeOf(`[^${id}]:`),
        `nothing in the text leads to the note ${id}`,
      );
    }
  }
  return { blocks, ...extras };
}

/** The lines of a file, whichever program wrote it. */
export const linesOf = (content: string) =>
  content
    .replace(/^\ufeff/, "")
    .replace(/\r\n?/g, "\n")
    .split("\n");

/** Stops at what only an article has a place for, so that it doesn't get lost in a letter or a brief. */
export function onlyText({ notes, corrections, updates }: Extras, file: string, line = 1): void {
  if (notes.size + corrections.length + updates.length === 0) return;
  throw new MarkdownError(file, line, "only an article has notes, corrections and updates");
}

/** Reads a whole file, with its head. */
export function readMarkdown(
  content: string,
  file: string,
  taken: readonly string[] = [],
): MarkdownFile {
  const lines = linesOf(content);
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end < 0) {
    throw new MarkdownError(file, 1, "it begins with a line of ---, its title, and --- again");
  }
  const head: Record<string, string> = {};
  const lineOf: Record<string, number> = {};
  for (const [i, line] of lines.slice(1, end).entries()) {
    if (!line.trim()) continue;
    const [, name, all = ""] = /^(\w+):(.*)$/.exec(line) ?? [];
    const value = all.trim();
    if (!name || !value) throw new MarkdownError(file, i + 2, `"name: words" should stand here`);
    if (head[name]) throw new MarkdownError(file, i + 2, `there are two lines with ${name}:`);
    head[name] = value.replace(/^(["'])(.*)\1$/, "$2");
    lineOf[name] = i + 2;
  }
  return { head, lineOf, ...readText(lines.slice(end + 1), file, end + 2, taken) };
}
