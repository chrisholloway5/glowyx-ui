/** What the roadmap says by itself: the goals in numbers, and the names of all that is ready, begun and planned. */
import type { Library } from "../items/library.ts";
import {
  byVersion,
  groupTitle,
  LATER,
  type Names,
  type Piece,
  readIcons,
  readMaking,
  readPlan,
  type State,
  shelves,
  type Template,
} from "./plan.ts";

/** The folder of the pages that name every piece of a version. */
export const PAGES = "docs/roadmap";
export const ICON_PAGE = `${PAGES}/icons.md`;
export const pageOf = (version: string) => `${PAGES}/${version}.md`;

const REQUEST =
  "https://github.com/chrisholloway5/glowyx-ui/issues/new?template=component_request.yml";
const FIRST_LINE = "<!-- Written by `npm run sync` from scripts/roadmap. Don't edit it. -->";
const number = (value: number) => value.toLocaleString("en-US");
/** With a small first letter, for the middle of a line. */
const lower = (text: string) => text.replace(/^./, (first) => first.toLowerCase());
/** Keeps what looks like a tag in sight. */
const plain = (text: string) => text.replaceAll("<", "&lt;");
export const day = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    dateStyle: "long",
    timeZone: "UTC",
  });

const isMade = ({ state }: Piece) => state === "built" || state === "begun";
const stands = {
  finished: ({ state }: Piece) => state === "ready",
  "being made": isMade,
  "to come": ({ state }: Piece) => state === "planned",
};

const isFont = ({ group }: Piece) => group.startsWith("fonts-");

/**
 * The counts of these pieces in words: "3 finished, 1 being made, 12 to come". What there is none of is
 * left out. Fonts come by the hundred, so beside other pieces they stand apart.
 */
export function standing(pieces: readonly Piece[]): string {
  const count = (own: readonly Piece[], what = "") =>
    Object.entries(stands)
      .map(([words, fits]) => [own.filter(fits).length, words] as const)
      .filter(([all]) => all > 0)
      .map(([all, words]) => `${number(all)} ${what}${words}`);
  const fonts = pieces.filter(isFont);
  const others = pieces.filter((piece) => !isFont(piece));
  if (others.length === 0) return count(fonts).join(", ");
  return [...count(others), ...count(fonts, "fonts and pairings ")].join(", ");
}

const folded = (title: string, body: string) =>
  `<details>\n<summary>${title}</summary>\n\n${body}\n\n</details>`;

const byName = (a: Piece, b: Piece) => a.name.localeCompare(b.name, "en");

/** The pieces of each shelf, for those that have some. */
const onShelves = (pieces: readonly Piece[]) =>
  Object.entries(shelves)
    .map(([shelf, groups]) => ({
      shelf,
      groups: groups
        .map((group) => ({
          group,
          own: pieces.filter((piece) => piece.group === group).sort(byName),
        }))
        .filter(({ own }) => own.length > 0),
    }))
    .filter(({ groups }) => groups.length > 0);

/** The names alone, folded, by shelf and group. */
export const names = (pieces: readonly Piece[]): string =>
  onShelves(pieces)
    .map(({ shelf, groups }) => {
      const all = groups.reduce((count, { own }) => count + own.length, 0);
      const listOf = (own: readonly Piece[]) => own.map(({ name }) => plain(name)).join(", ");
      const [first] = groups;
      return folded(
        `${shelf}: ${number(all)}`,
        first &&
          groups.length === 1 &&
          first.own.length === all &&
          shelf === groupTitle(first.group)
          ? listOf(first.own)
          : groups.map(({ group, own }) => `- **${groupTitle(group)}:** ${listOf(own)}`).join("\n"),
      );
    })
    .join("\n\n");

/** How many of each shelf are finished, begun and planned. */
const table = (pieces: readonly Piece[]) =>
  [
    "| | Finished | Being made | To come |",
    "|:---|---:|---:|---:|",
    ...onShelves(pieces).map(({ shelf, groups }) => {
      const own = groups.flatMap((one) => one.own);
      const cells = Object.values(stands).map((fits) => number(own.filter(fits).length));
      return `| ${shelf} | ${cells.join(" | ")} |`;
    }),
  ].join("\n");

export interface Goal {
  /** What the row counts, in Markdown. */
  title: string;
  released: number;
  ready: number;
  /** With what is on branches and not checked yet. */
  made: number;
  goal: number;
  /** The version that shall reach it. */
  version: string;
}

/** Ten squares: full ones for what is finished, striped ones for what is being made. */
function bar({ ready, made, goal }: Goal): string {
  const squares = (count: number) => Math.min(10, Math.floor((count / goal) * 10));
  const full = squares(ready);
  const striped = squares(Math.max(ready, made)) - full;
  return `${"■".repeat(full)}${"▨".repeat(striped)}${"□".repeat(10 - full - striped)}`;
}

