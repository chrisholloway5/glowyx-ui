import { headingId } from "glowyx-ui/heading-id";
import { now } from "@/content/paper";
import { pages } from "@/content/site";
import { articles, follow } from "./articles";
import { kept, read } from "./files";
import {
  type Block,
  isMoment,
  linesOf,
  MarkdownError,
  onlyText,
  readText,
  wordsOf,
} from "./markdown";
import { momentOf } from "./moments";

const FILE = "content/briefs.md";

export interface Brief {
  id: string;
  href: string;
  title: string;
  /** The minute at which it came out. */
  published: string;
  blocks: Block[];
}

/**
 * News of a line or three, from content/briefs.md, the newest first: a heading, the moment, and the words. One with
 * a moment to come waits for the first build after it.
 */
export const briefs = kept((): Brief[] => {
  const source = read(FILE);
  const lines = linesOf(source);
  const starts = lines.flatMap((line, at) => (/^## /.test(line) ? [at] : []));
  const byName = new Map(articles().map((piece) => [piece.id, piece]));
  const ids = new Set(["main"]);
  const above = lines.slice(0, starts[0]).findIndex((line) => line.trim());
  if (above >= 0) {
    throw new MarkdownError(
      FILE,
      above + 1,
      "every brief begins with its title: ## The road is open",
    );
  }
  return starts
    .map((from, i): Brief => {
      const published = lines[from + 1]?.trim() ?? "";
      if (!isMoment(published)) {
        throw new MarkdownError(
          FILE,
          from + 2,
          "below its title a brief has its moment: 2026-06-09T13:05",
        );
      }
      const own = [lines[from] ?? "", "", ...lines.slice(from + 2, starts[i + 1])];
      const text = readText(own, FILE, from + 1);
      onlyText(text, FILE, from + 1);
      const [heading, ...blocks] = text.blocks;
      follow(blocks, { file: FILE, source }, byName);
      const title = heading?.kind === "heading" ? wordsOf(heading.inside) : "";
      const id = headingId(title, ids);
      return { id, href: `${pages.briefs.href}#${id}`, title, published, blocks };
    })
    .filter(({ published }) => momentOf(published) <= momentOf(now))
    .sort((a, b) => momentOf(b.published).localeCompare(momentOf(a.published), "en"));
});
