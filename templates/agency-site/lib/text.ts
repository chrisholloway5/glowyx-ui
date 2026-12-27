import { headingId } from "glowyx-ui/heading-id";

/*
 * Reads the text of a file in content/. It knows little, and says so where something stands that it doesn't know:
 *
 *   ## Words          a heading, with an address of its own
 *   - words           a list
 *   > words           a quotation, and in its last line, after --, who says it: > -- Name | What they do
 *   **strong**, *slanted* and [words](/services/repairs)
 *
 * A \ before a sign means the sign itself: 3 \* 4. The facts at the top of a file are plain words, and know the \ too.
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
  /\\([*[\]\\<`_|~&])|\*\*(?=\S)(.+?)\*\*|\*(?=\S)(.+?)\*|\[((?:\\.|[^\]\\])+)\]\(([^()\s]+)\)/g;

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

/** What begins a line in other files of this kind, and means nothing here. */
const STRANGE_LINE = /^\s*(?:<[a-z!/]|\||```|~~~|!\[|\d{1,2}[.)] |[*+-] |-{3,}\s*$|={3,}\s*$)/i;
/** What is left of a text without its signs, and has some all the same: one without its end, or one unknown here. */
const STRANGE =
  /\*|`|~~|\\(?:\s|$)|<\/?[a-z!][^>]*>|&(?:[a-z]{2,8}|#\d+|#x[\da-f]+);|\]\(|\]\[|!\[|\[\^|^\[[ x]\] |(?<![\p{L}\p{N}])_\S(?:.*\S)?_(?![\p{L}\p{N}])/iu;

/** Stands for what is read already. No keyboard writes it. */
const HELD = "\uE000";

function hasStrange(text: string): boolean {
  let isStrange = false;
  const rest = text.replace(INLINE, (_all, sign, strong, em, words) => {
    if (!sign && hasStrange(strong ?? em ?? words)) isStrange = true;
    return sign ? "" : HELD;
  });
  return isStrange || STRANGE.test(rest) || rest.includes(`!${HELD}`);
}

/** Words that have nothing strong or slanted and no link, without the \ before a sign. Nothing where they have. */
export function plainWords(text: string): string | undefined {
  if (hasStrange(text)) return undefined;
  const parts = readInline(text);
  if (parts.some(({ kind }) => kind !== "text")) return undefined;
  return parts.map((each) => (each.kind === "text" ? each.text : "")).join("");
}

/** Every link in these, and the block in which it stands. */
export function linksIn(blocks: readonly Block[]): { block: Block; href: string }[] {
  const within = (all: readonly Inline[]): string[] =>
    all.flatMap((each) =>
      each.kind === "text"
        ? []
        : [...(each.kind === "link" ? [each.href] : []), ...within(each.inside)],
    );
  return blocks.flatMap((block) => {
    const inside =
      block.kind === "paragraph" ? block.inside : block.kind === "list" ? block.items.flat() : [];
    return within(inside).map((href) => ({ block, href }));
  });
}

/** `wrong` makes the error for a line, counted from the first one here. */
export function readBlocks(
  lines: readonly string[],
  wrong: (line: number, what: string) => Error,
): Block[] {
  const blocks: Block[] = [];
  // The pages have these already.
  const ids = new Set(["main", "began", "jobs"]);
  const lineAt = (at: number) => lines[at] ?? "";
  const isOther = (line: string) => !line.trim() || /^(?:#|>|- )/.test(line);
  /** Words that may hold what is strong, slanted or a link. */
  const read = (text: string, line: number) => {
    if (hasStrange(text))
      throw wrong(
        line,
        "a sign here has no end or no meaning. For the sign itself write \\ before it",
      );
    return readInline(text);
  };
  const plain = (text: string, line: number) => {
    const words = plainWords(text);
    if (words === undefined)
      throw wrong(line, "headings and quotations have plain words, and nothing strong or slanted");
    return words;
  };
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
      const text = plain(words, from);
      blocks.push({ kind: "heading", line: from, id: headingId(text, ids), text });
      at++;
      continue;
    }
    if (line.startsWith("- ")) {
      const items: string[] = [];
      const lineOf: number[] = [];
      while (lineAt(at).startsWith("- ") || (items.length > 0 && /^\s+\S/.test(lineAt(at)))) {
        const own = lineAt(at);
        if (/^\s+- /.test(own)) throw wrong(at, "a list here has no list in it");
        if (own.startsWith("- ")) {
          items.push(own.slice(2).trim());
          lineOf.push(at);
        } else items[items.length - 1] += ` ${own.trim()}`;
        at++;
      }
      blocks.push({
        kind: "list",
        line: from,
        items: items.map((item, nth) => read(item, lineOf[nth] ?? from)),
      });
      continue;
    }
    if (line.startsWith(">")) {
      const said: string[] = [];
      while (lineAt(at).startsWith(">")) said.push(lineAt(at++).slice(1).trim());
      const by = said.at(-1)?.startsWith("--") ? said.pop()?.slice(2).split("|") : [];
      blocks.push({
        kind: "quote",
        line: from,
        text: plain(said.join(" ").trim(), from),
        by: (by ?? []).map((part) => part.trim()),
      });
      continue;
    }
    do {
      if (STRANGE_LINE.test(lineAt(at)))
        throw wrong(at, "a text here has paragraphs, headings, lists and quotations, and no more");
      at++;
    } while (!isOther(lineAt(at)));
    const words = lines.slice(from, at).map((each) => each.trim());
    blocks.push({ kind: "paragraph", line: from, inside: read(words.join(" "), from) });
  }
  return blocks;
}
