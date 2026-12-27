import type { ReactNode } from "react";

/** One thing to know. Leave out what you don't know: a dash tells people nothing. */
export interface ProductFact {
  label: string;
  /** Words, or a measure in both systems, between which people switch. */
  value: ReactNode | { metric: string; imperial: string };
  /** Only for these kinds: `{ Size: "L" }`. It takes the place of the one with the same label for all. */
  when?: Readonly<Record<string, string>> | undefined;
}

export interface ProductFactGroup {
  title: string;
  facts: readonly ProductFact[];
}

export interface ProductDownload {
  /** With its ending, which tells the kind. */
  name: string;
  href: string;
  bytes?: number | undefined;
}

/** What people read, by the names of the props. */
export const text = { title: "What you would ask at the counter" };

/** The first paragraph stands above the picture. A long story folds after some lines on a phone. */
export const story: readonly ReactNode[] = [];

/** Each page passes a drawing with the measures. */
export const picture: ReactNode = null;

/** Two or three. Each says one thing that people would ask in a shop. */
export const highlights: readonly { icon: ReactNode; title: string; text: string }[] = [];

export const groups: readonly ProductFactGroup[] = [];

/** How to look after it. */
export const care: readonly string[] = [];

export const downloads: readonly ProductDownload[] = [];

/** What is chosen on the page, such as `{ Size: "L" }`, for facts that depend on it. */
export const chosen: Readonly<Record<string, string>> = {};

/** What measures begin with. People can switch. */
export const units: "metric" | "imperial" = "metric";

export { locale } from "@/content/shop";

export const labels = {
  units: "Units",
  metric: "cm, g",
  imperial: "in, lb",
  care: "So that it lasts",
  downloads: "To download",
  /** Beside a fact that is another one for what was chosen. */
  only: (chosen: readonly string[]) => `for ${chosen.join(", ")}`,
  /** On a phone, under the first lines of each part. */
  more: "Show all",
  less: "Show less",
};
