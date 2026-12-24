/** What the gallery shows, from the entries and their files. For server files and scripts. */
import type { Item, ThemeItem } from "../../content/item.ts";
import { type ThemeSort, themeSort } from "../../content/kinds.ts";
import { tokensOf } from "../../theme/theme-file.ts";
import { classesOf, forCard, type Sample, type ThemeClass } from "./class-file.ts";
import { factsOf } from "./facts.ts";
import type { Corner, Hue } from "./hues.ts";

interface Card {
  id: string;
  title: string;
  description: string;
  /** What else people call it, each after ", ". */
  words: string;
}

export interface ThemeCard extends Card {
  hues: readonly Hue[];
  corner: Corner;
  strict: boolean;
}

export interface ClassCard extends Card {
  /** How many classes it has. */
  count: number;
  shown: readonly { name: string; sample: Sample; darkOnly: boolean }[];
}

export interface ThemeCards {
  themes: readonly ThemeCard[];
  presets: readonly ClassCard[];
  modes: readonly Card[];
  styles: readonly ClassCard[];
}

/** How many classes stand on the card of a style. */
const SIX = 6;

/** What a preset's card shows where its first class is hard to tell from none. */
const PLAINEST: Readonly<Record<string, string>> = {
  "preset-gray": "grays-sand",
  "preset-shadow": "depth-hard",
  "preset-text": "letters-largest",
};

/** A class that only takes a part back to what every page has. */
const isDefault = ({ name, sets }: ThemeClass) =>
  /-(?:normal|default)$/.test(name) ||
  (sets.length > 0 && sets.every(([, value]) => value === "initial"));

/**
 * What a card shows of the classes in the file of `id`: of a preset one that changes something, of a
 * style six.
 */
export const shownOn = (id: string, css: string) => {
  const all = classesOf(css);
  const one =
    all.find(({ name }) => name === PLAINEST[id]) ?? all.find((each) => !isDefault(each)) ?? all[0];
  return {
    count: all.length,
    shown: themeSort(id) === "preset" ? (one ? [one] : []) : forCard(all, SIX),
    names: all.map(({ name }) => name),
  };
};

/** What the classes are called behind the word that they share: "purple" of brand-purple, "blue hour" of gradient-blue-hour. */
const calledBy = (names: readonly string[]) => [
  ...new Set(names.map((name) => name.split("-").slice(1).join(" ").replace(/ \d+$/, ""))),
];

/** The colour themes round the colour wheel, and then the greys. */
export const wheelOf = (items: readonly Item[], read: (id: string) => string): ThemeItem[] =>
  items
    .filter((item): item is ThemeItem => item.kind === "theme" && themeSort(item.id) === "theme")
    .map((item) => ({ item, place: factsOf(tokensOf(read(item.id))).place }))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);

/** The themes that stand nearest to one, on both sides of it: what its page ends with. */
export function near(wheel: readonly ThemeItem[], id: string, count = 3): ThemeItem[] {
  const others = wheel.filter((item) => item.id !== id);
  const at = wheel.findIndex((item) => item.id === id);
  const from = Math.max(0, Math.min(at - (count >> 1), others.length - count));
  return others.slice(from, from + count);
}

/** Our own theme first, then around the colour wheel. `read` gives the file of a theme. */
export function themeCards(items: readonly Item[], read: (id: string) => string): ThemeCards {
  const all = items.filter((item): item is ThemeItem => item.kind === "theme");
  const of = (sort: ThemeSort) => all.filter(({ id }) => themeSort(id) === sort);
  const card = ({ id, title, description, keywords }: ThemeItem): Card => ({
    id,
    title,
    description,
    words: keywords.join(", "),
  });
  const withClasses = (sort: "preset" | "style") =>
    of(sort).map((item): ClassCard => {
      const { count, shown, names } = shownOn(item.id, read(item.id));
      return {
        ...card(item),
        words: [...item.keywords, ...calledBy(names)].join(", "),
        count,
        shown: shown.map(({ name, sample, darkOnly }) => ({ name, sample, darkOnly })),
      };
    });
  return {
    themes: of("theme")
      .map((item) => {
        const { place, ...facts } = factsOf(tokensOf(read(item.id)));
        return { place: item.id === "theme" ? -1 : place, card: { ...card(item), ...facts } };
      })
      .sort((a, b) => a.place - b.place)
      .map((each) => each.card),
    presets: withClasses("preset"),
    modes: of("mode").map(card),
    styles: withClasses("style"),
  };
}
