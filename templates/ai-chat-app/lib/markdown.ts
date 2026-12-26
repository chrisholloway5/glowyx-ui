/*
 * Reads the Markdown that an assistant writes into a tree, which components/markdown.tsx draws. There is no HTML in that
 * tree and no way to put any in: a tag in the text is letters like all others.
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "code"; text: string }
  | { kind: "strong" | "em" | "del"; inside: Inline[] }
  /** The address as it was written: whether it is safe is asked where the link is drawn. */
  | { kind: "link"; href: string; inside: Inline[] }
  | { kind: "source"; index: number }
  | { kind: "break" };

export type Block =
  | { kind: "paragraph"; inside: Inline[] }
  | { kind: "heading"; level: number; inside: Inline[] }
  | { kind: "code"; language: string; text: string }
  | { kind: "quote"; inside: Block[] }
  | { kind: "list"; start: number | null; items: Block[][] }
  | { kind: "table"; head: Inline[][]; sides: ("start" | "center" | "end")[]; rows: Inline[][][] }
  | { kind: "rule" };

/** How deep a list or a quote can stand in another. What is deeper is text, so that nobody can choke the page. */
const DEEP = 8;

const fence = /^ {0,3}(`{3,}|~{3,})([^`]*)$/;
const heading = /^ {0,3}(#{1,6})\s+([\s\S]*)$/;
/** The hashes that may close a heading. Without a space before them they are a part of it, as in C#. */
const hashes = /(?:^|\s)#+$/;
const rule = /^ {0,3}(?:(?:\*\s*){3,}|(?:-\s*){3,}|(?:_\s*){3,})$/;
const quote = /^ {0,3}>\s?/;
const item = /^( {0,3})([-*+]|\d{1,9}[.)])(\s+)(?=\S)/;
const divider = /^\s*(?:\|\s*)?:?-+:?\s*(?:\|\s*:?-+:?\s*)*(?:\|\s*)?$/;
const halfDivider = /^[\s|:-]*$/;

/** `isOpen`: more may follow, or was to. A table that has only begun is one already, and no row of bars. */
export function blocksOf(markdown: string, isOpen = false): Block[] {
  const lines = markdown.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  return read(lines, 0, isOpen);
}

function read(lines: readonly string[], depth: number, isOpen = false): Block[] {
  const blocks: Block[] = [];
  let words: string[] = [];
  const endOfText = () => {
    if (words.length > 0) blocks.push({ kind: "paragraph", inside: inlinesOf(words.join("\n")) });
    words = [];
  };

  for (let at = 0; at < lines.length; at++) {
    const line = lines[at] ?? "";
    if (!line.trim()) {
      endOfText();
      continue;
    }

    const [, marks = "", about = ""] = fence.exec(line) ?? [];
    if (marks) {
      endOfText();
      const inside: string[] = [];
      const isEnd = (text: string) =>
        text.trim().length >= marks.length &&
        !text
          .trim()
          .split(marks[0] ?? "")
          .join("");
      for (at++; at < lines.length && !isEnd(lines[at] ?? ""); at++) inside.push(lines[at] ?? "");
      const [language = ""] = about.trim().split(/\s/, 1);
      blocks.push({ kind: "code", language: language.toLowerCase(), text: inside.join("\n") });
      continue;
    }

    const title = heading.exec(line);
    if (title) {
      endOfText();
      blocks.push({
        kind: "heading",
        level: title[1]?.length ?? 1,
        inside: inlinesOf((title[2] ?? "").trimEnd().replace(hashes, "").trimEnd()),
      });
      continue;
    }

    if (rule.test(line)) {
      endOfText();
      blocks.push({ kind: "rule" });
      continue;
    }

    if (depth < DEEP && quote.test(line)) {
      endOfText();
      const inside: string[] = [];
      for (; at < lines.length && quote.test(lines[at] ?? ""); at++)
        inside.push((lines[at] ?? "").replace(quote, ""));
      at--;
      blocks.push({ kind: "quote", inside: read(inside, depth + 1) });
      continue;
    }

    if (depth < DEEP && item.test(line)) {
      endOfText();
      const [list, last] = readList(lines, at, depth);
      blocks.push(list);
      at = last;
      continue;
    }

    if (words.length === 0 && line.includes("|") && divider.test(lines[at + 1] ?? "")) {
      const head = cellsOf(line);
      const sides = cellsOf(lines[at + 1] ?? "").map((cell) =>
        cell.endsWith(":") ? (cell.startsWith(":") ? "center" : "end") : "start",
      );
      if (head.length === sides.length) {
        const rows: Inline[][][] = [];
        for (at += 2; at < lines.length && (lines[at] ?? "").includes("|"); at++) {
          // One that is too short stays so. To fill it would let a few letters make a million cells.
          const cells = cellsOf(lines[at] ?? "").slice(0, head.length);
          rows.push(cells.map((cell) => inlinesOf(cell)));
        }
        at--;
        blocks.push({ kind: "table", head: head.map((cell) => inlinesOf(cell)), sides, rows });
        continue;
      }
    }

    // A row of bars that nothing but a part of the line below it follows.
    const isBegun = isOpen && at + 2 >= lines.length && halfDivider.test(lines[at + 1] ?? "");
    if (isBegun && words.length === 0 && line.trimStart().startsWith("|")) {
      const head = cellsOf(line).map((cell) => inlinesOf(cell));
      const sides = head.map(() => "start" as const);
      if (head.some((cell) => cell.length > 0))
        blocks.push({ kind: "table", head, sides, rows: [] });
      break;
    }

    words.push(line.replace(/^\s+/, ""));
  }
  endOfText();
  return blocks;
}

