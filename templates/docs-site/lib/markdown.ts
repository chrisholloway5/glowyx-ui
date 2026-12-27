import { headingId } from "glowyx-ui/heading-id";

/*
 * Reads the Markdown of the handbook while the site is built. It knows what a handbook needs, and says in which
 * file and line something stands that it doesn't know, so nothing is left out in silence:
 *
 *   ## and ###          headings, with an address each
 *   - and 1.            lists, one in the other too
 *   ```js title="a.js"  code; `mark="2,4-6"` marks lines, `numbers` counts them
 *   ```js tab="Node"    code in several languages: blocks with `tab` that follow each other share a row of tabs
 *   > [!NOTE] Title     a note; also TIP, WARNING and CAUTION. Without a mark it is a quotation
 *   | a | b |           a table
 *   ![What](a.png "…")  a picture from public/pictures/, or a drawing: ![What](drawing:name "…")
 *   [words](2-x.md#y)   a link to another sheet, by its file; <https://…> is one that shows its address
 *   **strong**, *slanted* and `code`, the first two also with _
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong"; inside: Inline[] }
  | { kind: "em"; inside: Inline[] }
  | { kind: "link"; href: string; inside: Inline[] };

export interface CodeFile {
  code: string;
  language?: string;
  /** The name of the file, above the code. */
  title?: string;
  /** Its name in a row of tabs. */
  tab?: string;
  /** Lines to mark, such as "2,4-6". */
  mark?: string;
  numbers: boolean;
}

export type NoteTone = "note" | "tip" | "warning" | "caution";

export type Block =
  | { kind: "heading"; level: 2 | 3; id: string; inside: Inline[] }
  | { kind: "paragraph"; inside: Inline[] }
  | { kind: "list"; ordered: boolean; start: number; items: Block[][] }
  | { kind: "code"; files: CodeFile[] }
  | { kind: "note"; tone: NoteTone; title: Inline[]; inside: Block[] }
  | { kind: "quote"; inside: Block[] }
  | { kind: "picture"; src: string; alt: string; caption: Inline[] }
  | { kind: "table"; head: Inline[][]; numeric: boolean[]; rows: Inline[][][] };

/** A place in a file that the reader can't go on from. */
export class MarkdownError extends Error {
  constructor(file: string, line: number, what: string) {
    super(`${file}:${line}: ${what}`);
    this.name = "MarkdownError";
  }
}

