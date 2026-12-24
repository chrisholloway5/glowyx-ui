/** What the front pages say about the whole library. The rest of them is written by people. */
import type { Item, PageItem } from "../../apps/docs/src/content/item.ts";
import {
  categories,
  type ItemCategory,
  itemHref,
  kinds,
} from "../../apps/docs/src/content/kinds.ts";
import type { Library } from "../items/library.ts";
import { countsOf } from "./docs-lists.ts";

const site = "https://chrisholloway5.github.io/glowyx-ui";

/** How many pieces of a category a README names before it says how many more there are. */
const NAMED = 12;

/** What stands between a pair of marks: a few words of a sentence, or lines of their own. */
export type Part = { words: string } | { lines: string };

/** Every category that has pieces, in order, with them. */
function groups(items: readonly Item[]) {
  return Object.entries(categories).flatMap(([category, title]) => {
    const own = items.filter(
      (item): item is PageItem => item.kind !== "lib" && item.category === category,
    );
    return own.length > 0 ? [{ category: category as ItemCategory, title, own }] : [];
  });
}

const link = (item: PageItem) => `[${item.title}](${site}${itemHref(item)})`;

/** A category's pieces in one line. */
function named(
  { category, own }: ReturnType<typeof groups>[number],
  say: (item: PageItem) => string,
): string {
  const line = own.slice(0, NAMED).map(say).join(", ");
  if (own.length <= NAMED) return line;
  // Each folder of the docs has a page that lists its pieces, by category.
  const pages = new Map<string, { title: string; more: number }>();
  for (const { kind } of own.slice(NAMED)) {
    const { page = "", title } = kinds[kind];
    const known = pages.get(page) ?? { title, more: 0 };
    pages.set(page, { ...known, more: known.more + 1 });
  }
  const rest = Array.from(pages, ([page, { title, more }]) => {
    const address = `${site}/docs/${page}/#${category}`;
    return {
      alone: `[and ${more} more](${address})`,
      among: `${more} under [${title}](${address})`,
    };
  });
  const [only] = rest;
  if (only && rest.length === 1) return `${line} ${only.alone}`;
  return `${line}, and more: ${rest.map(({ among }) => among).join(", ")}`;
}

/** Keeps a sentence inside its cell of a table, and what looks like a tag in sight. */
const cell = (text: string) => text.replaceAll("|", "\\|").replaceAll("<", "&lt;");

/** The parts of each front page, by the page's path and the part's name. */
export function pageParts({ items }: Pick<Library, "items">): Record<string, Record<string, Part>> {
  const { components, looks } = countsOf({ items });
  const number = (value: number) => value.toLocaleString("en-US");
  const counts = {
    components: { words: `${number(components)} components` },
    looks: { words: `${number(looks)} components and variants` },
  };
  const rows = groups(items);
  const table = rows.map(
    (group) => `| ${group.title}&nbsp;(${group.own.length}) | ${named(group, link)} |`,
  );
  const list = rows.map(
    (group) => `- **${group.title}** (${group.own.length}): ${named(group, ({ title }) => title)}`,
  );
  const sections = rows.map(({ title, own }) =>
    [
      `## ${title}`,
      "",
      "| Name | What it is |",
      "|---|---|",
      ...own.map((item) => `| ${link(item)} | ${cell(item.description)} |`),
    ].join("\n"),
  );
  return {
    "README.md": {
      ...counts,
      groups: { lines: ["| Group | What is in it |", "|:---|:---|", ...table].join("\n") },
    },
    "packages/ui/README.md": { ...counts, groups: { lines: list.join("\n") } },
    "wiki/Home.md": counts,
    "wiki/Component-Catalogue.md": { catalogue: { lines: sections.join("\n\n") } },
  };
}

/**
 * Writes the parts between their marks, `<!-- sync:name -->` and `<!-- /sync:name -->`. A name may
 * stand on a page more than once. What isn't between marks stays as it is.
 */
export function fill(
  text: string,
  parts: Readonly<Record<string, Part>>,
): { text: string; problems: string[] } {
  const problems: string[] = [];
  const marks = [...text.matchAll(/<!-- *(\/?)sync:(.*?) *-->/g)];
  let filled = "";
  let copied = 0;
  for (let i = 0; i < marks.length; i++) {
    const mark = marks[i];
    if (!mark) break;
    const [whole, end, name = ""] = mark;
    const part = Object.hasOwn(parts, name) ? parts[name] : undefined;
    if (end) {
      problems.push(`the mark sync:${name} ends without a start`);
      continue;
    }
    if (!part) {
      problems.push(`no part is called sync:${name}. It has ${Object.keys(parts).join(", ")}`);
      // Its own end isn't a second mistake.
      if (marks[i + 1]?.[1] && marks[i + 1]?.[2] === name) i++;
      continue;
    }
    const next = marks[i + 1];
    if (!next?.[1] || next[2] !== name) {
      problems.push(`the mark sync:${name} has no end`);
      continue;
    }
    i++;
    const start = mark.index + whole.length;
    if ("words" in part) {
      // Markdown takes a line that starts with a comment for HTML, and shows its links as they're typed.
      const before = text.slice(text.lastIndexOf("\n", mark.index) + 1, mark.index);
      const outside = before.split("-->").map((piece) => piece.split("<!--", 1)[0]);
      if (!/[\p{L}\p{N}]/u.test(outside.join(""))) {
        problems.push(`the mark sync:${name} starts its line: put a word before it`);
      }
    }
    filled += text.slice(copied, start);
    filled += "words" in part ? part.words : `\n\n${part.lines}\n\n`;
    copied = next.index;
  }
  return { text: filled + text.slice(copied), problems };
}
