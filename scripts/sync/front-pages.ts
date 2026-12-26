/** What the front pages say about the whole library. The rest of them is written by people. */
import type { Item, PageItem } from "../../apps/docs/src/content/item.ts";
import {
  categories,
  hasPage,
  isDrawn,
  itemHref,
  kinds,
} from "../../apps/docs/src/content/kinds.ts";
import { allPages } from "../../apps/docs/src/content/pages.ts";
import type { Library } from "../items/library.ts";
import { countsOf, drawingFiles } from "./docs-lists.ts";
import { picks } from "./front-picks.ts";

export const site = "https://glowyx-ui.com";

/** How many pieces of a group a README names. The group's own link leads to all of them. */
const NAMED = 8;

/** What stands between a pair of marks: a few words of a sentence, or lines of their own. */
export type Part = { words: string } | { lines: string };

const { hooks, ...others } = categories;

/**
 * The heading of each group, in order: the categories, with the fonts by themselves. Among so many of
 * them nobody would find the rest of Typography.
 */
const titles: Readonly<Record<string, string>> = {
  ...others,
  // Most of these are files of classes, such as shadows.
  themes: "Themes and styles",
  fonts: "Fonts and pairings",
  hooks,
};

interface Group {
  id: string;
  title: string;
  /** The page of the site that shows all of it. Undefined until the site has it. */
  href: string | undefined;
  own: readonly PageItem[];
}

/** Every group that has pieces, in order, with them. */
export function groups(items: readonly Item[]): Group[] {
  const pieces = items.filter(hasPage);
  const pages = new Set(allPages(items).flatMap(({ path, soon }) => (soon ? [] : [path])));
  return Object.entries(titles).flatMap(([id, title]) => {
    const own = pieces.filter(
      ({ kind, category }) => (kind === "font" ? "fonts" : category) === id,
    );
    const [first] = own;
    if (!first) return [];
    const page = isDrawn(first) ? `categories/${id}` : kinds[first.kind].page;
    const path = `/docs/${page}/` as const;
    return [{ id, title, href: pages.has(path) ? `${site}${path}` : undefined, own }];
  });
}

const linked = (words: string, href: string | undefined) => (href ? `[${words}](${href})` : words);

export const link = (item: PageItem) => `[${item.title}](${site}${itemHref(item)})`;

/** The pieces of a group that a README names: its picks, then the first of the list. */
function named({ id, own }: Group): readonly PageItem[] {
  const picked = (picks[id] ?? []).flatMap((pick) => own.find((item) => item.id === pick) ?? []);
  const inOrder = [...picked, ...own.filter((item) => !picked.includes(item))];
  // One left over takes less room than a word about it.
  return own.length > NAMED + 1 ? inOrder.slice(0, NAMED) : inOrder;
}

/** A small picture of a count, for the top of a README. It leads to the page that shows what was counted. */
function badge({ words }: { words: string }, page: string): string {
  const [value = "", ...what] = words.split(" ");
  const told = [what.join(" "), value].map(encodeURIComponent).join("-");
  return `[![${words}](https://img.shields.io/badge/${told}-7c3aed)](${site}/docs/${page}/)`;
}

/** Keeps a sentence inside its cell of a table, and what looks like a tag in sight. */
const cell = (text: string) => text.replaceAll("|", "\\|").replaceAll("<", "&lt;");

/** The address that GitHub gives a heading, on its own page. */
export const anchor = (title: string) =>
  `#${title
    .toLowerCase()
    .replace(/[^\w\s-]/g, "")
    .replace(/\s/g, "-")}`;

/** The parts of each front page, by the page's path and the part's name. */
export function pageParts({
  items,
  files,
}: Pick<Library, "items" | "files">): Record<string, Record<string, Part>> {
  const { components, looks, kinds: ofKind, pairings } = countsOf({ items });
  const count = (value: number, what: string) => ({
    words: `${value.toLocaleString("en-US")} ${what}`,
  });
  const counts = {
    components: count(components, "components"),
    looks: count(looks, "components and variants"),
    charts: count(ofKind.chart, "charts"),
    effects: count(ofKind.effect, "effects"),
    "animated-icons": count(ofKind.icon, "animated icons"),
    icons: count(drawingFiles({ files }).length, "icons"),
    fonts: count(ofKind.font - pairings, "fonts"),
    pairings: count(pairings, "pairings"),
    hooks: count(ofKind.hook, "hooks"),
  };
  const badges = {
    lines: [
      badge(counts.components, "components"),
      badge(counts.charts, "categories/charts"),
      badge(counts.effects, "components"),
      badge(counts.icons, "icons"),
      badge(counts["animated-icons"], "categories/icons"),
      badge(counts.fonts, "fonts"),
      badge(counts.hooks, "hooks"),
    ].join("\n"),
  };
  const all = groups(items);
  const table = all.map((group) => {
    const { title, href, own } = group;
    // On one line, or it makes a row of one line higher.
    const heading = `${title} (${own.length})`.replaceAll(" ", "&nbsp;");
    return `| ${linked(heading, href)} | ${named(group).map(link).join(", ")} |`;
  });
  const list = all.map((group) => {
    const { title, href, own } = group;
    const names = named(group).map((item) => item.title);
    return `- ${linked(`**${title}** (${own.length})`, href)}: ${names.join(", ")}`;
  });
  const contents = all.map(({ title, own }) => `[${title}](${anchor(title)}) (${own.length})`);
  const sections = all.map(({ title, own }) =>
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
      badges,
      groups: { lines: ["| Group | For example |", "|:---|:---|", ...table].join("\n") },
    },
    "packages/ui/README.md": { ...counts, badges, groups: { lines: list.join("\n") } },
    "wiki/Home.md": counts,
    "wiki/Component-Catalogue.md": {
      ...counts,
      contents: { lines: contents.join(" ·\n") },
      catalogue: { lines: sections.join("\n\n") },
    },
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
    if ("words" in part) filled += part.words;
    else filled += part.lines ? `\n\n${part.lines}\n\n` : "\n";
    copied = next.index;
  }
  return { text: filled + text.slice(copied), problems };
}
