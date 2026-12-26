/**
 * The roadmap: ROADMAP.md, which people write, and what `npm run sync` counts for it: how far each goal
 * is, and what the version that is being built holds and what of it is new. A release makes plain text of
 * the latter (scripts/release/record.ts), so a version that is out keeps its numbers. The wiki's page is a
 * copy.
 */
import type { Kind, PageItem } from "../../apps/docs/src/content/item.ts";
import { hasPage, isDrawn, type ThemeSort, themeSort } from "../../apps/docs/src/content/kinds.ts";
import { styles as iconStyles } from "../icons/styles.ts";
import type { Library } from "../items/library.ts";
import { type Contents, contentsOf, lastRelease, RELEASED, stylesOf } from "../release/contents.ts";
import { countsOf } from "./docs-lists.ts";
import { formatted } from "./files.ts";
import { anchor, groups, link, type Part, site } from "./front-pages.ts";
import { picks } from "./front-picks.ts";
import { Problems } from "./problems.ts";

export const ROADMAP = "ROADMAP.md";
export const WIKI_ROADMAP = "wiki/Roadmap.md";

const github = "https://github.com/chrisholloway5/glowyx-ui";
const docs = `${site}/docs`;
const number = (value: number) => value.toLocaleString("en-US");
const listed = (words: readonly string[]) => new Intl.ListFormat("en-GB").format(words);

const examplesOf = (item: PageItem) => ("examples" in item ? item.examples.length : 0);

/**
 * Links to so many pieces of a group: its picks, then those with the most examples, and of these the ones
 * with the shortest names, as a plain thing has a plain name.
 */
function some(group: string, items: readonly PageItem[], most: number): string {
  const picked = (picks[group] ?? []).flatMap((pick) => items.find(({ id }) => id === pick) ?? []);
  const rest = items
    .filter((item) => !picked.includes(item))
    .sort((a, b) => examplesOf(b) - examplesOf(a) || a.title.length - b.title.length);
  return [...picked, ...rest].slice(0, most).map(link).join(", ");
}

interface Row {
  title: string;
  /** Where the title leads. */
  to?: string;
  all: number;
  /** How many of them are new. Undefined when the last version didn't count them. */
  added: number | undefined;
  words: string;
}

const table = (titles: string, words: string, rows: readonly Row[]) =>
  [
    `| ${titles} | In all | New | ${words} |`,
    "|:---|---:|---:|:---|",
    ...rows.map(({ title, to, all, added, words }) => {
      const name = to ? `[${title}](${to})` : title;
      return `| ${name} | ${number(all)} | ${added === undefined ? "" : number(added)} | ${words} |`;
    }),
  ].join("\n");

