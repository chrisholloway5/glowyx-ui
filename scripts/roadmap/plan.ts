/**
 * What is planned, and how far each piece of it is. plan.json says what comes in which version, making.json
 * what is on branches of its own and not checked yet (count.ts writes it), and ready.json what waits for
 * the next version. Whether a piece is there says the library, so no list can call it planned any more.
 */
import { existsSync } from "node:fs";
import { join } from "node:path";
import {
  type BlockKind,
  blockKinds,
  isFamily,
  kindOf,
  kindTitle,
} from "../../apps/docs/src/content/families.ts";
import type { Item } from "../../apps/docs/src/content/item.ts";
import { categories, hasPage, kinds, themeSort } from "../../apps/docs/src/content/kinds.ts";
import { byPath, type Library, SOURCES } from "../items/library.ts";
import { Problems } from "../sync/problems.ts";

export const PLAN = "scripts/roadmap/plan.json";
export const MAKING = "scripts/roadmap/making.json";
export const ICON_PLAN = "scripts/roadmap/icons.json";

/** In place of a version: pieces that have a name, and that nobody has promised. */
export const LATER = "later";

/** Pieces by group, then by id: "Name | what it is, in a few words". */
export type Names = Readonly<Record<string, Readonly<Record<string, string>>>>;

export interface Template {
  title: string;
  /** Whom it is for. */
  for: string;
  /** What each of its pages does, by the page's name. */
  pages: Readonly<Record<string, string>>;
  /** The ids of the pieces that it is put together from. */
  parts: string;
}

export interface Plan {
  /** How many there shall be, and the version that has them. Without one, no version is set yet. */
  goals: Readonly<Record<string, readonly [number, string]>>;
  /** What each version on the way to a goal shall have: the goal's name, then the versions. */
  steps: Readonly<Record<string, Readonly<Record<string, number>>>>;
  /** The rows of the React components by group: a group, or a whole shelf. */
  groups: readonly string[];
  /** By version, and what has none under "later". */
  pieces: Readonly<Record<string, Names>>;
  /** Pieces that will be props or parts of one that is there: its id, and what its source has then. */
  additions: Readonly<Record<string, readonly [string, string]>>;
  /** CSS variables that a component gets, by version, group and component: "radius pad gap". */
  variables: Readonly<Record<string, Names>>;
  templates: Readonly<Record<string, Readonly<Record<string, Template>>>>;
}

export interface Making {
  /** The day on which they were counted. */
  counted: string;
  /** Finished by whoever made them, and not looked at by anybody else. */
  built: Names;
  /** Begun. */
  begun: Names;
  /** Drawings by category, with those that were there before. */
  icons: Readonly<Record<string, number>>;
  /** Figma kits: one, or none. */
  kits: number;
}

/** The icons that are still to be drawn, and the things whose badges are planned, by category. */
export type IconPlan = Readonly<Record<string, { families: string; next: string }>>;

function json<T>({ root, read }: Pick<Library, "root" | "read">, path: string, empty: T): T {
  if (!existsSync(join(root, path))) return empty;
  try {
    return JSON.parse(read(path));
  } catch {
    throw new Problems(`${path}: isn't JSON any more. Put it right, and run npm run sync.`);
  }
}

const nothing = {
  ...{ goals: {}, steps: {}, groups: [], pieces: {} },
  ...{ additions: {}, variables: {}, templates: {} },
};
type Files = Pick<Library, "root" | "read">;
export const readPlan = (library: Files): Plan => ({ ...nothing, ...json(library, PLAN, nothing) });
export const readIcons = (library: Files): IconPlan => json(library, ICON_PLAN, {});
export const readMaking = (library: Files): Making =>
  json(library, MAKING, { counted: "", built: {}, begun: {}, icons: {}, kits: 0 });

const fontGroups = {
  sans: "Without serifs",
  serif: "With serifs",
  slab: "With heavy serifs",
  mono: "For code",
  display: "For headlines",
  handwriting: "Handwriting",
  world: "For other scripts than Latin",
  pairing: "Pairings",
};

