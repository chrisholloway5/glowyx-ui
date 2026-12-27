import { type SectionLetter, sections } from "../../content/sections";
import { findPieces, type NameRow, readyList } from "../find-pieces";
import { findIcons } from "../icons/find-icons";
import {
  type Ask,
  askOf,
  beginsIn,
  fit,
  type Name,
  type NameScore,
  nameOf,
  normalise,
  spacedOut,
  WordIndex,
} from "./fit";
import { type Folder, folders, hrefOf, type Parts, type PartsRow, type Texts } from "./rows";

/** What search knows. The lists of names come first, the rest a moment later. */
export interface Library {
  rows: Readonly<Partial<Record<Folder, readonly NameRow[]>>>;
  texts?: Texts | undefined;
  parts?: Parts | undefined;
}

export interface Hit {
  row: NameRow;
  folder: Folder;
  href: string;
  score: number;
  /** The name that fits, when it isn't the title: "modal" for Dialog. */
  via?: string;
  /** For a part of a page: the heading it leads to. */
  section?: string;
  /** What fits there: "max on Slider". */
  detail?: string;
}

export interface HitGroup {
  folder: Folder;
  /** The best ones first. */
  hits: readonly Hit[];
  /** How many its gallery shows for `query`, which may be shorter than what was typed: "pricing", for "pricing page". */
  all: { count: number; query: string };
}

/** Words that say which kind of thing is meant: "calendar icon", "pricing page", "serif font". */
const kindWords: Readonly<Partial<Record<Folder, ReadonlySet<string>>>> = {
  icons: new Set(["icon", "svg", "glyph", "symbol"]),
  // People call a page to copy a template too: "dashboard template".
  templates: new Set(["template", "starter", "site", "website"]),
  blocks: new Set(["template", "page", "section", "block", "screen"]),
  fonts: new Set(["font", "typeface"]),
  themes: new Set(["theme", "preset", "palette"]),
  hooks: new Set(["hook"]),
};

/** Words that say which section is meant. A page without it, or without such a section, opens at its top. */
const sectionWords: Readonly<Record<string, readonly SectionLetter[]>> = {
  props: ["p", "r"],
  prop: ["p", "r"],
  api: ["p", "r"],
  example: ["e"],
  examples: ["e"],
  usage: [],
  playground: [],
  demo: [],
  variants: ["v"],
  install: ["i"],
  installation: ["i"],
  keyboard: ["a"],
  accessibility: ["a"],
  a11y: ["a"],
  motion: ["m"],
};

/**
 * A plain word rarely means a drawing, and what a font or a hook is good for is a longer list than what
 * it is. So a component that fits nearly as well goes first.
 */
const weights: Readonly<Partial<Record<Folder, number>>> = {
  blocks: 0.99,
  icons: 0.9,
  fonts: 0.93,
  hooks: 0.98,
};

/** "Text icons", a file of functions and the like: whoever types "text" rarely means them, unless they type it all. */
const A_PART_OF_A_LIST = /^\/docs\/(?:icons|variables|helpers)\/./;
/** Of "Text effects" and "Text Highlight" the category goes first: it leads to all of them. */
const A_CATEGORY = /^\/docs\/categories\/./;

/** A page has to fit this well before a thing on it counts. */
const A_PAGE = 50;
/** From this many letters on, props, headings and sentences are searched by themselves. */
const WORDS_FROM = 3;
/** Below this, nothing really fits, and what was typed may have a slip in it. */
const A_FIT = 45;
const IN_ITS_TEXT = 30;

/** A prop, a part or a heading of a page. */
interface Thing {
  names: readonly Name[];
  /** What it is worth when it alone was typed, and how well it has to fit. */
  worth: number;
  from: number;
  section?: string;
  hash: string;
  detail: string;
}

const thingNames = (name: string) => {
  const own = normalise(name);
  const parts = normalise(spacedOut(name));
  return own === parts ? [nameOf(own)] : [nameOf(own), nameOf(parts)];
};

