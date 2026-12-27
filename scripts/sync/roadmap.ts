/**
 * The roadmap: ROADMAP.md, which people write, and what `npm run sync` counts for it: how far each goal
 * is, what is finished, begun and planned by name (scripts/roadmap), and what the version that is being
 * built holds and what of it is new. A release makes plain text of the latter (scripts/release/record.ts),
 * so a version that is out keeps its numbers. The wiki's page is a copy. docs/roadmap has a page for each
 * version to come, which says of every piece what it is.
 *
 * What is new gathers on a branch of its own, so `main` can't count it. Sync writes it down there, in
 * ready.json, and a branch where nothing is new shows what that file says.
 */
import { existsSync, readdirSync } from "node:fs";
import { join, posix } from "node:path";
import type { Kind, PageItem } from "../../apps/docs/src/content/item.ts";
import { hasPage, isDrawn, type ThemeSort, themeSort } from "../../apps/docs/src/content/kinds.ts";
import { styles as iconStyles } from "../icons/styles.ts";
import type { Library } from "../items/library.ts";
import { repo } from "../items/load.ts";
import { type Contents, contentsOf, lastRelease, RELEASED, stylesOf } from "../release/contents.ts";
import {
  day,
  type Goal,
  type GroupGoal,
  goalsTable,
  groupsTable,
  ICON_PAGE,
  iconPage,
  makingPart,
  PAGES,
  pageOf,
  planPart,
  readyPart,
  standing,
  stepsTable,
  versionPage,
} from "../roadmap/lists.ts";
import {
  byVersion,
  groupOf,
  groupTitle,
  isSmall,
  LATER,
  MAKING,
  type Names,
  newNames,
  type Piece,
  PLAN as PLAN_LIST,
  piecesOf,
  readMaking,
  readPlan,
  shelves,
  versionAfter,
} from "../roadmap/plan.ts";
import { countsOf, drawingFiles, iconsByCategory } from "./docs-lists.ts";
import { formatted } from "./files.ts";
import { anchor, groups, link, type Part, site } from "./front-pages.ts";
import { picks } from "./front-picks.ts";
import { Problems } from "./problems.ts";

export const ROADMAP = "ROADMAP.md";
export const WIKI_ROADMAP = "wiki/Roadmap.md";
/** How far the next version is, as it was counted where its parts gather. */
export const READY = "scripts/release/ready.json";
/** Where they gather. */
const GATHERS = "pieces";

const github = "https://github.com/chrisholloway5/glowyx-ui";
const docs = `${site}/docs`;
const number = (value: number) => value.toLocaleString("en-US");
const listed = (words: readonly string[]) => new Intl.ListFormat("en-GB").format(words);

const examplesOf = (item: PageItem) => ("examples" in item ? item.examples.length : 0);

/**
 * Links to so many pieces of a group: its picks, then those with the most examples, and of these the ones
 * with the shortest names, as a plain thing has a plain name.
 */