/** What this version brings, in a few words and in tables. Undefined when nothing is new. */
export function roadmapSection(
  library: Library,
  version: string,
): { news: string; body: string } | undefined {
  const last = lastRelease(library);
  const { counts } = contentsOf(library, version);
  const known = new Set(Object.values(last.pieces).flat());
  const newOf = (items: readonly PageItem[]) => items.filter(({ id }) => !known.has(id));
  const counted = (items: readonly PageItem[]) => ({
    all: items.length,
    added: newOf(items).length,
  });
  const grown = (what: keyof typeof counts) => {
    const before = last.counts[what];
    return {
      all: counts[what],
      added: before === undefined ? undefined : Math.max(0, counts[what] - before),
    };
  };

  const pieces = library.items.filter(hasPage);
  const drawn = pieces.filter(isDrawn);
  const drawnBefore = (["component", "chart", "effect", "icon"] as const).flatMap(
    (kind) => last.pieces[kind] ?? [],
  );
  const of = (kind: Kind) => pieces.filter((item) => item.kind === kind);
  const themes = (sort: ThemeSort) => of("theme").filter(({ id }) => themeSort(id) === sort);
  const newHooks = newOf(of("hook"));
  const { kinds, pairings } = countsOf(library);

  const components: Row = {
    title: "Components, charts, effects and animated icons",
    to: `${docs}/components/`,
    ...counted(drawn),
    words: "Each with a live preview, its code, its props and accessibility notes",
  };
  const looks: Row = {
    title: "The same in every variant, size and state",
    ...grown("looks"),
    words: "Every combination that you can ask for with props",
  };
  const others: Row[] = [
    {
      title: "Icons",
      to: `${docs}/icons/`,
      ...grown("icons"),
      words: `Each in ${iconStyles.length} styles: ${listed(iconStyles)}`,
    },
    {
      title: "Hooks",
      to: `${docs}/hooks/`,
      ...counted(of("hook")),
      words: `Among the new ones: ${some("hooks", newHooks, 4)}`,
    },
    {
      title: "Sections",
      to: `${docs}/blocks/`,
      ...counted(of("block")),
      words: "Parts of a page and whole pages, to copy",
    },
    {
      title: "Themes",
      to: `${docs}/themes/`,
      ...counted(themes("theme")),
      words: "Colours, corners and shadows, for light and dark mode",
    },
    {
      title: "Theme presets",
      to: `${docs}/themes/#presets`,
      ...counted(themes("preset")),
      words: "One trait at a time, such as the corners, over any theme",
    },
    {
      title: "Theme modes",
      to: `${docs}/themes/#modes`,
      ...counted(themes("mode")),
      words: "Each a class that goes over any theme",
    },
    {
      title: "Fonts",
      to: `${docs}/fonts/`,
      ...counted(of("font")),
      words: `${number(kinds.font - pairings)} typefaces, and ${number(pairings)} pairings of them`,
    },
    {
      title: "Ready-made styles",
      to: `${docs}/themes/`,
      ...grown("styles"),
      words: listed(
        stylesOf(library).map(
          ({ id, title, count }) => `${count} [${title}](${docs}/themes/${id}/)`,
        ),
      ),
    },
  ];
  const variables: Row = {
    title: "CSS variables to set",
    to: `${docs}/variables/`,
    ...grown("variables"),
    words: "Colours, sizes, corners, shadows and motion, for the whole theme or for one component",
  };
  // Variants and variables grow with every change, so they are no news by themselves.
  const news = [components, ...others].filter(({ added }) => added);
  if (news.length === 0) return undefined;

  const byGroup = groups(drawn).map(({ id, title, href, own }) => ({
    title,
    to: href,
    ...counted(own),
    words: some(id, newOf(own), 6),
  }));
  const newGroups = byGroup.filter(({ added }) => added > 0);
  return {
    news: components.added
      ? `from ${number(drawnBefore.length)} components to ${number(drawn.length)}`
      : `more ${listed(news.map(({ title }) => title.toLowerCase()))}`,
    body: [
      // What has nothing new makes no row.
      table(
        `In ${version}`,
        "What they are",
        [components, looks, ...others, variables].filter(({ added }) => added !== 0),
      ),
      ...(newGroups.length > 0
        ? [
            `<details>\n<summary>${
              newGroups.length === byGroup.length
                ? `The ${number(drawn.length)} by group`
                : "The groups with something new"
            }</summary>`,
            table("Group", "Among the new ones", newGroups),
            "</details>",
          ]
        : []),
      `The [Component Catalogue](${github}/wiki/Component-Catalogue) names them all.`,
    ].join("\n\n"),
  };
}

/**
 * What the version that is being built will be called: a new component brings a note for a minor step in
 * .changeset/. A release passes the real version.
 */
function nextVersion(version: string): string {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
}

/** The numbers beside the goals: what a version holds of each, or the library as it is. */
function tally(
  library: Library,
  pieces: Readonly<Record<string, readonly string[] | undefined>>,
  counts: Contents["counts"],
) {
  const count = (kind: string, fits: (id: string) => boolean = () => true) =>
    pieces[kind]?.filter(fits).length ?? 0;
  const pairings = new Set(
    library.items.flatMap((item) => (item.kind === "font" && item.pairing ? [item.id] : [])),
  );
  return {
    // The sections to copy count as components here: each is a piece of its own, with a page of its own.
    components: ["component", "chart", "effect", "icon", "block"].reduce(
      (sum, kind) => sum + count(kind),
      0,
    ),
    templates: count("template"),
    icons: counts.icons ?? 0,
    fonts: count("font", (id) => !pairings.has(id)),
    variables: counts.variables ?? 0,
    hooks: count("hook"),
    themes: count("theme", (id) => themeSort(id) === "theme"),
  };
}

const PLAN = "## What comes next";
const OUT = "## What is out";
const PART = /<!-- *sync:next *-->[\s\S]*?<!-- *\/sync:next *-->/;
const EMPTY_PART = "<!-- sync:next -->\n<!-- /sync:next -->";

