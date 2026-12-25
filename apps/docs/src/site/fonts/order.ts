import type { FontFacts, FontItem } from "../../content/item.ts";

export type FontClass = FontFacts["class"];

/** What the classes are called, in the order of the filter. */
export const classTitles: Readonly<Record<FontClass, string>> = {
  sans: "Sans",
  serif: "Serif",
  slab: "Slab",
  mono: "Mono",
  display: "Display",
  handwriting: "Handwriting",
};

/** A family by itself, whose entry says what it is like. */
export type Family = FontItem & { about: FontFacts };

export const isFamily = (item: FontItem): item is Family =>
  item.pairing === undefined && item.about !== undefined;

/** Whether it is made for Latin letters first. The others are for the text of one language or more. */
export const isLatin = ({ about }: Family) => about.scripts[0] === "Latin";

/**
 * The classes mixed evenly, so that any few lines of the gallery show how much typefaces differ: by
 * the alphabet alone the first ten are all sans. Within a class the order stays.
 */
export function mixed(families: readonly Family[]): Family[] {
  const classes = Object.keys(classTitles).map((id) =>
    families.filter(({ about }) => about.class === id),
  );
  return classes
    .flatMap((group) => group.map((item, i) => ({ item, place: (i + 0.5) / group.length })))
    .sort((a, b) => a.place - b.place)
    .map(({ item }) => item);
}

/** Fonts for other scripts: those for the same one stand together. Within a script the order stays. */
export const byScript = (families: readonly Family[]): Family[] =>
  [...families].sort((a, b) => a.about.scripts[0].localeCompare(b.about.scripts[0], "en"));

/** The scripts that these fonts write, those that most of them do first. */
export function scriptsOf(families: readonly Family[]): string[] {
  const count = new Map<string, number>();
  for (const { about } of families)
    for (const script of about.scripts) count.set(script, (count.get(script) ?? 0) + 1);
  return [...count]
    .sort(([a, m], [b, n]) => n - m || a.localeCompare(b, "en"))
    .map(([script]) => script);
}