/** The list that begins in this line, and the line that it ends in. */
function readList(lines: readonly string[], from: number, depth: number): [Block, number] {
  const kindOf = (mark: string) => (/\d/.test(mark) ? mark.slice(-1) : mark);
  const [, , first = ""] = item.exec(lines[from] ?? "") ?? [];
  const items: string[][] = [];
  let room = 0;
  let last = from;
  for (let at = from; at < lines.length; at++) {
    const line = lines[at] ?? "";
    const mark = item.exec(line);
    const indent = line.search(/\S/);
    if (indent < 0) {
      // A blank line ends the list, unless something of it follows.
      const next = lines[at + 1] ?? "";
      const isMore =
        next.search(/\S/) >= room || kindOf(item.exec(next)?.[2] ?? "") === kindOf(first);
      if (!isMore) break;
      items.at(-1)?.push("");
    } else if (mark && (items.length === 0 || indent < room)) {
      if (kindOf(mark[2] ?? "") !== kindOf(first)) break;
      // Text that stands far to the right of its mark is still text, and no block of code.
      room = (mark[1]?.length ?? 0) + (mark[2]?.length ?? 0) + Math.min(mark[3]?.length ?? 1, 4);
      items.push([line.slice(room).trimStart()]);
    } else if (indent >= room) {
      items.at(-1)?.push(line.slice(room));
    } else if (
      lines[at - 1]?.trim() &&
      !fence.test(line) &&
      !heading.test(line) &&
      !quote.test(line)
    ) {
      // The rest of a sentence that somebody didn't indent.
      items.at(-1)?.push(line.trimStart());
    } else break;
    last = at;
  }
  const start = /^\d/.test(first) ? Number.parseInt(first, 10) : null;
  return [{ kind: "list", start, items: items.map((each) => read(each, depth + 1)) }, last];
}

/** The cells of a row. A bar with a backslash before it, or in code, is a letter. */
function cellsOf(line: string): string[] {
  const cells: string[] = [""];
  let isCode = false;
  const text = line
    .trim()
    .replace(/^\|/, "")
    .replace(/(?<!\\)\|$/, "");
  for (let at = 0; at < text.length; at++) {
    const letter = text[at] ?? "";
    if (letter === "`") isCode = !isCode;
    if (letter === "\\" && text[at + 1] === "|") {
      cells[cells.length - 1] += "|";
      at++;
    } else if (letter === "|" && !isCode) cells.push("");
    else cells[cells.length - 1] += letter;
  }
  return cells.map((cell) => cell.trim());
}

const special = /[\\`*_~[!<\n]|https?:\/\//g;
const marksOf = /(\*\*|__|~~|\*|_)/y;
const link =
  /!?\[((?:[^[\]\\]|\\.|\[[^[\]]*\])*)\]\(\s{0,9}<?([^\s<>()]*(?:\([^\s()]*\)[^\s<>()]*)*)>?(?:\s{1,9}["'(][^)]{0,500})?\s{0,9}\)/y;
const source = /\[\^(\d{1,4})\]/y;
const bareLink = /https?:\/\/[^\s<>"'`]+/y;
const angled = /<(https?:\/\/[^\s<>]+|[\w.+-]+@[\w-]+\.[\w.-]+)>/y;
const address = /^\s*(?:https?:\/\/|www\.)\S+\s*$/i;
const lineBreak = /<br\s*\/?>/iy;

const matchAt = (pattern: RegExp, text: string, at: number) => {
  pattern.lastIndex = at;
  return pattern.exec(text);
};
/** Within the words of a link there is no other one, and no source. */
const withoutLinks = (parts: readonly Inline[]): Inline[] =>
  parts.flatMap((part): Inline[] => {
    if (part.kind === "source") return [];
    if (part.kind === "link") return withoutLinks(part.inside);
    return "inside" in part ? [{ ...part, inside: withoutLinks(part.inside) }] : [part];
  });
const isWord = (letter: string | undefined) => letter !== undefined && /[\p{L}\p{N}]/u.test(letter);

