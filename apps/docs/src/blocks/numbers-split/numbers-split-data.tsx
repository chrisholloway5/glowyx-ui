import type { ReactNode } from "react";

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

/** The language of the numbers: that of the page. */
export const locale = "en-US";

/** Sillmoor, the studio on all pages of this kind, and its figures are made up. */
export const text = {
  title: "We count the second summer, not the opening",
};

/** One or two paragraphs: what you count, and why. */
export const story: readonly ReactNode[] = [
  "Every garden looks good on the day the ribbon is cut. So in the second summer we go back to each one, sit there for an hour, and count who comes.",
  "The three that stand empty are on the list like the others. Ask, and we tell you what we got wrong.",
];

/** Where the counting is explained, or `null`. */
export const link: { label: string; href: string } | null = {
  label: "How we count",
  href: "#how-we-count",
};

export const labels = {
  /** Follows a number that is a part of another: "43 of 46". */
  of: (whole: string) => `of ${whole}`,
  /** In place of a figure that is `null`. */
  unknown: "Not counted yet",
};

/** Three to five. The first stands alone and large. Say of each how it was counted. */
export const figures: readonly ExplainedFigure[] = [
  {
    label: "places are used the way they were drawn",
    value: 43,
    of: 46,
    text: "Counted on our own visits, up to September 2026.",
  },
  {
    label: "less lawn to mow",
    value: 0.6,
    format: { style: "percent" },
    text: "Over all 19 private gardens, measured on the plans before and after.",
  },
  {
    label: "trees came through their third winter",
    value: 212,
    of: 230,
    text: "Planted from 2019 to 2023. We replace the others and pay for them.",
  },
  {
    label: "from the first walk to three plans",
    value: 9,
    format: { style: "unit", unit: "week", unitDisplay: "long" },
    text: "For half of our clients it was shorter. The longest wait was thirty, and our fault.",
  },
  {
    label: "benches had to be mended",
    value: null,
    text: "We ask all owners in May and write the number here.",
  },
];
