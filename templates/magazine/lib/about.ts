import { articles, follow } from "./articles";
import { kept, read } from "./files";
import { readText } from "./markdown";

const FILE = "content/about.md";

/** What the paper says of itself, from content/about.md. */
export const aboutText = kept(() => {
  const source = read(FILE);
  const { blocks } = readText(source.replace(/\r\n?/g, "\n").split("\n"), FILE, 1);
  follow(blocks, { file: FILE, source }, new Map(articles().map((piece) => [piece.id, piece])));
  return blocks;
});