/** The goals, each with how far it is. */
export const goalsTable = (goals: readonly Goal[], next: string): string =>
  [
    `| | Released | Finished for ${next} | Being made | Together | Goal | Version | Finished in all |`,
    "|:---|---:|---:|---:|---:|---:|:---|:---|",
    ...goals.map((one) => {
      const { title, released, ready, made, goal, version } = one;
      const more = (count: number) => (count > 0 ? `+${number(count)}` : "0");
      const cells = [
        title,
        number(released),
        more(ready - released),
        more(made - ready),
        `**${number(Math.max(ready, made))}**`,
        goal === 1 ? "1" : `${number(goal)} or more`,
        version || "not set",
        `${Math.floor((ready / goal) * 100)}\u00a0% \`${bar(one)}\``,
      ];
      return `| ${cells.join(" | ")} |`;
    }),
  ].join("\n");

/** What each version on the way shall have of each: one column for a version, and one for the newest that is out. */
export function stepsTable(
  steps: readonly { title: string; released: number; by: Readonly<Record<string, number>> }[],
  last: string,
): string {
  // What a version that is out was to have is of no use any more, beside what it has.
  const versions = [...new Set(steps.flatMap(({ by }) => Object.keys(by)))]
    .filter((version) => byVersion(version, last) > 0)
    .sort(byVersion);
  return [
    `| | ${last}, out | ${versions.join(" | ")} |`,
    `|:---|---:|${versions.map(() => "---:|").join("")}`,
    ...steps.map(({ title, released, by }) => {
      const cells = versions.map((version) => (by[version] ? number(by[version]) : ""));
      return `| ${title} | ${number(released)} | ${cells.join(" | ")} |`;
    }),
  ].join("\n");
}

export interface GroupGoal {
  /** The group or the shelf, in words. */
  title: string;
  released: number;
  ready: number;
  /** With a version in the plan, begun or not. */
  planned: number;
  /** With a name, and without a version. */
  ideas: number;
}

/** The React components by group: what there is, what the versions to come bring, and what is only an idea. */
export function groupsTable(rows: readonly GroupGoal[], next: string): string {
  const all = rows.reduce(
    (sum, row) => ({
      title: "**Together**",
      released: sum.released + row.released,
      ready: sum.ready + row.ready,
      planned: sum.planned + row.planned,
      ideas: sum.ideas + row.ideas,
    }),
    { title: "", released: 0, ready: 0, planned: 0, ideas: 0 },
  );
  return [
    `| Group | Released | Finished for ${next} | Planned for a version | Together | Ideas without a version |`,
    "|:---|---:|---:|---:|---:|---:|",
    ...[...rows, all].map(({ title, released, ready, planned, ideas }) => {
      const cells = [
        title,
        number(released),
        ready > 0 ? `+${number(ready)}` : "0",
        planned > 0 ? `+${number(planned)}` : "0",
        `**${number(released + ready + planned)}**`,
        number(ideas),
      ];
      return `| ${cells.join(" | ")} |`;
    }),
  ].join("\n");
}

/** What is finished and waits for the next version. */
export function readyPart(pieces: readonly Piece[], next: string): string {
  const own = pieces.filter(stands.finished);
  if (own.length === 0) return "";
  const count = own.length === 1 ? "1 piece waits" : `${number(own.length)} pieces wait`;
  return `**${count} for ${next}.** [The page on ${next}](${pageOf(next)}) says of each what it is.\n\n${names(own)}`;
}

const stages: Readonly<Record<"built" | "begun", string>> = {
  built: "Built, and waiting for a second look",
  begun: "Begun, and not finished",
};

/** What is on branches of its own, with a few words on each. Fonts are too many for that. */
export function makingPart(library: Library, pieces: readonly Piece[]): string {
  const made = pieces.filter(isMade);
  const { counted } = readMaking(library);
  if (made.length === 0 || !counted) return "";
  const parts = Object.entries(stages).flatMap(([state, title]) => {
    const own = made.filter((piece) => piece.state === (state as State));
    const others = own.filter((piece) => !isFont(piece));
    const fonts = own.filter(isFont);
    return [
      ...(others.length > 0
        ? [
            folded(
              `${title}: ${number(others.length)}`,
              onShelves(others).flatMap(linesOf).join("\n"),
            ),
          ]
        : []),
      ...(fonts.length > 0
        ? [folded(`Fonts, ${title.toLowerCase()}: ${number(fonts.length)}`, listByGroup(fonts))]
        : []),
    ];
  });
  return [`Counted on ${day(counted)}.`, ...parts].join("\n\n");
}