function thingsOf([letters, props, parts, headings]: PartsRow): Thing[] {
  const props_ = sections[letters.includes("r") ? "r" : "p"];
  const tables = props ? props.split(";").map((table) => table.split(":")) : [];
  const at = { hash: `#${props_.id}`, section: props_.title };
  return [
    ...tables.flatMap(([owner = "", names = ""], index) => [
      // The first table is the piece itself, which its title finds.
      ...(index > 0
        ? [{ names: thingNames(owner), worth: 85, from: 0.87, detail: owner, ...at }]
        : []),
      ...names
        .split(" ")
        .filter(Boolean)
        .map((name) => ({
          names: thingNames(name),
          worth: 60,
          from: 0.87,
          detail: `${name} on ${owner}`,
          ...at,
        })),
    ]),
    ...parts
      .split(" ")
      .filter(Boolean)
      .map((name) => ({ names: thingNames(name), worth: 85, from: 0.87, hash: "", detail: name })),
    ...headings.map(([id, title]) => ({
      names: [nameOf(normalise(title))],
      worth: 70,
      from: 0.75,
      hash: `#${id}`,
      section: title,
      detail: "",
    })),
  ];
}

interface Things {
  list: readonly Thing[];
  /** All their words, with a space on either side. */
  all: string;
}

const readyThings = new WeakMap<PartsRow, Things>();

function thingsReady(row: PartsRow): Things {
  let things = readyThings.get(row);
  if (!things) {
    const list = thingsOf(row);
    const words = list.flatMap(({ names }) => names.map(({ text }) => text));
    things = { list, all: ` ${words.join(" ")} ` };
    readyThings.set(row, things);
  }
  return things;
}

const indexes = new WeakMap<object, Map<Folder, WordIndex>>();

/** The words that the pages of a folder have in one of the later files, made ready once. */
function indexIn(
  file: Parts | Texts,
  folder: Folder,
  rows: readonly NameRow[],
  wordsOf: (row: NameRow) => string,
): WordIndex {
  const known = indexes.get(file) ?? new Map<Folder, WordIndex>();
  indexes.set(file, known);
  const index = known.get(folder) ?? new WordIndex(rows.map(wordsOf));
  known.set(folder, index);
  return index;
}

const partsIndex = (parts: Parts, folder: Folder, rows: readonly NameRow[]) =>
  indexIn(parts, folder, rows, ([id]) => {
    const row = parts[id];
    return row ? thingsReady(row).all : "";
  });

const textsIndex = (texts: Texts, folder: Folder, rows: readonly NameRow[]) =>
  indexIn(texts, folder, rows, ([id, , , tag]) => normalise(`${tag} ${texts[id] ?? ""}`));

/** Only a component and a hook have parts, and a drawing may have the id of one. */
const withParts = (folder: Folder) => folder === "components" || folder === "hooks";

/** Does the slow part of the first query ahead of it. */
export function makeReady({ rows, texts, parts }: Library): void {
  for (const folder of folders) {
    const list = rows[folder];
    if (!list) continue;
    readyList(list);
    if (texts && folder !== "icons") textsIndex(texts, folder, list);
    if (parts && withParts(folder)) partsIndex(parts, folder, list);
  }
}

/** The thing on a page that fits best, and how well. */
function bestThing(row: PartsRow, ask: Ask, alone: boolean) {
  const { list, all } = thingsReady(row);
  if (!beginsIn(all, ask)) return;
  let found: { thing: Thing; how: number; score: number } | undefined;
  for (const thing of list) {
    const how = Math.max(...thing.names.map((name) => fit(name, ask)));
    if (how < (alone ? thing.from : 0.75)) continue;
    const score = alone ? how * thing.worth : how;
    if (!found || score > found.score) found = { thing, how, score };
  }
  return found;
}

/** What was typed, once for each way to read it. */
interface Reading {
  ask: Ask;
  /** A page's name and a thing on it, cut at every word and both ways round. */
  halves: readonly { page: Ask; thing: Ask }[];
  /** Without the word that says which section is meant. */
  section?: { ask: Ask; letters: readonly SectionLetter[] } | undefined;
  /** By the kind that a word names, what is left without that word. */
  kinds: Readonly<Partial<Record<Folder, Ask>>>;
}

function halvesOf({ words }: Ask) {
  return words.slice(1).flatMap((_, at) => {
    const first = askOf(words.slice(0, at + 1).join(" ")) as Ask;
    const second = askOf(words.slice(at + 1).join(" ")) as Ask;
    return [
      { page: first, thing: second },
      { page: second, thing: first },
    ];
  });
}

