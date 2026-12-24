/** What the gallery shows, from the entries and their files. For server files and scripts. */
import type { Item, StylesItem, ThemeItem } from "../../content/item.ts";
import { type ThemeSort, themeSort } from "../../content/kinds.ts";
import { tokensOf } from "../../theme/theme-file.ts";
import { classesOf, forCard, type Sample } from "./class-file.ts";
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

/**
 * What `sort` shows of its classes on a card: a style six, a preset the one that its entry asks for, or
 * else the first that changes something.
 */
export const shownOn = (sort: ThemeSort, css: string, asked?: string) => {
  const all = classesOf(css);
  const first =
    all.find(({ name }) => name === asked) ??
    all.find(({ name }) => !/-(?:normal|default)$/.test(name)) ??
    all[0];
  return {
    count: all.length,
    shown: sort === "preset" ? (first ? [first] : []) : forCard(all, SIX),
  };
};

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
  const all = items.filter((item): item is ThemeItem | StylesItem => item.kind === "theme");
  const of = (sort: ThemeSort) => all.filter(({ id }) => themeSort(id) === sort);
  const card = ({ id, title, description, keywords }: ThemeItem): Card => ({
    id,
    title,
    description,
    words: keywords.join(", "),
  });
  const withClasses = (sort: "preset" | "style") =>
    of(sort).map((item): ClassCard => {
      const { count, shown } = shownOn(
        sort,
        read(item.id),
        "shown" in item ? item.shown : undefined,
      );
      return {
        ...card(item),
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