type Shelf = ReturnType<typeof onShelves>[number];
const linesOf = ({ groups }: Shelf) =>
  groups.flatMap(({ group, own }) =>
    own.map(
      ({ name, words }) => `- **${plain(name)}** (${lower(groupTitle(group))}): ${plain(words)}`,
    ),
  );
const listByGroup = (pieces: readonly Piece[]) =>
  onShelves(pieces)
    .flatMap(({ groups }) =>
      groups.map(
        ({ group, own }) =>
          `- **${groupTitle(group)}** (${own.length}): ${own.map(({ name }) => plain(name)).join(", ")}`,
      ),
    )
    .join("\n");

/**
 * What is planned for a version, for its section on the page: numbers, and the names of what is to come.
 * `released` is how many React components the last version has.
 */
export function planPart(pieces: readonly Piece[], version: string, released: number): string {
  const own = pieces.filter((piece) => piece.version === version);
  if (own.length === 0) return "";
  const later = own.filter(stands["to come"]);
  const react =
    released +
    pieces.filter((piece) => piece.isReact && byVersion(piece.version, version) <= 0).length;
  return [
    `**By name:** ${standing(own)}. [The page on ${version}](${pageOf(version)}) names all of them and says of each what it is. With all of these, there are ${number(react)} React components.`,
    table(own),
    ...(later.length > 0 ? [`Still to come in ${version}:`, names(later)] : []),
  ].join("\n\n");
}

const marks: Readonly<Record<State, readonly [string, string]>> = {
  ready: ["x", ""],
  built: [" ", " (being made: waits for a second look)"],
  begun: [" ", " (being made)"],
  planned: [" ", ""],
};

/** Every piece of a group with what it is: the finished ones first, then those that are being made. */
const entries = (own: readonly Piece[]) =>
  (Object.keys(marks) as State[])
    .flatMap((state) => own.filter((piece) => piece.state === state))
    .map(({ name, words, state }) => {
      const [tick, note] = marks[state];
      return `- [${tick}] **${plain(name)}**${note}: ${plain(words)}`;
    })
    .join("\n");

/** A whole template: whom it is for, its pages, and which of its parts are there. */
function templateText(
  own: Template,
  state: State | undefined,
  stateOf: (id: string) => string,
): string {
  const parts = own.parts.split(" ").filter(Boolean);
  const count = (what: string) => parts.filter((id) => stateOf(id) === what).length;
  const made = count("made");
  const is = { ready: " (finished)", built: " (being made)", begun: " (being made)", planned: "" };
  return [
    `### ${own.title}${state ? is[state] : ""}`,
    `For: ${plain(lower(own.for))}`,
    Object.entries(own.pages)
      .map(([page, does]) => `- **${plain(page)}:** ${plain(does)}`)
      .join("\n"),
    `It is put together from ${parts.length} sections and components: ${count("there")} finished${made > 0 ? `, ${made} being made` : ""}, ${count("")} still to come.`,
  ].join("\n\n");
}

const settings: Readonly<Record<string, string>> = {
  radius: "corners",
  pad: "space inside",
  gap: "space between its parts",
  height: "height",
  width: "width",
  "max-height": "greatest height",
  fill: "the part that is filled",
  shadow: "shadow",
  duration: "how long it moves",
};

/** The variables that components get which have none for it yet, by group. */
function variablesText({ byId }: Library, wanted: Names): string {
  const lines = Object.entries(wanted).map(([group, own]) => {
    const rows = Object.entries(own).flatMap(([id, names]) => {
      const item = byId.get(id);
      if (!item) return [];
      const there = "variables" in item ? (item.variables ?? []).map(({ name }) => name) : [];
      const left = names.split(" ").filter((name) => !there.includes(`--glowyx-${id}-${name}`));
      return left.length > 0
        ? [`- **${item.title}:** ${left.map((name) => settings[name] ?? name).join(", ")}`]
        : [];
    });
    return rows.length > 0
      ? folded(`${groupTitle(group)}: ${rows.length} components`, rows.sort().join("\n"))
      : "";
  });
  const all = lines.filter(Boolean);
  if (all.length === 0) return "";
  return [
    "## CSS variables for components that are there",
    "What each component gets a setting of its own for, so that you can change it without writing a class. Some of these will be dropped when somebody looks at them one by one.",
    ...all,
  ].join("\n\n");
}