/** `undefined` for no word at all. */
function readingOf(query: string): Reading | undefined {
  const ask = askOf(query);
  if (!ask) return;
  const { words, stems } = ask;
  const without = (at: number) => askOf(words.filter((_, index) => index !== at).join(" "));
  // At the end, or else at the start: "dialog props", "install button".
  const place = [words.length - 1, 0].find((at) => Object.hasOwn(sectionWords, words[at] ?? ""));
  const rest = place === undefined ? undefined : without(place);
  const kinds = Object.entries(kindWords).flatMap(([folder, named]) => {
    const at = stems.map((stem) => named.has(stem)).lastIndexOf(true);
    const left = at < 0 ? undefined : without(at);
    return left ? [[folder, left]] : [];
  });
  return {
    ask,
    halves: ask.bare ? [...halvesOf(ask), ...halvesOf(ask.bare)] : halvesOf(ask),
    section: rest && { ask: rest, letters: sectionWords[words[place as number] as string] ?? [] },
    kinds: Object.fromEntries(kinds),
  };
}

type Found = Omit<Hit, "row" | "folder" | "href"> & { hash?: string };

const namedBy = (row: NameRow, at: number | undefined) => {
  const via = at ? row[2].split(", ")[at - 1] : undefined;
  return via === undefined ? {} : { via };
};

type Scores = ReadonlyMap<number, NameScore>;

/** Everything in one folder that answers, by its place there: each page once, for its best reason. */
function findIn(
  folder: Folder,
  rows: readonly NameRow[],
  { parts, texts }: Library,
  { ask, halves, section, kinds }: Reading,
): Map<number, Found> {
  const list = readyList(rows);
  const kind = kinds[folder];
  // Whoever names the kind means it: "SVG file" is a drawing's whole name, and not only a file.
  const weight = kind ? 1 : (weights[folder] ?? 1);
  const found = new Map<number, Found>();
  const offer = (at: number, next: Found) => {
    const known = found.get(at);
    if (!known || next.score > known.score) found.set(at, next);
  };
  const asked = new Map<string, Scores>();
  const scores = (each: Ask): Scores => {
    const known = asked.get(each.text) ?? list.score(each);
    asked.set(each.text, known);
    return known;
  };
  const via = (at: number, { at: name }: NameScore) => namedBy(rows[at] as NameRow, name);
  const insideOf = (at: number) =>
    withParts(folder) ? parts?.[(rows[at] as NameRow)[0]] : undefined;

  for (const [at, own] of scores(ask)) offer(at, { score: own.score * weight, ...via(at, own) });

  if (kind) {
    for (const [at, own] of scores(kind)) offer(at, { score: own.score * 0.97, ...via(at, own) });
  }

  // The drawings and the other pages have no sections that search knows.
  if (section && folder !== "icons" && folder !== "pages") {
    for (const [at, page] of scores(section.ask)) {
      if (page.score < A_PAGE) continue;
      // Every piece can be installed.
      const has = insideOf(at)?.[0] ?? "i";
      const letter = section.letters.find((each) => has.includes(each));
      const there = letter && { section: sections[letter].title, hash: `#${sections[letter].id}` };
      offer(at, { score: page.score * 0.97 * weight, ...via(at, page), ...there });
    }
  }

  for (const half of halves) {
    const named = scores(half.page);
    if (named.size === 0) continue;
    const also = scores(half.thing);
    for (const [at, page] of named) {
      if (page.score < A_PAGE) continue;
      // "loading spinner": its title, and another name for it.
      const other = page.at === 0 ? also.get(at) : undefined;
      if (other?.at) offer(at, { score: page.score * 0.88 * weight, ...via(at, other) });
      const inside = insideOf(at);
      const thing = inside && bestThing(inside, half.thing, false);
      if (thing) offer(at, { score: page.score * (0.8 + 0.1 * thing.how), ...thing.thing });
    }
  }

  if (ask.squashed.length < WORDS_FROM) return found;
  if (parts && withParts(folder)) {
    for (const at of partsIndex(parts, folder, rows).find(ask)) {
      const inside = insideOf(at);
      const thing = inside && bestThing(inside, ask, true);
      if (thing) offer(at, { score: thing.score, ...thing.thing });
    }
  }
  if (texts && folder !== "icons") {
    const index = textsIndex(texts, folder, rows);
    const [first, ...others] = (ask.bare ?? ask).stems.map(
      (stem) => new Set([...list.words.begins(stem), ...index.begins(stem)]),
    );
    for (const at of first ?? []) {
      if (!found.has(at) && others.every((each) => each.has(at))) {
        found.set(at, { score: IN_ITS_TEXT });
      }
    }
  }
  return found;
}

