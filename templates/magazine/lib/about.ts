import { articles, follow, headingsOf } from "./articles";
import { kept, read } from "./files";
import { linesOf, onlyText, readText } from "./markdown";

const FILE = "content/about.md";
/** The parts that its page has beside this text. */
const OWN = ["people", "corrections", "corrections-title", "imprint", "imprint-title"];

/** What the paper says of itself, from content/about.md. */
export const aboutText = kept(() => {
  const source = read(FILE);
  const { blocks, ...extras } = readText(linesOf(source), FILE, 1, OWN);
  onlyText(extras, FILE);
  follow(blocks, { file: FILE, source }, new Map(articles().map((piece) => [piece.id, piece])));
  return blocks;
});

/** Its parts with ##, to which the foot of every page leads. */
export const aboutParts = () =>
  headingsOf({ blocks: aboutText() }).filter(({ level }) => level === 2);