/** What people read over a group. */
const titles: Readonly<Record<string, string>> = {
  ...Object.fromEntries(Object.entries(categories).filter(([id]) => !/templates|themes/.test(id))),
  "theme-tools": "Tools for themes",
  ...Object.fromEntries(blockKinds.map((kind) => [`sections-${kind}`, kindTitle(kind)])),
  "sections-emails": "E-mails",
  templates: "Whole templates",
  hooks: "Hooks",
  helpers: "Helpers without a page of their own",
  themes: "Colour themes",
  modes: "Modes",
  presets: "Presets",
  styles: "Ready-made styles",
  ...Object.fromEntries(Object.entries(fontGroups).map(([id, title]) => [`fonts-${id}`, title])),
};

export const groupTitle = (group: string): string => titles[group] ?? group;

/** The areas of the gallery, and what a group of sections belongs to. */
const sectionsOf = (...own: BlockKind[]) => own.map((kind) => `sections-${kind}`);

/** The shelves on which the groups stand, in their order. */
export const shelves: Readonly<Record<string, readonly string[]>> = {
  Components: [
    ...["forms", "dates", "data-display", "media", "navigation", "layout", "overlays"],
    ...["feedback", "ai", "commerce", "typography", "theme-tools"],
  ],
  Charts: ["charts"],
  Effects: ["text-effects", "background-effects", "interactive-effects"],
  "Animated icons": ["icons"],
  "Sections and pages for websites": sectionsOf(
    ...(["heroes", "landing", "frames", "features", "pricing", "proof"] as const),
    ...(["contact", "writing", "pages"] as const),
  ),
  "Sections and pages for apps": [
    ...sectionsOf("dashboards", "accounts", "settings", "work", "assistants", "social", "phone"),
    "sections-emails",
  ],
  "Sections and pages for shops and bookings": sectionsOf("shop", "bookings"),
  "Whole templates": ["templates"],
  "For developers": ["hooks", "helpers"],
  "Themes and styles": ["themes", "modes", "presets", "styles"],
  Fonts: Object.keys(fontGroups).map((id) => `fonts-${id}`),
};

const others = ["Whole templates", "For developers", "Themes and styles", "Fonts"].flatMap(
  (name) => shelves[name],
);
/** Whether the pieces of a group count as React components. */
export const isReact = (group: string): boolean => !others.includes(group);

/** The group that a piece of the library stands in. */
export function groupOf(item: Item): string {
  // Only the branches that have one know this kind.
  if ((item.kind as string) === "template") return "templates";
  if (item.kind === "lib") return "helpers";
  if (item.kind === "hook") return "hooks";
  if (item.kind === "theme") return `${themeSort(item.id)}s`;
  if (item.kind === "font") {
    if (item.pairing) return "fonts-pairing";
    const { class: sort = "sans", scripts = [] } = item.about ?? {};
    return `fonts-${scripts[0] && scripts[0] !== "Latin" ? "world" : sort}`;
  }
  if (item.kind === "block") {
    const { family = "" } = item;
    return `sections-${isFamily(family) ? kindOf(family) : "emails"}`;
  }
  return (item.category as string) === "themes" ? "theme-tools" : item.category;
}

export const wordsOf = ({ title, description }: Pick<Item, "title" | "description">) =>
  `${title} | ${description}`;

/** Adds a piece to its group. */
export function put(
  names: Record<string, Record<string, string>>,
  group: string,
  id: string,
  words: string,
) {
  names[group] = { ...names[group], [id]: words };
}

/** The same names in the order of the groups, and in each by name. */
export const inOrder = (names: Names): Names =>
  Object.fromEntries(
    Object.keys(titles)
      .filter((group) => names[group])
      .map((group) => [
        group,
        Object.fromEntries(
          Object.entries(names[group] ?? {}).sort(
            ([idA, a], [idB, b]) => a.localeCompare(b, "en") || byPath(idA, idB),
          ),
        ),
      ]),
  );

/** Whether an addition is in the source of the piece that it belongs to. */
function isAdded(
  { root, byId, read }: Pick<Library, "root" | "byId" | "read">,
  piece: string,
  sign: string,
) {
  const kind = byId.get(piece)?.kind;
  const source = kind && kinds[kind].source;
  if (!source) return false;
  const path = `${SOURCES}/${source.folder}/${piece}${source.extension}`;
  return existsSync(join(root, path)) && read(path).includes(sign);
}