/** What answers when one letter of what was typed is taken for another. */
function slippedIn(
  folder: Folder,
  rows: readonly NameRow[],
  { ask, section, kinds }: Reading,
): Map<number, Found> {
  const weight = weights[folder] ?? 1;
  const found = new Map<number, Found>();
  const kind = kinds[folder];
  const isPiece = folder !== "icons" && folder !== "pages";
  const props = section?.letters.includes("p") && withParts(folder);
  const place = props && sections[folder === "hooks" ? "r" : "p"];
  for (const [each, worth, there] of [
    [ask, weight, undefined],
    [kind, 0.97, undefined],
    [isPiece ? section?.ask : undefined, weight, place || undefined],
  ] as const) {
    if (!each) continue;
    for (const [at, own] of readyList(rows).scoreWithSlip(each)) {
      if (found.has(at)) continue;
      found.set(at, {
        score: own.score * worth,
        ...namedBy(rows[at] as NameRow, own.at),
        ...(there && { section: there.title, hash: `#${there.id}` }),
      });
    }
  }
  return found;
}

function hitsIn(folder: Folder, library: Library, reading: Reading, slips: boolean): Hit[] {
  const rows = library.rows[folder] ?? [];
  const found = slips ? slippedIn(folder, rows, reading) : findIn(folder, rows, library, reading);
  for (const [at, page] of folder === "pages" ? found : []) {
    const [address] = rows[at] as NameRow;
    if (A_PART_OF_A_LIST.test(address) && page.score < 100) page.score *= 0.9;
    if (A_CATEGORY.test(address) && page.score >= A_FIT) page.score += 0.1;
  }
  return [...found]
    .sort(([a, one], [b, other]) => other.score - one.score || a - b)
    .map(([at, { score, via, section, detail, hash = "" }]) => {
      const row = rows[at] as NameRow;
      return {
        row,
        folder,
        href: `${hrefOf(folder, row[0])}${hash}`,
        score,
        ...(via && { via }),
        ...(section && { section }),
        ...(detail && { detail }),
      };
    });
}

/**
 * Everything that answers a query, in groups: the group with the best answer first, and in each the
 * best first. So the first of all is what Enter should open. Equal ones keep the order of the lists.
 */
export function rank(library: Library, query: string): readonly HitGroup[] {
  const reading = readingOf(query);
  if (!reading) return [];
  const search = (slips: boolean) =>
    folders.map((folder) => ({ folder, hits: hitsIn(folder, library, reading, slips) }));
  const bestOf = (hits: readonly Hit[]) => hits[0]?.score ?? 0;

  let groups = search(false);
  if (Math.max(...groups.map(({ hits }) => bestOf(hits))) < A_FIT) {
    const slipped = search(true);
    if (slipped.some(({ hits }) => hits.length > 0)) groups = slipped;
  }
  // Who gets names that fit isn't helped by pages that only mention the words.
  if (groups.some(({ hits }) => bestOf(hits) >= A_FIT)) {
    groups = groups.map(({ folder, hits }) => ({
      folder,
      hits: hits.filter(({ score }) => score > IN_ITS_TEXT),
    }));
  }
  return groups
    .filter(({ hits }) => hits.length > 0)
    .map(({ folder, hits }) => {
      const query_ = reading.kinds[folder]?.text ?? query.trim();
      const find = folder === "icons" ? findIcons : findPieces;
      const count = find(library.rows[folder] ?? [], query_).length;
      return {
        folder,
        hits,
        all: { count, query: query_ },
      };
    })
    .sort((a, b) => bestOf(b.hits) - bestOf(a.hits));
}
