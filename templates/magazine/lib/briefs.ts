import { headingId } from "glowyx-ui/heading-id";
import { pages } from "@/content/site";
import { articles, follow } from "./articles";
import { kept, read } from "./files";
import { type Block, MarkdownError, readText, wordsOf } from "./markdown";

const FILE = "content/briefs.md";

export interface Brief {
  id: string;
  href: string;
  title: string;
  /** The minute at which it came out. */
  published: string;
  blocks: Block[];
}

/** News of a line or three, from content/briefs.md, the newest first: a heading, the moment, and the words. */
export const briefs = kept((): Brief[] => {
  const source = read(FILE);
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const starts = lines.flatMap((line, at) => (/^## /.test(line) ? [at] : []));
  const byName = new Map(articles().map((piece) => [piece.id, piece]));
  const ids = new Set<string>();
  return starts
    .map((from, i): Brief => {
      const published = lines[from + 1]?.trim() ?? "";
      if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d(?:Z|[+-]\d\d:\d\d)?$/.test(published)) {
        throw new MarkdownError(
          FILE,
          from + 2,
          "below its title a brief has its moment: 2026-06-09T13:05",
        );
      }
      const [heading, ...blocks] = readText(
        [lines[from] ?? "", "", ...lines.slice(from + 2, starts[i + 1])],
        FILE,
        from + 1,
      ).blocks;
      follow(blocks, { file: FILE, source }, byName);
      const title = heading?.kind === "heading" ? wordsOf(heading.inside) : "";
      const id = headingId(title, ids);
      return { id, href: `${pages.briefs.href}#${id}`, title, published, blocks };
    })
    .sort((a, b) => b.published.localeCompare(a.published, "en"));
});