/** The page in pieces: each heading of the second or third level, with what is below it. */
const blocksOf = (page: string) => page.split(/^(?=#{2,3} )/m).map((block) => block.trim());

/** What sync writes between the marks of the page, by name. */
export function roadmapParts(library: Library): Record<string, Part> {
  const last = lastRelease(library);
  const next = nextVersion(last.version);
  const now = contentsOf(library, next);
  const numbers = (when: string, of: ReturnType<typeof tally>) =>
    Object.entries(of).map(([what, count]) => [`${what}-${when}`, { words: number(count) }]);

  const [, plan = ""] = library.read(ROADMAP).split(`\n${PLAN}\n`);
  const [planned = ""] = plan.split(`\n${OUT}\n`);
  const versions = [...planned.matchAll(/^### (\d+\.\d+.*)$/gm)].map(([, title = ""]) => title);

  const section = roadmapSection(library, next);
  return {
    version: { words: last.version },
    "next-version": { words: next },
    ...Object.fromEntries(numbers("released", tally(library, last.pieces, last.counts))),
    ...Object.fromEntries(numbers("ready", tally(library, now.pieces, now.counts))),
    versions: { lines: versions.map((title) => `- [${title}](${anchor(title)})`).join("\n") },
    next: {
      lines: section
        ? [
            `**Ready so far, and not released yet: ${section.news}.** Until it is out, \`npm install glowyx-ui\` gives you ${last.version}.`,
            section.body,
          ].join("\n\n")
        : "",
    },
  };
}

/** The wiki's page, from the text of ROADMAP.md: without the marks, and with links as the wiki has them. */
export const wikiRoadmap = (page: string) =>
  `<!-- Written by \`npm run sync\` from ROADMAP.md. Don't edit it. -->\n\n${page
    .replace(/<!-- *\/?sync:.*? *-->/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/\]\((?!https?:|#)/g, `](${github}/blob/main/`)
    .replaceAll(`](${github}/wiki/`, "](")}`;

/** The page once this version is out: its section stands among those that are, and says what it brought. */
function withRelease(page: string, version: string, news: string | undefined, body = ""): string {
  const wrong = (what: string) => new Problems(`${ROADMAP}: ${what}`);
  const blocks = blocksOf(page);
  const at = (heading: string) =>
    blocks.findIndex((block) => block === heading || new RegExp(`^${heading}(?::|\n)`).test(block));
  const own = blocks[at(`### ${version}`)];
  if (!own) {
    // A small repair may come without a plan.
    if (!news) return page;
    throw wrong(`has no section on ${version}. Put one below "${PLAN}".`);
  }
  if (at(OUT) < at(`### ${version}`)) throw wrong(`needs a heading "${OUT}" below the plans.`);
  const open = own.match(/^- \[ \] .+$/gm);
  if (open) {
    throw wrong(
      `${version} has entries without a tick. Tick what is in it, and move the rest to a later version:\n${open.join("\n")}`,
    );
  }
  if (news && !PART.test(own)) {
    throw wrong(
      `has no place for the numbers of ${version}. End its section with this:\n${EMPTY_PART}`,
    );
  }
  if (news) {
    const next = at(`### ${nextVersion(version)}`);
    if (next < 0)
      throw wrong(`has no section on ${nextVersion(version)}. Put one below "${PLAN}".`);
    blocks[next] += `\n\n${EMPTY_PART}`;
  }
  const [heading = "", ...lines] = own.split("\n");
  const text = lines
    .join("\n")
    .replace(/^\*\*Goal:\*\* .*\n+/m, "")
    .replace(/^- \[x\] /gm, "- ")
    .replace(PART, () => body);
  const released = `${news ? `### ${version}: ${news}` : heading}\n${text}`;
  const out = at(OUT);
  const from = blocks.indexOf(own);
  return `${blocks
    .flatMap((block, i) => (i === out ? [block, released] : i === from ? [] : [block]))
    .join("\n\n")}\n`;
}

/**
 * What a release writes, by path. On the page the section on this version goes to those that are out, with
 * its numbers as plain text, which stays as it is when the library grows. The other file is the list from
 * which the next version's news are counted. Sync has to run afterwards.
 */
export function recordRelease(library: Library, version: string): [string, string][] {
  if (version === lastRelease(library).version) return [];
  const contents = JSON.stringify(contentsOf(library, version), null, 2);
  const section = roadmapSection(library, version);
  const page = library.read(ROADMAP);
  const later = withRelease(page, version, section?.news, section?.body);
  return [
    ...(later === page ? [] : [[ROADMAP, later] satisfies [string, string]]),
    ...formatted([[RELEASED, contents]]),
  ];
}