function some(
  group: string,
  items: readonly PageItem[],
  most: number,
  name: (item: PageItem) => string,
): string {
  const picked = (picks[group] ?? []).flatMap((pick) => items.find(({ id }) => id === pick) ?? []);
  const rest = items
    .filter((item) => !picked.includes(item))
    .sort((a, b) => examplesOf(b) - examplesOf(a) || a.title.length - b.title.length);
  return [...picked, ...rest].slice(0, most).map(name).join(", ");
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

/**
 * What this version brings, in a few words and in tables. Undefined when nothing is new. Before it is out,
 * the site has no page for a new piece and the wiki doesn't name it, so nothing leads there.
 */
export function roadmapSection(
  library: Library,
  version: string,
  isOut = true,
): { news: string; body: string } | undefined {
  const last = lastRelease(library);
  const name = isOut ? link : ({ title }: PageItem) => title;
  const { counts } = contentsOf(library, version);
  const known = new Set(Object.values(last.pieces).flat());
  const newOf = (items: readonly PageItem[]) => items.filter(({ id }) => !known.has(id));
  const counted = (items: readonly PageItem[]) => ({
    all: items.length,
    added: newOf(items).length,
  });
  const grown = (what: "looks" | "icons" | "styles" | "variables") => {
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

  // A small version may bring templates and little else, so they have a row of their own there.
  const templates: Row[] = isSmall(version)
    ? [
        {
          title: "Whole templates",
          to: `${docs}/templates/`,
          ...counted(of("template")),
          words: "A finished website or app to start from",
        },
      ]
    : [];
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
      words: `Among the new ones: ${some("hooks", newHooks, 4, name)}`,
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
  const news = [components, ...templates, ...others].filter(({ added }) => added);
  if (news.length === 0) return undefined;

  const byGroup = groups(drawn).map(({ id, title, href, own }) => ({
    title,
    to: href,
    ...counted(own),
    words: some(id, newOf(own), 6, name),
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
        [components, looks, ...templates, ...others, variables].filter(({ added }) => added !== 0),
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
      ...(isOut
        ? [`The [Component Catalogue](${github}/wiki/Component-Catalogue) names them all.`]
        : []),
    ].join("\n\n"),
  };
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
    kits: counts.kits ?? 0,
  };
}

type Tally = ReturnType<typeof tally>;

const words: Readonly<Record<keyof Tally, string>> = {
  components: "React components",
  templates: "whole templates",
  icons: "icons",
  fonts: "fonts",
  variables: "CSS variables",
  hooks: "hooks",
  themes: "themes",
  kits: "Figma kits",
};

/** How much there is more of each: "9 more icons and 1 more hook". */
function moreIn(ready: Tally, released: Tally): string {
  const more = (Object.keys(words) as (keyof Tally)[]).flatMap((what) => {
    const count = ready[what] - released[what];
    const name = count === 1 ? words[what].slice(0, -1) : words[what];
    return count > 0 ? [`${number(count)} more ${name}`] : [];
  });
  return listed(more);
}

interface Ready {
  version: string;
  counts: Tally;
  /** The names of what is new in it. */
  pieces: Names;
}

const releasedIds = (last: Contents) => new Set(Object.values(last.pieces).flat());

const noCounts = Object.fromEntries(Object.keys(words).map((what) => [what, 0])) as Tally;

/** What is ready for this version: counted when something of it is on this branch, and as noted when not. */
function readyFor(library: Library, version: string, isHere: boolean): Ready | undefined {
  if (isHere) {
    const { pieces, counts } = contentsOf(library, version);
    const names = newNames(library, releasedIds(lastRelease(library)));
    return { version, counts: tally(library, pieces, counts), pieces: names };
  }
  let noted: Partial<Ready>;
  try {
    noted = JSON.parse(library.read(READY));
  } catch {
    throw new Problems(
      `${READY}: isn't JSON any more. Take the side with the higher numbers, and run npm run sync.`,
    );
  }
  if (noted.version !== version || !noted.counts) return undefined;
  return { version, counts: { ...noCounts, ...noted.counts }, pieces: noted.pieces ?? {} };
}

/** The text of ready.json, which stays as it is on a branch where nothing is new. */
export function readyList(library: Library): string {
  const next = versionAfter(library, lastRelease(library).version);
  const isHere = roadmapSection(library, next) !== undefined;
  return isHere ? JSON.stringify(readyFor(library, next, true)) : library.read(READY);
}

const BEGUN = "## Started, not finished";
const PLAN = "## What comes next";
const OUT = "## What is out";
const PART = /<!-- *sync:next *-->[\s\S]*?<!-- *\/sync:next *-->/;
const EMPTY_PART = "<!-- sync:next -->\n<!-- /sync:next -->";
/** What a version's section has only until it is out: its pieces by name, the steps, and what it waits for. */
const PLANNED = /<!-- *sync:(plan-[\d.]+) *-->[\s\S]*?<!-- *\/sync:\1 *-->/g;
const WORK = /^#### (?:Step by step|Before it can go out)\n[\s\S]*?(?=^#### |^<!-- |$(?![\s\S]))/gm;

/** The page in pieces: each heading of the second or third level, with what is below it. */
const blocksOf = (page: string) => page.split(/^(?=#{2,3} )/m).map((block) => block.trim());

/** How many ticks a list has, and how many boxes. */
const ticks = (list: string) => ({
  all: list.match(/^- \[[ x]\] /gm)?.length ?? 0,
  done: list.match(/^- \[x\] /gm)?.length ?? 0,
});

/** How far a plan is, by its own points. The steps to them are counted where they are done. */
function progress(plan: string): string {
  const { all, done } = ticks(plan.replace(WORK, ""));
  if (done === 0) return "planned";
  return done < all ? `${done} of ${all} points finished` : "finished, not released yet";
}

/**
 * Every work that is begun, with how many of its steps are done, and the version it is for: its text says
 * that first, as "For 0.3.0". What has no such line isn't a work, and stands below them.
 */
function begunTable(page: string): string {
  const [, rest = ""] = page.split(new RegExp(`^${BEGUN}\n`, "m"));
  const [part = ""] = rest.split(/^## /m);
  const rows = blocksOf(part).flatMap((block) => {
    const title = block.match(/^### (.+)/)?.[1];
    const version = block.match(/^For (\d+\.\d+\.\d+)/m)?.[1];
    if (!title || !version) return [];
    const { all, done } = ticks(block);
    return [`| [${title}](${anchor(title)}) | ${version} | ${done} of ${all} |`];
  });
  if (rows.length === 0) return "";
  return ["| What | For | Steps done |", "|:---|:---|:---|", ...rows].join("\n");
}

/** Every version on the page, with where it stands: first those to come, then those that are out. */
function versionsTable(page: string, pieces: readonly Piece[]): string {
  const [plans = "", isOut = ""] = page.split(`\n${OUT}\n`);
  const rowsOf = (part: string, state: (block: string, i: number) => string, named: boolean) =>
    blocksOf(part)
      .filter((block) => /^### \d+\.\d/.test(block))
      .map((block, i) => {
        const title = block.replace(/^### |\n[\s\S]*/g, "");
        const [version] = title.split(":");
        const own = named ? pieces.filter((piece) => piece.version === version) : [];
        return `| [${title}](${anchor(title)}) | ${state(block, i)} | ${standing(own)} |`;
      });
  const rows = [
    ...rowsOf(plans, progress, true),
    ...rowsOf(isOut, (_, i) => (i === 0 ? "**out, the newest**" : "out"), false),
  ];
  return ["| Version | Where it stands | Its pieces by name |", "|:---|:---|:---|", ...rows].join(
    "\n",
  );
}

const goalTitles: Readonly<Record<keyof Tally, string>> = {
  components: "**React components**, with sections and pages to copy",
  templates: "**Whole templates**: a finished website or app to start from",
  icons: "**Icons**, each counted once, though every one comes in five styles",
  fonts: "**Fonts**, without the pairings",
  variables: "**CSS variables**: settings for colours, sizes and corners",
  kits: "**A Figma kit** for designers",
  themes: "**Themes**: ready-made looks",
  hooks: "**Hooks**: small helpers for developers",
};

/** The goals of the plan, with what there is, what is ready, and what is being made on branches. */
function goalsOf(
  library: Library,
  released: Tally,
  ready: Tally,
  pieces: readonly Piece[],
): Goal[] {
  const { goals } = readPlan(library);
  const { icons, kits } = readMaking(library);
  const made = (fits: (piece: Piece) => boolean) =>
    pieces.filter((piece) => (piece.state === "built" || piece.state === "begun") && fits(piece))
      .length;
  const isIn = (own: string) => (piece: Piece) => piece.group === own;
  const drawn = Object.values(icons).reduce((sum, count) => sum + count, 0);
  const more: Partial<Tally> = {
    components: made((piece) => piece.isReact),
    templates: made(isIn("templates")),
    icons: drawn - ready.icons,
    fonts: made(({ group }) => group.startsWith("fonts-") && group !== "fonts-pairing"),
    hooks: made(isIn("hooks")),
    themes: made(isIn("themes")),
    kits: kits - ready.kits,
  };
  return (Object.keys(goalTitles) as (keyof Tally)[]).flatMap((what) => {
    const [goal, version] = goals[what] ?? [];
    if (goal === undefined || version === undefined) return [];
    return [
      {
        title: goalTitles[what],
        released: released[what],
        ready: ready[what],
        made: ready[what] + Math.max(0, more[what] ?? 0),
        goal,
        version,
      },
    ];
  });
}

/** The React components by group: what is out and ready, what a version is to bring, and what is an idea. */
function groupGoals(
  library: Library,
  released: ReadonlySet<string>,
  pieces: readonly Piece[],
): GroupGoal[] {
  const out = library.items.filter(({ id }) => released.has(id)).map(groupOf);
  return readPlan(library).groups.map((name) => {
    const own = new Set(shelves[name] ?? [name]);
    const mine = pieces.filter((piece) => piece.isReact && own.has(piece.group));
    const ready = mine.filter(({ state }) => state === "ready").length;
    const ideas = mine.filter(({ version }) => version === LATER).length;
    return {
      ...{ title: shelves[name] ? name : groupTitle(name), ready, ideas },
      released: out.filter((group) => own.has(group)).length,
      planned: mine.length - ready - ideas,
    };
  });
}

/** What the page and those of docs/roadmap are made from. A release passes the version that it is. */
function standOf(library: Library, coming?: string) {
  const last = lastRelease(library);
  const next = coming ?? versionAfter(library, last.version);
  const section = roadmapSection(library, next, false);
  const ready = readyFor(library, next, section !== undefined);
  const pieces = piecesOf(library, {
    released: releasedIds(last),
    ready: ready?.pieces ?? {},
    last: last.version,
    next,
  });
  const versions = [...new Set(pieces.map(({ version }) => version))].sort(byVersion);
  return { last, next, section, ready, pieces, versions };
}

/** What sync writes between the marks of the page, by name. */
export function roadmapParts(library: Library): Record<string, Part> {
  const { last, next, section, ready, pieces, versions } = standOf(library);
  const released = tally(library, last.pieces, last.counts);
  const goals = goalsOf(library, released, ready?.counts ?? released, pieces);
  const groups = groupGoals(library, releasedIds(last), pieces);
  const steps = Object.entries(readPlan(library).steps).map(([what, by]) => ({
    title: goalTitles[what as keyof Tally].replace(/\*\*(.+?)\*\*.*/, "$1"),
    released: released[what as keyof Tally],
    by,
  }));
  const news = ready ? moreIn(ready.counts, released) : "";
  const page = library.read(ROADMAP);
  const { counted } = readMaking(library);
  const until = `Until it is out, \`npm install glowyx-ui\` gives you ${last.version}.`;
  return {
    version: { words: last.version },
    "next-version": { words: next },
    goals: { lines: goals.length > 0 ? goalsTable(goals, next) : "" },
    steps: {
      lines: steps.length > 0 ? stepsTable(steps, last.version) : "",
    },
    groups: { lines: groups.length > 0 ? groupsTable(groups, next) : "" },
    ideas: { words: number(pieces.filter(({ version }) => version === LATER).length) },
    versions: { lines: versionsTable(page, pieces) },
    begun: { lines: begunTable(page) },
    counted: { words: counted ? day(counted) : "" },
    finished: { lines: readyPart(pieces, next) },
    making: { lines: makingPart(library, pieces) },
    ...Object.fromEntries(
      versions.map((version) => [
        `plan-${version}`,
        { lines: planPart(pieces, version, released.components) },
      ]),
    ),
    next: {
      lines: ready
        ? [
            `**Ready so far, and not released yet${news && `: ${news}`}.** ${until}`,
            section?.body ??
              `They wait on a branch of their own, [\`${GATHERS}\`](${github}/tree/${GATHERS}).`,
          ].join("\n\n")
        : "",
    },
  };
}

export const isRoadmapPage = (path: string) => path.startsWith(`${PAGES}/`);

/** The pages of docs/roadmap that are there. */
export function roadmapFiles(): string[] {
  const folder = join(repo, PAGES);
  return existsSync(folder) ? readdirSync(folder).map((file) => `${PAGES}/${file}`) : [];
}

/** The pages of docs/roadmap, by path: one for each version to come, and one on the icons. */
export function roadmapPages(library: Library): Record<string, string> {
  const { pieces, versions } = standOf(library);
  const ids = new Set(drawingFiles(library).map((path) => posix.basename(path, ".json")));
  if (!existsSync(join(library.root, PLAN_LIST))) return {};
  const pages = versions.map((version) => [pageOf(version), versionPage(library, pieces, version)]);
  return {
    ...Object.fromEntries(pages),
    [ICON_PAGE]: iconPage(library, Object.fromEntries(iconsByCategory(library)), (id) =>
      ids.has(id),
    ),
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
function withRelease(
  page: string,
  version: string,
  { following, news, body = "" }: { following: string; news?: string; body?: string },
): string {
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
  const open = own.replace(WORK, "").match(/^- \[ \] .+$/gm);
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
    const next = at(`### ${following}`);
    if (next < 0) throw wrong(`has no section on ${following}. Put one below "${PLAN}".`);
    blocks[next] += `\n\n${EMPTY_PART}`;
  }
  const [heading = "", ...lines] = own.split("\n");
  const text = lines
    .join("\n")
    .replace(/^\*\*Goal:\*\* .*\n+/m, "")
    .replace(/^- \[x\] /gm, "- ")
    .replace(PLANNED, "")
    .replace(WORK, "")
    .replace(PART, () => body)
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd();
  const released = `${news ? `### ${version}: ${news}` : heading}\n${text}`;
  const out = at(OUT);
  const from = blocks.indexOf(own);
  const after = `${blocks
    .flatMap((block, i) => (i === out ? [block, released] : i === from ? [] : [block]))
    .join("\n\n")}\n`;
  // Links to the section follow its new heading.
  const linkOf = (block: string) => `](${anchor(block.replace(/^### |\n[\s\S]*/g, ""))})`;
  return after.replaceAll(linkOf(own), linkOf(released));
}

/**
 * The plan without what has come, and with the rest of this version in the next one. What has come is no longer
 * being made either: a helper has no place in released.json, so nothing else would say so.
 */
function planAfter(library: Library, version: string): [string, string][] {
  const plan = readPlan(library);
  const { ready } = standOf(library, version);
  const has = new Set(Object.values(ready?.pieces ?? {}).flatMap((own) => Object.keys(own)));
  const next = versionAfter(library, version);
  type Lists = Readonly<Record<string, Readonly<Record<string, unknown>>>>;
  const without = <T extends object>(own: T) =>
    Object.fromEntries(Object.entries(own).filter(([id]) => !has.has(id)));
  const later = (
    lists: Lists,
    rest: (own: object) => object,
    join: (a: object, b: object) => object,
  ) =>
    Object.entries(lists).reduce<Record<string, object>>((all, [planned, own]) => {
      const to = byVersion(planned, version) > 0 ? planned : next;
      const left = rest(own);
      if (Object.keys(left).length > 0) all[to] = join(all[to] ?? {}, left);
      return all;
    }, {});
  const groupsOf = (own: object) =>
    Object.fromEntries(
      Object.entries(own)
        .map(([group, names]) => [group, without(names)] as const)
        .filter(([, names]) => Object.keys(names).length > 0),
    );
  const joined = (a: object, b: object) => {
    const all: Record<string, object> = { ...a };
    for (const [group, names] of Object.entries(b)) all[group] = { ...all[group], ...names };
    return all;
  };
  const after = {
    ...plan,
    pieces: later(plan.pieces, groupsOf, joined),
    additions: without(plan.additions),
    variables: later(plan.variables, (own) => own, joined),
    templates: later(plan.templates, without, (a, b) => ({ ...a, ...b })),
  };
  const making = readMaking(library);
  const still = { ...making, built: groupsOf(making.built), begun: groupsOf(making.begun) };
  return [
    [PLAN_LIST, JSON.stringify(after)],
    ...(existsSync(join(library.root, MAKING))
      ? [[MAKING, JSON.stringify(still)] satisfies [string, string]]
      : []),
  ];
}

/**
 * What a release writes, by path. On the page the section on this version goes to those that are out, with
 * its numbers as plain text, which stays as it is when the library grows. So does its page in docs/roadmap,
 * with what came. The plan loses that, and released.json is the list from which the next version's news are
 * counted. Sync has to run afterwards.
 */
export function recordRelease(library: Library, version: string): [string, string][] {
  if (version === lastRelease(library).version) return [];
  const contents = JSON.stringify(contentsOf(library, version), null, 2);
  const section = roadmapSection(library, version);
  const page = library.read(ROADMAP);
  const following = versionAfter(library, version);
  const later = withRelease(page, version, { following, ...section });
  // What is ready comes with this version, whatever the plan says.
  const { pieces } = standOf(library, version);
  const isPlanned = section !== undefined && existsSync(join(library.root, PLAN_LIST));
  return [
    ...(later === page ? [] : [[ROADMAP, later] satisfies [string, string]]),
    ...(isPlanned
      ? [[pageOf(version), versionPage(library, pieces, version, true)] satisfies [string, string]]
      : []),
    ...formatted([[RELEASED, contents], ...(isPlanned ? planAfter(library, version) : [])]),
  ];
}
