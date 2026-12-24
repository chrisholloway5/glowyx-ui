/**
 * The roadmap's section on the version that is being built: what the library holds, and what of it is
 * new. `npm run sync` writes it into wiki/Roadmap.md until a release turns it into plain text
 * (scripts/release/record.ts), so a version that is out keeps its numbers.
 */
import type { Kind, PageItem } from "../../apps/docs/src/content/item.ts";
import { hasPage, isDrawn, type ThemeSort, themeSort } from "../../apps/docs/src/content/kinds.ts";
import { styles as iconStyles } from "../icons/styles.ts";
import type { Library } from "../items/library.ts";
import { contentsOf, lastRelease, RELEASED, stylesOf } from "../release/contents.ts";
import { countsOf, drawingFiles } from "./docs-lists.ts";
import { formatted } from "./files.ts";
import { groups, link, type Part, site } from "./front-pages.ts";
import { picks } from "./front-picks.ts";
import { Problems } from "./problems.ts";

export const ROADMAP = "wiki/Roadmap.md";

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

/** The section on this version: its heading, and what is below it. Undefined when nothing is new. */
export function roadmapSection(
  library: Library,
  version: string,
): { heading: string; body: string } | undefined {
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
      words: `${number(drawingFiles(library).length)} drawings, each in ${iconStyles.length} styles: ${listed(iconStyles)}`,
    },
    {
      title: "Hooks",
      to: `${docs}/hooks/`,
      ...counted(of("hook")),
      words:
        newHooks.length > 0
          ? `Among the new ones: ${some("hooks", newHooks, 4)}`
          : `Such as ${some("hooks", of("hook"), 4)}`,
    },
    {
      title: "Templates",
      to: `${docs}/blocks/`,
      ...counted(of("block")),
      words: "Sections and whole pages to copy",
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
      words: `One trait at a time, over any theme: ${themes("preset").map(link).join(", ")}`,
    },
    {
      title: "Theme modes",
      to: `${docs}/themes/#modes`,
      ...counted(themes("mode")),
      words: `Each a class that goes over any theme: ${themes("mode").map(link).join(", ")}`,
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
    heading: `## ${version}: ${
      components.added
        ? `from ${number(drawnBefore.length)} components to ${number(drawn.length)}`
        : `more ${listed(news.map(({ title }) => title.toLowerCase()))}`
    }`,
    body: [
      // One piece that was there before makes no row: a title is in the plural.
      table(
        `In ${version}`,
        "What they are",
        [components, looks, ...others, variables].filter(({ all, added }) => all > 1 || added),
      ),
      ...(newGroups.length > 0
        ? [
            newGroups.length === byGroup.length
              ? `The ${number(drawn.length)} by group:`
              : "The groups with something new:",
            table("Group", "Among the new ones", newGroups),
          ]
        : []),
      "The [Component Catalogue](Component-Catalogue) names them all.",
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

/**
 * The section in two forms, of which the page holds one between marks: `release` reads as on the day the
 * version is out, `next` says that it isn't. Both are empty while nothing is new.
 */
export function roadmapParts(library: Library): Record<"release" | "next", Part> {
  const { version } = lastRelease(library);
  const section = roadmapSection(library, nextVersion(version));
  if (!section) return { release: { lines: "" }, next: { lines: "" } };
  const { heading, body } = section;
  const notYet = `**Not released yet.** Until it is, \`npm install glowyx-ui\` gives you ${version}.`;
  return {
    release: { lines: [heading, body].join("\n\n") },
    next: { lines: [heading, notYet, body].join("\n\n") },
  };
}

const PART = /<!-- *sync:(release|next) *-->[\s\S]*?<!-- *\/sync:\1 *-->/;
const EMPTY_PART = "<!-- sync:next -->\n<!-- /sync:next -->";

/**
 * What a release writes, by path. On the page the section on this version becomes plain text, which stays
 * as it is when the library grows, and the part for the next version goes below it. The other file is the
 * list from which that version's news are counted.
 */
export function recordRelease(library: Library, version: string): [string, string][] {
  if (version === lastRelease(library).version) return [];
  const contents = JSON.stringify(contentsOf(library, version), null, 2);
  const files = formatted([[RELEASED, contents]]);
  const section = roadmapSection(library, version);
  if (!section) return files;

  const page = library.read(ROADMAP);
  const part = PART.exec(page);
  if (!part) {
    throw new Problems(
      `${ROADMAP}: has no part for ${version}. Put this where its section goes:\n${EMPTY_PART}`,
    );
  }
  const below = page.slice(part.index + part[0].length);
  // Up to the next heading it is what somebody wrote about this version, beside its numbers.
  const heading = below.search(/^## /m);
  const [own, rest] = heading < 0 ? [below, ""] : [below.slice(0, heading), below.slice(heading)];
  const above = `${page.slice(0, part.index)}${section.heading}\n\n${section.body}${own.trimEnd()}`;
  return [[ROADMAP, `${[above, EMPTY_PART, rest].join("\n\n").trimEnd()}\n`], ...files];
}
