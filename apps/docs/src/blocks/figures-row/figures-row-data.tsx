export interface Figure {
  id: string;
  /** What it is, in two or three words. With an address or `onOpen` this is what opens the tile. */
  name: string;
  /** `null` when nobody knows it: the tile shows a dash. */
  value: number | null;
  /** The same figure for the time before. Without one, or with one below zero, nothing is compared. */
  before?: number | null;
  /** How to write it: `Intl.NumberFormat` options, such as a currency or a unit. */
  format?: Intl.NumberFormatOptions;
  /** A rate, such as 0.031 for 3.1%. It changes in points: from 2% to 3% is one point and not 50%. */
  rate?: boolean | undefined;
  /** Which way is good, `"more"` by default. */
  better?: "more" | "less" | "neither" | undefined;
  /** Its course, oldest first, for the small line. `null` leaves a gap. */
  trend?: readonly (number | null)[];
  /** The page with more about it. */
  href?: string;
  /** While this one is on its way, or when it could not be loaded. The others stand meanwhile. */
  status?: "loading" | "error";
}

/** The language of the numbers: that of the page. */
export const locale = "en-US";

export const text = {
  title: "August at the workshop",
  /** Says once, for all of them, what they are compared with. `null` without an earlier time. */
  comparison: "1 to 26 August, compared with the same days in July",
};

/** Three to six. The ones that somebody acts on, and not all that can be counted. */
export const figures: readonly Figure[] = [
  {
    id: "finished",
    name: "Jobs finished",
    value: 142,
    before: 131,
    trend: [9, 12, 10, 11, 8, 13, 11, 10, 12, 11, 9, 14, 12],
    href: "#jobs-finished",
  },
  {
    id: "income",
    name: "Income",
    value: 18460,
    before: 16920,
    format: { style: "currency", currency: "EUR", maximumFractionDigits: 0 },
    trend: [1180, 1420, 1290, 1510, 1060, 1640, 1390, 1310, 1580, 1450, 1220, 1790, 1620],
    href: "#income",
  },
  {
    id: "time",
    name: "Average time to finish",
    value: 2.6,
    before: 3.1,
    format: { style: "unit", unit: "day", unitDisplay: "long", maximumFractionDigits: 1 },
    better: "less",
    trend: [3.2, 3, 3.1, 2.9, 2.8, 2.9, 2.6, 2.5, 2.7, 2.4, 2.5, 2.3, 2.4],
    href: "#time-to-finish",
  },
  {
    id: "reopened",
    name: "Jobs reopened",
    value: 0.031,
    before: 0.035,
    rate: true,
    better: "less",
    trend: [
      0.04, 0.036, 0.034, 0.038, 0.033, 0.03, 0.035, 0.031, 0.029, 0.032, 0.028, 0.027, 0.026,
    ],
    href: "#jobs-reopened",
  },
];

/** The words of its states. The functions put a number into a sentence, each language in its own order. */
export const labels = {
  /** Names the list where the section has no title. */
  list: "Figures",
  up: (amount: string) => `Up ${amount}`,
  down: (amount: string) => `Down ${amount}`,
  points: (amount: string) => `${amount} points`,
  better: (change: string) => `${change}, better`,
  worse: (change: string) => `${change}, worse`,
  same: "No change",
  /** Where there was none before: no percentage says how much more that is. */
  new: "New",
  noValue: "No figure",
  loading: "Loading",
  loaded: "Figures loaded",
  failed: "Could not be loaded",
  /** Said to a screen reader. */
  failedOf: (name: string) => `${name} could not be loaded`,
  retry: "Try again",
  retryOf: (name: string) => `Try again to load ${name}`,
};
