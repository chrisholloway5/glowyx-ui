import { headingId } from "glowyx-ui/heading-id";

/*
 * Reads the text of a file in content/. It knows little, and says so where something stands that it doesn't know:
 *
 *   ## Words          a heading, with an address of its own
 *   - words           a list
 *   > words           a quotation, and in its last line, after --, who says it: > -- Name | What they do
 *   **strong**, *slanted* and [words](/services/repairs)
 */

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "strong"; inside: Inline[] }
  | { kind: "em"; inside: Inline[] }
  | { kind: "link"; href: string; inside: Inline[] };

export type Block =
  | { kind: "heading"; line: number; id: string; text: string }
  | { kind: "paragraph"; line: number; inside: Inline[] }
  | { kind: "list"; line: number; items: Inline[][] }
  | { kind: "quote"; line: number; text: string; by: string[] };

const INLINE =
  /\\([*[\]\\])|\*\*(?=\S)(.+?)\*\*|\*(?=\S)(.+?)\*|\[((?:\\.|[^\]\\])+)\]\(([^()\s]+)\)/g;

export function readInline(text: string): Inline[] {
  const found: Inline[] = [];
  const add = (words: string) => {
    const last = found.at(-1);
    if (last?.kind === "text") last.text += words;
    else if (words) found.push({ kind: "text", text: words });
  };
  let from = 0;
  for (const match of text.matchAll(INLINE)) {
    const [all, sign, strong, em, words, href] = match;
    add(text.slice(from, match.index));
    from = match.index + all.length;
    if (sign) add(sign);
    else if (strong) found.push({ kind: "strong", inside: readInline(strong) });
    else if (em) found.push({ kind: "em", inside: readInline(em) });
    else if (words && href) found.push({ kind: "link", href, inside: readInline(words) });
  }
  add(text.slice(from));
  return found;
}

/** `wrong` makes the error for a line, counted from the first one here. */
export function readBlocks(
  lines: readonly string[],
  wrong: (line: number, what: string) => Error,
): Block[] {
  const blocks: Block[] = [];
  const ids = new Set<string>();
  const lineAt = (at: number) => lines[at] ?? "";
  const isOther = (line: string) => !line.trim() || /^(?:#|>|- )/.test(line);
  let at = 0;
  while (at < lines.length) {
    const from = at;
    const line = lineAt(at);
    if (!line.trim()) {
      at++;
      continue;
    }
    if (line.startsWith("#")) {
      const [, words] = /^## +(.+?)\s*$/.exec(line) ?? [];
      if (!words) throw wrong(at, "a heading begins with ## and a space");
      blocks.push({ kind: "heading", line: from, id: headingId(words, ids), text: words });
      at++;
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      while (lineAt(at).startsWith("- ") || (items.length > 0 && /^ +\S/.test(lineAt(at)))) {
        const own = lineAt(at);
        if (own.startsWith("- ")) items.push(own.slice(2).trim());
        else items[items.length - 1] += ` ${own.trim()}`;
        at++;
      }
      blocks.push({ kind: "list", line: from, items: items.map(readInline) });
      continue;
    }
    if (line.startsWith(">")) {
      const said: string[] = [];
      while (lineAt(at).startsWith(">")) said.push(lineAt(at++).slice(1).trim());
      const by = said.at(-1)?.startsWith("--") ? said.pop()?.slice(2).split("|") : [];
      blocks.push({
        kind: "quote",
        line: from,
        text: said.join(" ").trim(),
        by: (by ?? []).map((part) => part.trim()),
      });
      continue;
    }
    if (/^\s*(?:<[a-z!/]|\||```|!\[|\d+\. )/i.test(line))
      throw wrong(at, "a text here has paragraphs, headings, lists and quotations, and no more");
    do at++;
    while (!isOther(lineAt(at)));
    const words = lines.slice(from, at).map((each) => each.trim());
    blocks.push({ kind: "paragraph", line: from, inside: readInline(words.join(" ")) });
  }
  return blocks;
}
