import type { VersionId } from "@/content/product";
import { type Sheet, sheetsOf } from "@/lib/handbook";
import { type Block, wordsOf } from "@/lib/markdown";
import type { Entry } from "@/lib/search";

/** All that can be read in some blocks, code too. */
function textOf(blocks: readonly Block[]): string {
  const words = blocks.map((block): string => {
    if (block.kind === "list") return block.items.map(textOf).join(" ");
    if (block.kind === "code") return block.files.map(({ code }) => code).join(" ");
    if (block.kind === "note") return `${wordsOf(block.title)} ${textOf(block.inside)}`;
    if (block.kind === "quote") return textOf(block.inside);
    if (block.kind === "picture") return wordsOf(block.caption);
    if (block.kind === "table") {
      return [block.head, ...block.rows].map((row) => row.map(wordsOf).join(" ")).join(" ");
    }
    return wordsOf(block.inside);
  });
  return words.join(" ").replace(/\s+/g, " ").trim();
}

function entriesOf({ title, description, number, href, blocks }: Sheet): Entry[] {
  const entries: Entry[] = [{ title, number, href, text: description }];
  let start = 0;
  const close = (end: number) => {
    const last = entries.at(-1);
    if (last) last.text = `${last.text} ${textOf(blocks.slice(start, end))}`.trim();
  };
  for (const [i, block] of blocks.entries()) {
    if (block.kind !== "heading") continue;
    close(i);
    start = i + 1;
    const heading = wordsOf(block.inside);
    entries.push({ title, number, heading, href: `${href}#${block.id}`, text: "" });
  }
  close(blocks.length);
  return entries;
}

/** The words of a version, part by part, for its search in the browser. */
export const searchIndex = (version: VersionId): Entry[] => sheetsOf(version).flatMap(entriesOf);
