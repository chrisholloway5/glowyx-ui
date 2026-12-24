/**
 * What the pieces of each category are called, for lines such as "All 95 charts" and the head of the
 * category's page. A category without words doesn't compile. For server files and scripts: the
 * sidebar gets its lines ready made.
 */
import type { DrawnItem } from "./item.ts";

/** The categories with a page of their own, and the hooks. */
export type ListedCategory = DrawnItem["category"] | "hooks";

export interface CategoryWords {
  one: string;
  several: string;
  /** The first line of its page: what is in it and what the pieces have in common. */
  lead: string;
}

export const categoryWords: Readonly<Record<ListedCategory, CategoryWords>> = {
  forms: {
    one: "form component",
    several: "form components",
    lead: "What people type, pick and press. Each has a label, says what is wrong, and works in a form of your own or in ours.",
  },
  dates: {
    one: "date and time component",
    several: "date and time components",
    lead: "Days, hours and ranges, typed or picked from a calendar, in the reader's own language and week.",
  },
  "data-display": {
    one: "data component",
    several: "data components",
    lead: "Tables, lists, cards and the small marks that go with them, for things people read and compare.",
  },
  media: {
    one: "media component",
    several: "media components",
    lead: "Pictures, sound and film, with the space they need kept free while they load.",
  },
  navigation: {
    one: "navigation component",
    several: "navigation components",
    lead: "Ways through a site or an app. Each says where you are, to the eye and to a screen reader.",
  },
  layout: {
    one: "layout component",
    several: "layout components",
    lead: "What holds the rest: columns, rows, panels and the space between them, from a phone to a wide screen.",
  },
  overlays: {
    one: "overlay",
    several: "overlays",
    lead: "What opens over the page. Each takes the focus where it should go, closes with Escape and gives the focus back.",
  },
  feedback: {
    one: "feedback component",
    several: "feedback components",
    lead: "What an app says back: it worked, it failed, it is still going, there is nothing here yet.",
  },
  charts: {
    one: "chart",
    several: "charts",
    lead: "Numbers as pictures. Each can be read with the keyboard and by a screen reader, and takes its colours from your theme.",
  },
  "text-effects": {
    one: "text effect",
    several: "text effects",
    lead: "Words that move, change or shine. They stay words: search engines and screen readers get the whole text.",
  },
  "background-effects": {
    one: "background effect",
    several: "background effects",
    lead: "Light, pattern and movement to put behind your own content. They stand still for people who ask for less motion.",
  },
  "interactive-effects": {
    one: "interactive effect",
    several: "interactive effects",
    lead: "What answers the pointer, a press or the scroll. Nothing that people need depends on them.",
  },
  icons: {
    one: "animated icon",
    several: "animated icons",
    lead: "Icons that change with what they stand for: a menu that turns into a cross, a copy that turns into a tick.",
  },
  ai: {
    one: "chat and AI component",
    several: "chat and AI components",
    lead: "Conversations, prompts, answers that arrive word by word, and what an assistant is doing meanwhile.",
  },
  commerce: {
    one: "shop component",
    several: "shop components",
    lead: "Prices, stock, carts and checkout, with money written the way each country writes it.",
  },
  typography: {
    one: "text component",
    several: "text components",
    lead: "Links, lists, numbers and long text, set so that they are easy to read.",
  },
  hooks: {
    one: "hook",
    several: "hooks",
    lead: "What the components use themselves, for components of your own.",
  },
};

export const hasWords = (category: string): category is ListedCategory =>
  Object.hasOwn(categoryWords, category);

/** "1,245": a number as the site writes it. */
export const inDigits = (count: number): string => count.toLocaleString("en");

/** "95 charts", "1 chart". */
export function countOf(category: ListedCategory, count: number): string {
  const { one, several } = categoryWords[category];
  return `${inDigits(count)} ${count === 1 ? one : several}`;
}

/** What a link to all of them says: "All 95 charts", and of a few "Both charts" or "The one chart". */
export function allOf(category: ListedCategory, count: number): string {
  const { one, several } = categoryWords[category];
  if (count === 1) return `The one ${one}`;
  return count === 2 ? `Both ${several}` : `All ${countOf(category, count)}`;
}

/** The heading of a category's page: "95 React charts". */
export function categoryHeading(category: ListedCategory, count: number): string {
  const { one, several } = categoryWords[category];
  return `${inDigits(count)} React ${count === 1 ? one : several}`;
}