/** The page that names every piece of a version. Once it is out, those that came with it. */
export function versionPage(
  library: Library,
  pieces: readonly Piece[],
  version: string,
  isOut = false,
): string {
  const own = pieces.filter(
    (piece) => piece.version === version && (!isOut || stands.finished(piece)),
  );
  const plan = readPlan(library);
  const states = new Map(pieces.map(({ id, state }) => [id, state]));
  const stateOf = (id: string) => {
    const state = states.get(id);
    if (state === "planned") return "";
    return state === "built" || state === "begun" ? "made" : "there";
  };
  // By the version that the piece comes in, which is an earlier one when it is made early.
  const here = new Set(own.map(({ id }) => id));
  const templates = Object.values(plan.templates)
    .flatMap((all) => Object.entries(all))
    .filter(([id]) => here.has(id));
  const variables = Object.entries(plan.variables)
    .filter(([planned]) => planned === version)
    .map(([, wanted]) => variablesText(library, wanted));
  const back = "[Back to the roadmap](../../ROADMAP.md)";
  const isIdeas = version === LATER;
  const [title, lead] = isIdeas
    ? [
        "# Ideas without a version",
        `${number(own.length)} pieces that have a name, and that nobody has promised. One gets a version when enough people have a use for it: [ask for it](${REQUEST}), or 👍 the request if there is one. The others stay ideas. ${back}`,
      ]
    : isOut
      ? [`# What came with ${version}`, `Every piece that was new in it. ${back}`]
      : [
          `# What comes in ${version}`,
          `Every piece by name: ${standing(own)}. A tick means that it is finished and checked. The others may still change, get another name or move to another version. ${back}`,
        ];
  return `${[
    FIRST_LINE,
    title,
    lead,
    ...(isOut || isIdeas ? [] : [table(own)]),
    ...onShelves(own).flatMap(({ shelf, groups }) => [
      `## ${shelf}`,
      ...(shelf === groupTitle("templates") && !isOut
        ? templates.map(([id, one]) => templateText(one, states.get(id), stateOf))
        : groups.map((one) =>
            folded(
              `${groupTitle(one.group)}: ${isOut || isIdeas ? one.own.length : standing(one.own)}`,
              isIdeas ? entries(one.own).replaceAll("- [ ] ", "- ") : entries(one.own),
            ),
          )),
    ]),
    ...(isOut ? [] : variables.filter(Boolean)),
  ].join("\n\n")}\n`;
}

/** What people read for an id: "pine-cone" is a pine cone. */
const spoken = (ids: string) =>
  ids
    .split(" ")
    .filter(Boolean)
    .map((id) => id.replaceAll("-", " "));
const heading = (id: string) =>
  id.replace(/^./, (first) => first.toUpperCase()).replaceAll("-", " ");

/**
 * The page on the icons: how many are drawn in each category, and the names of those that aren't. `there`
 * are the library's own by category, and which of them count as drawn once all are in.
 */
export function iconPage(
  library: Library,
  there: Readonly<Record<string, number>>,
  isDrawn: (id: string) => boolean,
): string {
  const plan = readIcons(library);
  const { counted, icons } = readMaking(library);
  const sum = (counts: Readonly<Record<string, number>>) =>
    Object.values(counts).reduce((all, count) => all + count, 0);
  const areThere = sum(there) >= sum(icons);
  const drawn = areThere ? there : icons;
  const rows = Object.keys({ ...drawn, ...plan })
    .sort()
    .map((id) => {
      const next = (plan[id]?.next ?? "").split(" ").filter((one) => one && !isDrawn(one));
      return { id, drawn: drawn[id] ?? 0, next, families: spoken(plan[id]?.families ?? "") };
    });
  const left = rows.reduce((all, { next }) => all + next.length, 0);
  const families = rows.filter((row) => row.families.length > 0);
  const state = areThere
    ? "are in the library"
    : `are drawn, and ${number(sum(there))} of them are in the library. The others wait for a second look. Counted on ${day(counted)}`;
  return `${[
    FIRST_LINE,
    `# The way to ${number(readPlan(library).goals.icons?.[0] ?? sum(drawn))} icons`,
    `An icon counts once, however many styles it has. **${number(sum(drawn))}** ${state}. The list has ${number(left)} more names. Some of them fall away when they are drawn: they look like another one, or can't be read when they are small. The other icons up to the goal still need a name. [Back to the roadmap](../../ROADMAP.md)`,
    "## By category",
    [
      "| Category | Drawn | Still to draw |",
      "|:---|---:|---:|",
      ...rows.map(
        (row) => `| ${heading(row.id)} | ${number(row.drawn)} | ${number(row.next.length)} |`,
      ),
    ].join("\n"),
    "## Families",
    "A family is one thing with the marks that apps need: a calendar with a tick, a plus, a clock and so on.",
    folded(
      `The ${number(families.reduce((all, one) => all + one.families.length, 0))} families`,
      families.map((row) => `- **${heading(row.id)}:** ${row.families.join(", ")}`).join("\n"),
    ),
    "## Still to draw",
    ...rows
      .filter(({ next }) => next.length > 0)
      .map((row) =>
        folded(`${heading(row.id)}: ${row.next.length}`, spoken(row.next.join(" ")).join(", ")),
      ),
  ].join("\n\n")}\n`;
}
