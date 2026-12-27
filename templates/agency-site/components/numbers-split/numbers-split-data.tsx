import type { ReactNode } from "react";
import { hasPage, pages } from "@/content/site";

export interface ExplainedFigure {
  /** What is counted, as people would say it after the number: "less lawn to mow". */
  label: string;
  /** `null` for a figure that nobody knows yet. The page says so, and doesn't say 0. */
  value: number | null;
  /** The number it is a part of: "43 of 46" says more than 93%. */
  of?: number;
  /** How to write it: `Intl.NumberFormat` options, such as a unit, a currency or `style: "percent"`. */
  format?: Intl.NumberFormatOptions;
  /** How it was counted, over what time, or what is behind it. */
  text?: ReactNode;
}

export { locale } from "@/content/words";

export const text = {
  title: "We have built 103 stairs, and we know which three creak",
};

/** One or two paragraphs: what you count, and why. */
export const story: readonly ReactNode[] = [
  "A year after a stair is finished, two of us go back with a hammer, a level and a cake. We walk up and down, and write down what we hear.",
  "These numbers come from there. Not all of them are good, and those that aren't have taught us more.",
];

/** Where the counting is explained, or `null`. */
export const link: { label: string; href: string } | null = hasPage(pages.work)
  ? { label: "What we would do differently", href: pages.work.href }
  : null;

export const labels = {
  /** Follows a number that is a part of another: "43 of 46". */
  of: (whole: string) => `of ${whole}`,
  /** In place of a figure that is `null`. */
  unknown: "Not counted yet",
};

/** Three to five. The first stands alone and large. Say of each how it was counted. */
export const figures: readonly ExplainedFigure[] = [
  {
    label: "of our stairs creak",
    value: 3,
    of: 103,
    text: "Two landings, and one knot in a third step. We have been back to all of them.",
  },
  {
    label: "at most between two steps of one stair",
    value: 2,
    format: { style: "unit", unit: "millimeter" },
    text: "The worst we have measured since 2019. Feet notice from about five on.",
  },
  {
    label: "from the first talk to the first step up",
    value: 19,
    format: { style: "unit", unit: "week", unitDisplay: "long" },
    text: "For half of our stairs it was shorter. Cliffs and councils take longer.",
  },
  {
    label: "stairs we have talked people out of",
    value: 14,
    text: "Twice it became a lift, once a ramp, and eleven times the old one was fine.",
  },
  {
    label: "people turn round halfway to the beach",
    value: null,
    text: "There is a counter on the sixth landing now. We read it in May.",
  },
];