const FENCE = /^(`{3,}|~{3,})\s*([\w+-]*)(.*)$/;
const HEADING = /^(#{1,6})\s+(.*?)(?:\s+#+)?\s*$/;
const POINT = /^( {0,3})([-*+]|\d{1,9}[.)])( +)(?=\S)/;
const PICTURE = /^!\[((?:\\.|[^\]\\])*)\]\((\S+?)(?:\s+"((?:\\.|[^"\\])*)")?\)\s*$/;
const NOTE = /^\[!(\w+)\]\s*(.*)$/;
const ROW = /^\s*\|.*\|\s*$/;
const RULE = /^\s*\|(?:\s*:?-+:?\s*\|)+\s*$/;
const TONES: readonly string[] = ["note", "tip", "warning", "caution"] satisfies NoteTone[];

const INLINE = new RegExp(
  [
    /\\([!-/:-@[-`{-~])/, // 1: a sign that means itself
    /(`+)([\s\S]*?[^`])\2(?!`)/, // 2, 3: code
    /\*\*(?=\S)([\s\S]*?\S)\*\*/, // 4: strong
    /\*(?=[^\s*])([\s\S]*?[^\s*])\*(?!\*)/, // 5: emphasis
    /\[((?:\\.|`[^`]*`|[^\]\\`])+)\]\(([^()\s]+)\)/, // 6, 7: a link
    /<(https?:\/\/[^\s<>]+)>/, // 8: an address that is its own words
    // The same with _, but not inside a name such as on_pen_change.
    /(?<![\p{L}\p{N}_])__(?=[^\s_])([\s\S]*?[^\s_])__(?![\p{L}\p{N}_])/u, // 9: strong
    /(?<![\p{L}\p{N}_])_(?=[^\s_])([\s\S]*?[^\s_])_(?![\p{L}\p{N}_])/u, // 10: emphasis
  ]
    .map(({ source }) => source)
    .join("|"),
  "gu",
);

export function readInline(text: string): Inline[] {
  const found: Inline[] = [];
  const add = (words: string) => {
    const last = found.at(-1);
    if (!words) return;
    if (last?.kind === "text") last.text += words;
    else found.push({ kind: "text", text: words });
  };
  let from = 0;
  for (const match of text.matchAll(INLINE)) {
    const [all, sign, , code, star, slant, words, href, address, line, low] = match;
    const [strong, em] = [star ?? line, slant ?? low];
    add(text.slice(from, match.index));
    from = match.index + all.length;
    if (sign) add(sign);
    else if (code) found.push({ kind: "code", text: code.replace(/^ (.*) $/, "$1") });
    else if (strong) found.push({ kind: "strong", inside: readInline(strong) });
    else if (em) found.push({ kind: "em", inside: readInline(em) });
    else if (words && href) found.push({ kind: "link", href, inside: readInline(words) });
    else if (address) {
      found.push({ kind: "link", href: address, inside: [{ kind: "text", text: address }] });
    }
  }
  add(text.slice(from));
  return found;
}

/** The words alone, for a search and for the name of a heading. */
export const wordsOf = (inside: readonly Inline[]): string =>
  inside.map((each) => ("text" in each ? each.text : wordsOf(each.inside))).join("");

/** The cells of a row of a table. A | in a cell is written \|. */
const cellsOf = (row: string) =>
  row
    .trim()
    .slice(1, -1)
    .split(/(?<!\\)\|/)
    .map((cell) => readInline(cell.trim().replaceAll("\\|", "|")));

export interface ReadOptions {
  /** Its name in what is said about a mistake. */
  file: string;
  /** The number of the first line. */
  line?: number;
  /** The addresses that headings of this page have already. */
  ids?: Set<string>;
}

export function readBlocks(
  lines: readonly string[],
  { file, line: first = 1, ids = new Set() }: ReadOptions,
): Block[] {
  const blocks: Block[] = [];
  let at = 0;
  const stop = (what: string, line = at): never => {
    throw new MarkdownError(file, first + line, what);
  };
  const lineAt = (index: number) => lines[index] ?? "";
  const inner = (part: readonly string[], from: number) =>
    readBlocks(part, { file, line: first + from, ids });

  while (at < lines.length) {
    const line = lineAt(at);
    if (!line.trim()) {
      at++;
      continue;
    }

    const fence = FENCE.exec(line);
    if (fence) {
      const [, mark = "", language, rest = ""] = fence;
      const from = at + 1;
      const isEnd = (text: string) => text.startsWith(mark) && !text.slice(mark.length).trim();
      let end = from;
      while (end < lines.length && !isEnd(lineAt(end))) end++;
      if (end === lines.length) stop("this block of code has no end");
      const said = Object.fromEntries(
        Array.from(rest.matchAll(/(\w+)(?:="([^"]*)")?/g), ([, key, value]) => [key, value ?? ""]),
      );
      const unknown = Object.keys(said).find(
        (key) => !["title", "tab", "mark", "numbers"].includes(key),
      );
      if (unknown) stop(`a block of code has title, tab, mark and numbers, but no "${unknown}"`);
      const { title, tab, mark: marked, numbers } = said;
      const code: CodeFile = {
        code: lines.slice(from, end).join("\n"),
        ...(language && { language }),
        ...(title && { title }),
        ...(tab && { tab }),
        ...(marked && { mark: marked }),
        numbers: numbers !== undefined,
      };
      at = end + 1;
      const before = blocks.at(-1);
      const joins = tab && before?.kind === "code" && before.files[0]?.tab;
      if (joins) before.files.push(code);
      else blocks.push({ kind: "code", files: [code] });
      continue;
    }

    const heading = HEADING.exec(line);
    if (heading) {
      const [, marks = "", words = ""] = heading;
      const level = marks.length;
      if (level === 1) stop("the title stands at the top of the file, so begin with ##");
      if (level > 3) stop("a sheet has headings with ## and ###, and none below them");
      const inside = readInline(words);
      const id = headingId(wordsOf(inside), ids);
      blocks.push({ kind: "heading", level: level === 2 ? 2 : 3, id, inside });
      at++;
      continue;
    }

    if (line.startsWith(">")) {
      const from = at;
      while (lineAt(at).startsWith(">")) at++;
      const inside = lines.slice(from, at).map((each) => each.replace(/^> ?/, ""));
      const note = NOTE.exec(inside[0] ?? "");
      if (note) {
        const [, name = "", title = ""] = note;
        const tone = name.toLowerCase();
        if (!TONES.includes(tone)) stop(`a note is NOTE, TIP, WARNING or CAUTION, and not ${name}`);
        blocks.push({
          kind: "note",
          tone: tone as NoteTone,
          title: readInline(title),
          inside: inner(inside.slice(1), from + 1),
        });
      } else blocks.push({ kind: "quote", inside: inner(inside, from) });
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
      blocks.push({
        kind: "list",
        ordered,
        start: Number.parseInt(point[2] ?? "1", 10) || 1,
        items,
      });
      continue;
    }

    if (ROW.test(line) && RULE.test(lineAt(at + 1))) {
      const head = cellsOf(line);
      const numeric = lineAt(at + 1)
        .trim()
        .slice(1, -1)
        .split("|")
        .map((cell) => cell.trim().endsWith(":"));
      const rows: Inline[][][] = [];
      for (at += 2; ROW.test(lineAt(at)); at++) {
        const cells = cellsOf(lineAt(at));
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
      blocks.push({ kind: "picture", src, alt, caption: readInline(caption) });
      at++;
      continue;
    }

    if (/^\s*<[a-z!/]/i.test(line)) stop("HTML isn't read here");
    if (/^\s*(?:-{3,}|\*{3,}|_{3,})\s*$/.test(line))
      stop("a heading parts a sheet, and no line does");
    if (/^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)+\|?\s*$/.test(lineAt(at + 1)))
      stop("a row of a table begins and ends with |");
    if (/^\s*\|/.test(line))
      stop("a table begins with its head, and below that stands | --- | with as many parts");
    if (/^\[[^\]]+\]:\s/.test(line))
      stop("write the address of a link behind its words: [words](address)");
    const from = at;
    const begins = (text: string) =>
      !text.trim() || FENCE.test(text) || HEADING.test(text) || /^>/.test(text) || POINT.test(text);
    do at++;
    while (!begins(lineAt(at)));
    const words = lines.slice(from, at).map((each) => each.trim());
    blocks.push({ kind: "paragraph", inside: readInline(words.join(" ")) });
  }
  return blocks;
}

export interface MarkdownFile {
  /** What stands between the two lines of --- at its top, by name. */
  head: Record<string, string>;
  /** The text below, as it was written. */
  text: string;
  blocks: Block[];
}

/** Reads a whole file, with its head. */
export function readMarkdown(content: string, file: string): MarkdownFile {
  const lines = content.replace(/\r\n?/g, "\n").split("\n");
  const end = lines.indexOf("---", 1);
  if (lines[0] !== "---" || end < 0) {
    throw new MarkdownError(file, 1, "it begins with a line of ---, its title, and --- again");
  }
  const head: Record<string, string> = {};
  for (const [i, line] of lines.slice(1, end).entries()) {
    const [, name, value] = /^(\w+):\s*(.*?)\s*$/.exec(line) ?? [];
    if (!name || !value) throw new MarkdownError(file, i + 2, `"name: words" should stand here`);
    head[name] = value.replace(/^"(.*)"$/, "$1");
  }
  const body = lines.slice(end + 1);
  return {
    head,
    text: `${body.join("\n").trim()}\n`,
    blocks: readBlocks(body, { file, line: end + 2 }),
  };
}