export function inlinesOf(text: string, depth = 0): Inline[] {
  const parts: Inline[] = [];
  let words = "";
  const add = (part?: Inline) => {
    if (words) parts.push({ kind: "text", text: words });
    words = "";
    if (part) parts.push(part);
  };
  /** Marks that have no other one after this place, so that nobody looks for it again and again. */
  const alone = new Set<string>();

  let at = 0;
  while (at < text.length) {
    special.lastIndex = at;
    const next = special.exec(text)?.index ?? text.length;
    words += text.slice(at, next);
    at = next;
    if (at >= text.length) break;
    const letter = text[at] ?? "";

    if (letter === "\\") {
      const after = text[at + 1] ?? "";
      if (after === "\n") add({ kind: "break" });
      else words += /[!-/:-@[-`{-~]/.test(after) ? after : `\\${after}`;
      at += 2;
      continue;
    }

    if (letter === "\n") {
      if (words.endsWith("  ")) {
        words = words.trimEnd();
        add({ kind: "break" });
      } else words += " ";
      at++;
      continue;
    }

    if (letter === "`") {
      const marks = /^`+/.exec(text.slice(at, at + 40))?.[0] ?? "`";
      const end = alone.has(marks) ? -1 : endOfCode(text, marks, at + marks.length);
      if (end < 0) {
        alone.add(marks);
        words += marks;
        at += marks.length;
      } else {
        add({ kind: "code", text: text.slice(at + marks.length, end).replace(/^ (.+) $/, "$1") });
        at = end + marks.length;
      }
      continue;
    }

    if (letter === "[" || letter === "!") {
      const cited = matchAt(source, text, at);
      if (cited) {
        // Behind the last word without a space, so that it never begins a line.
        words = words.trimEnd();
        add({ kind: "source", index: Number(cited[1]) });
        at += cited[0].length;
        continue;
      }
      const found = depth < DEEP ? matchAt(link, text, at) : null;
      if (found) {
        // A picture is named and linked, and never loaded: its address can tell others who reads this.
        const [, name = "", href = ""] = found;
        // Words that are an address could name another place than the one that the link leads to.
        const inside =
          !name || address.test(name)
            ? [{ kind: "text" as const, text: href }]
            : withoutLinks(inlinesOf(name, depth + 1));
        add({ kind: "link", href, inside });
        at += found[0].length;
        continue;
      }
    }

    if (letter === "<") {
      const broken = matchAt(lineBreak, text, at);
      const angle = broken ? null : matchAt(angled, text, at);
      if (broken) add({ kind: "break" });
      if (angle?.[1]) {
        const href = angle[1].includes("://") ? angle[1] : `mailto:${angle[1]}`;
        add({ kind: "link", href, inside: [{ kind: "text", text: angle[1] }] });
      }
      const length = (broken ?? angle)?.[0].length ?? 0;
      if (length > 0) {
        at += length;
        continue;
      }
    }

    if (letter === "h") {
      const [found = ""] = matchAt(bareLink, text, at) ?? [];
      // The full stop belongs to the sentence, and a bracket that was opened before it, too.
      let length = found.length;
      while (/[.,;:!?*_~]/.test(found.charAt(length - 1))) length--;
      let href = found.slice(0, length);
      if (href.endsWith(")") && !href.includes("(")) href = href.slice(0, -1);
      if (href) add({ kind: "link", href, inside: [{ kind: "text", text: href }] });
      // Nothing follows the two strokes, so it is a word.
      else words += letter;
      at += href.length || 1;
      continue;
    }

    const [marks = ""] = matchAt(marksOf, text, at) ?? [];
    if (marks && depth < DEEP) {
      const end = alone.has(marks) ? -1 : endOfMarks(text, marks, at);
      if (end > 0) {
        const kind = marks === "~~" ? "del" : marks.length === 2 ? "strong" : "em";
        add({ kind, inside: inlinesOf(text.slice(at + marks.length, end), depth + 1) });
        at = end + marks.length;
        continue;
      }
      if (end < 0) alone.add(marks);
      words += marks;
      at += marks.length;
      continue;
    }

    words += letter;
    at++;
  }
  add();
  return parts;
}

function endOfCode(text: string, marks: string, from: number): number {
  for (let end = text.indexOf(marks, from); end >= 0; end = text.indexOf(marks, end + 1)) {
    if (text[end + marks.length] !== "`" && text[end - 1] !== "`") return end;
  }
  return -1;
}

/** Where what these marks open ends: 0 when they open nothing, and -1 when nothing after them closes any. */
function endOfMarks(text: string, marks: string, at: number): number {
  const first = text[at + marks.length];
  if (!first || /\s/.test(first)) return 0;
  // Within a word they are a part of it, as in snake_case.
  if (marks.startsWith("_") && isWord(text[at - 1])) return 0;
  let end = text.indexOf(marks, at + marks.length + 1);
  for (; end >= 0; end = text.indexOf(marks, end + 1)) {
    const before = text[end - 1] ?? "";
    const after = text[end + marks.length];
    if (/\s/.test(before) || before === "\\") continue;
    if (marks.startsWith("_") && isWord(after)) continue;
    if (marks.length === 1) {
      // One of two, which are another mark.
      if (after === marks) {
        end++;
        continue;
      }
      if (before === marks) continue;
    } else if (after === marks[0]) end++;
    return end;
  }
  return -1;
}