/** What is on this branch and wasn't in the last version: the pieces with a page, and what was planned besides. */
export function newNames(library: Library, released: ReadonlySet<string>): Names {
  const plan = readPlan(library);
  const planned = new Map(
    Object.values(plan.pieces).flatMap((names) =>
      Object.entries(names).flatMap(([group, own]) =>
        Object.entries(own).map(([id, words]) => [id, { group, words }] as const),
      ),
    ),
  );
  const names: Record<string, Record<string, string>> = {};
  for (const item of library.items) {
    if (released.has(item.id)) continue;
    if (hasPage(item) || planned.has(item.id)) put(names, groupOf(item), item.id, wordsOf(item));
  }
  for (const [id, [piece, sign]] of Object.entries(plan.additions)) {
    const own = planned.get(id);
    if (own && isAdded(library, piece, sign)) put(names, own.group, id, own.words);
  }
  return inOrder(names);
}

export type State = "ready" | "built" | "begun" | "planned";

export interface Piece {
  id: string;
  group: string;
  name: string;
  words: string;
  /** The version it is planned for, or gathers in. */
  version: string;
  state: State;
  /** Whether it is a React component of its own. What is added to one that is there isn't. */
  isReact: boolean;
}

/** By number: 0.10.0 comes after 0.9.0, and "later" after all of them. */
export const byVersion = (a: string, b: string) => a.localeCompare(b, "en", { numeric: true });

const minorAfter = (version: string) => {
  const [major, minor] = version.split(".");
  return `${major}.${Number(minor) + 1}.0`;
};

/**
 * The version that comes after this one: the first later one that the plan has something for, such as
 * 1.0.1 after 0.3.0, and the next minor one where it has nothing.
 */
export function versionAfter(library: Files, version: string): string {
  const { pieces, templates, variables } = readPlan(library);
  const [planned] = [pieces, templates, variables]
    .flatMap((lists) => Object.keys(lists))
    .filter((one) => one !== LATER && byVersion(one, version) > 0)
    .sort(byVersion);
  return planned ?? minorAfter(version);
}

/** A version between two minor ones, such as 1.0.1. */
export const isSmall = (version: string) => !version.endsWith(".0");

/** What there is of a list, with its place in it. */
const listOf = (names: Names) =>
  Object.entries(names).flatMap(([group, own]) =>
    Object.entries(own).map(([id, text]) => {
      const [name = "", ...words] = text.split(" | ");
      return { id, group, name, words: words.join(" | ") };
    }),
  );

const templateWords = (own: Readonly<Record<string, Template>>) =>
  Object.fromEntries(Object.entries(own).map(([id, one]) => [id, `${one.title} | ${one.for}`]));

/**
 * Every piece that isn't out, with where it stands. What waits for the next version comes in that one,
 * whatever the plan says: made early, it comes early. So does what is built and waits for a look. What a
 * version that is out didn't get goes on to the next. A small version, such as 1.0.1, takes what is ready
 * too, but what is only being made stays with the version that it is planned for.
 */
export function piecesOf(
  library: Library,
  {
    released,
    ready,
    last,
    next,
  }: { released: ReadonlySet<string>; ready: Names; last: string; next: string },
): Piece[] {
  const { pieces, templates, additions } = readPlan(library);
  const { built, begun } = readMaking(library);
  const lists: [string, Names][] = [
    ...Object.entries(pieces),
    ...Object.entries(templates).map(
      ([version, own]) => [version, { templates: templateWords(own) }] as [string, Names],
    ),
  ];
  const planned = lists.flatMap(([version, names]) =>
    listOf(names).map((piece) => ({
      ...piece,
      version: byVersion(version, last) <= 0 ? next : version,
    })),
  );
  const versions = new Map(planned.map(({ id, version }) => [id, version]));
  const found = new Map<string, Piece>();
  const add = (list: readonly Omit<Piece, "state" | "isReact">[], state: State) => {
    for (const piece of list) {
      const { id, group } = piece;
      if (released.has(id) || found.has(id)) continue;
      found.set(id, { ...piece, state, isReact: isReact(group) && !(id in additions) });
    }
  };
  const inNext = (names: Names) => listOf(names).map((piece) => ({ ...piece, version: next }));
  add(inNext(ready), "ready");
  // Nothing that isn't ready is promised for a small version unless the plan does.
  const unplanned = isSmall(next) ? minorAfter(next) : next;
  const asPlanned = (names: Names) =>
    listOf(names).map((piece) => ({ ...piece, version: versions.get(piece.id) ?? unplanned }));
  add(isSmall(next) ? asPlanned(built) : inNext(built), "built");
  add(asPlanned(begun), "begun");
  add(planned, "planned");
  return [...found.values()];
}
