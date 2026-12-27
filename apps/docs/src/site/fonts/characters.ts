import type { Signs } from "./signs.ts";

/** What Unicode calls the scripts that an entry names in its own words. */
const unicodeNames: Readonly<Record<string, readonly string[]>> = {
  Vietnamese: [],
  Maths: [],
  Odia: ["Oriya"],
  "Canadian syllabics": ["Canadian_Aboriginal"],
  "Meetei Mayek": ["Meetei_Mayek"],
  Japanese: ["Hiragana", "Katakana", "Han"],
  Korean: ["Hangul", "Han"],
  "Simplified Chinese": ["Han", "Bopomofo"],
  "Traditional Chinese": ["Han", "Bopomofo"],
};

/** What we call the scripts whose name in Unicode isn't what people say. */
const titles: Readonly<Record<string, string>> = {
  Oriya: "Odia",
  Canadian_Aboriginal: "Canadian syllabics",
  Meetei_Mayek: "Meetei Mayek",
};

export interface CharacterGroup {
  title: string;
  /** How many there are. */
  count: number;
  signs: readonly string[];
}

/** More than this is a list to scroll past. The rest is a number. */
const MOST = 180;

/** The signs of a font in groups: each script that its entry names, then digits, punctuation and other signs. */
export function charactersOf(signs: Signs, scripts: readonly string[]): CharacterGroup[] {
  const names = [...new Set(scripts.flatMap((script) => unicodeNames[script] ?? [script]))];
  const groups: { title: string; test: RegExp; signs: string[] }[] = [
    ...names.map((name) => ({
      title: titles[name] ?? name,
      test: new RegExp(`\\p{Script=${name}}`, "u"),
      signs: [],
    })),
    { title: "Digits and numbers", test: /\p{N}/u, signs: [] },
    { title: "Punctuation", test: /\p{P}/u, signs: [] },
    { title: "Currency", test: /\p{Sc}/u, signs: [] },
    { title: "Arrows, maths and other signs", test: /\p{S}/u, signs: [] },
  ];
  for (const [first, last] of signs) {
    for (let point = first; point <= last; point++) {
      const sign = String.fromCodePoint(point);
      // A mark that goes on a letter shows nothing by itself.
      if (/\p{M}/u.test(sign)) continue;
      groups.find(({ test }) => test.test(sign))?.signs.push(sign);
    }
  }
  return groups
    .filter((group) => group.signs.length > 0)
    .map(({ title, signs: all }) => ({ title, count: all.length, signs: all.slice(0, MOST) }));
}

/** How many signs a font can write. */
export const countSigns = (signs: Signs): number =>
  signs.reduce((sum, [first, last]) => sum + last - first + 1, 0);
