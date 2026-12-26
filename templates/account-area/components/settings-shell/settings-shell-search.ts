import { matchScore, rankItems } from "glowyx-ui";
import type { SettingsPageGroup } from "./settings-shell-data";

/** What the search leads to: a page, or one setting on it. */
export interface SettingsHit {
  label: string;
  href: string;
  /** The page that it is on. A page itself has none. */
  page?: string;
  words: readonly string[];
}

/** Every page and every place on one, in the order of the list. */
const placesOf = (groups: readonly SettingsPageGroup[], isOpen: (href: string) => boolean) =>
  groups.map(({ pages }) => ({
    items: pages.flatMap(({ label, href, text, places = [] }): SettingsHit[] => [
      { label, href, words: [text] },
      // What is on a page that one may not open leads nowhere.
      ...(isOpen(href) ? places : []).map((place) => ({
        label: place.label,
        href: `${href}#${place.id}`,
        page: label,
        words: [...(place.words?.split(" ") ?? []), label],
      })),
    ]),
  }));

/** The best first, whatever group they are in. */
export function findSettings(
  groups: readonly SettingsPageGroup[],
  words: string,
  isOpen: (href: string) => boolean,
): SettingsHit[] {
  const all = { items: placesOf(groups, isOpen).flatMap(({ items }) => items) };
  return rankItems([all], words, {
    itemToStringLabel: ({ label }) => label,
    itemToKeywords: ({ words }) => words,
    limit: 12,
  }).flatMap(({ items }) => items);
}

/** The letters of the name that fit, to be marked. */
export const matchedIn = (label: string, words: string) => matchScore(label, words)?.ranges ?? [];
