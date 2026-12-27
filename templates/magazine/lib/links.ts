import { addressOf } from "@/content/paper";
import { aboutText } from "./about";
import { articles } from "./articles";
import { briefs } from "./briefs";
import { read } from "./files";
import { letters } from "./letters";
import { type Block, eachInline, MarkdownError } from "./markdown";

/** Every text that comes from a file, with the name of that file. */
const texts = (): { file: `content/${string}`; blocks: readonly Block[] }[] => [
  ...articles().map(({ id, blocks, notes, corrections, updates }) => ({
    file: `content/articles/${id}.md` as const,
    blocks: [
      ...blocks,
      ...[...corrections, ...updates].flatMap(({ inside }) => inside),
      ...[...notes.values()].map((inside): Block => ({ kind: "paragraph", inside })),
    ],
  })),
  ...letters().map(({ number, blocks }) => ({
    file: `content/letters/${number}.md` as const,
    blocks,
  })),
  { file: "content/briefs.md", blocks: briefs().flatMap(({ blocks }) => blocks) },
  { file: "content/about.md", blocks: aboutText() },
];

/**
 * Stops the build at a link to a page of this site that isn't there, such as [Marta](/writers/mata). Those to an
 * article by its file are checked where the file is read. An address with an ending, as of a feed, is no page.
 */
export function checkLinks(pages: readonly string[]): void {
  const known = new Set(pages);
  const root = addressOf("/");
  for (const { file, blocks } of texts()) {
    eachInline(blocks, (link) => {
      if (link.kind !== "link" || !link.href.startsWith(root)) return;
      const [path = ""] = link.href.split(/[?#]/);
      if (known.has(path) || /\.\w+$/.test(path)) return;
      const written = link.href.slice(root.length - 1);
      const line = read(file).split(`](${written})`)[0]?.split("\n").length ?? 1;
      throw new MarkdownError(file, line, `no page of this site has the address ${written}`);
    });
  }
}
