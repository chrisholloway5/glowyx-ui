/*
 * Everything the section says, and the shape of what your server knows of a report. Each export goes into the
 * prop of its name.
 */

/** A figure of this span of time, and the one of a year before. */
export interface Pair {
  now: number;
  before: number;
}
export interface Amount extends Pair {
  id: string;
  label: string;
}
export interface Repair {
  id: string;
  /** Such as "2026-02-11". */
  day: string;
  what: string;
  place: string;
  by: string;
  /** Leave it out for people who may not see any money. */
  cost?: number;
}
/** One week of a chart. */
export interface Week {
  /** Its Monday, such as "2026-02-09". */
  week: string;
  /** Null when nothing was measured. */
  now: number | null;
  before: number | null;
}

/** The charts, which are loaded one by one after the report. */
export type ChartId = "visits" | "heat";
export type ChapterId = "summary" | ChartId | "money" | "repairs" | "outlook";

/** What your server leaves out of it has no chapter, no figure on top and no file. */
export interface Report {
  /** The first and the last day. */
  from: string;
  to: string;
  isDraft?: boolean;
  /** Goes up whenever it is made anew. */
  version: number;
  /** When this version was made, by whom, and what is new in it. */
  made: string;
  by: string;
  change?: string;
  /** The sums. The rows of a chart have to add up to them. */
  visits?: Pair;
  /** In megawatt hours. */
  heat?: Pair;
  /** The rows of the charts that your server has at hand. It is asked for the others one by one. */
  weeks?: Partial<Record<ChartId, readonly Week[]>>;
  income?: readonly Amount[];
  costs?: readonly Amount[];
  repairs?: readonly Repair[];
  /** What the charts mark: a week, and what was different in it. */
  mark?: { week: string; label: string };
  /** What somebody has written, one text a paragraph. The first sentence of a chapter is made of the figures. */
  words: Partial<Record<ChapterId, readonly string[]>>;
  /** What comes next. */
  outlook?: readonly { day: string; what: string; by: string }[];
}

export type Found =
  | { report: Report }
  | {
      /**
       * There never was one, the time isn't over yet, it is being made at the moment, or whoever is signed in may
       * not read it.
       */
      missing: "unknown" | "later" | "making" | "denied";
      /** The day on which a later one is made. */
      day?: string;
    };

interface Asked {
  /** Ends a request whose answer nobody needs any more. */
  signal: AbortSignal;
}
export interface ReportServer {
  open: (period: string, asked: Asked) => Promise<Found>;
  /** The weeks of one chart, the oldest first, as they are in this version of the report. */
  weeks: (period: string, chart: ChartId, asked: Asked & { version: number }) => Promise<Week[]>;
}

/** The language of the page, for its numbers and days. */
export const locale = "en-US";
export const currency = "EUR";
/** What the reports are about. */
export const subject = "Ostrand Swimming Hall";

/** The reports there are, the newest first. Without a period in the address the first one opens that isn't `isAhead`. */
export const periods: readonly { id: string; label: string; isAhead?: boolean }[] = [
  { id: "2026-Q2", label: "Second quarter of 2026", isAhead: true },
  { id: "2026-Q1", label: "First quarter of 2026" },
  { id: "2025-Q4", label: "Fourth quarter of 2025" },
];

export const labels = {
  title: (subject: string, period: string) => `${subject}: ${period.toLowerCase()}`,
  period: "Report",
  copyLink: "Copy the link",
  copied: "The link is copied.",
  notCopied: "Your browser didn't allow it. Copy the address from the top of the window.",
  print: "Print or PDF",
  contents: "In this report",

  span: (from: string, to: string) =>
    `Whole weeks from ${from} to ${to}, next to the same weeks a year before`,
  version: (version: number, day: string, by: string) => `Version ${version}, ${day}, ${by}`,
  change: (what: string) => `New in this version: ${what}`,
  draft: "Draft",
  draftText: "This is a draft. Its figures and words may still change.",
  readAt: "Read it online:",

  chapters: {
    summary: "The quarter in short",
    visits: "Visits",
    money: "Money",
    heat: "Heat",
    repairs: "Repairs",
    outlook: "What comes next",
  } satisfies Record<ChapterId, string>,

  /** How this year stands to the one before, for the sentences below. */
  compared: {
    visits: {
      more: (percent: string) => `${percent} more than`,
      less: (percent: string) => `${percent} fewer than`,
      same: "as many as",
    },
    heat: {
      more: (percent: string) => `${percent} more than`,
      less: (percent: string) => `${percent} less than`,
      same: "as much as",
    },
  },
  /** The first sentence of each chapter. */
  saidVisits: (visits: string, compared: string | undefined) =>
    `The hall counted ${visits} visits${compared ? `, ${compared} a year before` : ""}.`,
  saidMoney: (income: string, costs: string) =>
    `The hall took in ${income} and cost ${costs} to run.`,
  saidLoss: (loss: string, before: string) => `The town pays the difference of ${loss}. ${before}`,
  saidGain: (gain: string, before: string) => `That leaves ${gain}. ${before}`,
  lossBefore: (loss: string) => `A year before it was a loss of ${loss}.`,
  gainBefore: (gain: string) => `A year before it was a gain of ${gain}.`,
  heat: (amount: string) => `${amount} megawatt hours`,
  heatShort: "MWh",
  saidHeat: (heat: string, compared: string | undefined) =>
    `Water and air took ${heat} of heat${compared ? `, ${compared} a year before` : ""}.`,
  saidRepairs: (count: string, isOne: boolean, cost: string | undefined) =>
    `${count} ${isOne ? "repair was" : "repairs were"} done${cost ? `, for ${cost} in all` : ""}.`,
  noRepairs: "Nothing had to be repaired.",

  now: "This quarter",
  before: "A year before",
  difference: "Change",
  fromBefore: "from a year before",
  up: "Up",
  down: "Down",
  noChange: "No change",
  noEarlier: "Nothing to compare with",

  choose: "Choose a report",
  /** Said once a report that somebody has chosen or waited for is there. */
  ready: (title: string) => `${title}. The report is there.`,

  figure: (number: string) => `Figure ${number}.`,
  table: (number: string) => `Table ${number}.`,
  visitsChart: "Visits in each week",
  visitsUnit: "Visits",
  heatChart: "Heat in each week, in megawatt hours",
  heatUnit: "Megawatt hours",
  moneyTable: "Income and costs",
  repairsTable: "Every repair of the quarter",
  week: "Week from",
  what: "What",
  place: "Where",
  by: "Done by",
  day: "Day",
  cost: "Cost",
  income: "Income",
  costs: "Costs",
  sumIncome: "All income",
  sumCosts: "All costs",
  result: "Result",
  sum: "In all",
  file: "CSV",
  download: (name: string) => `Download as CSV: ${name}`,

  loading: "Loading the report",
  loadingChart: "Loading the chart",
  failed: "The report could not be loaded.",
  failedChart: "This chart could not be loaded. The rest of the report is complete.",
  noWeeks: "There are no weeks to draw.",
  noValue: "Not measured",
  retry: "Try again",
  newer: (version: number) => `Version ${version} of this report is there by now.`,
  showNewer: "Show it",

  unknown: "There is no such report",
  unknownText: "The link may be old or incomplete. The reports there are stand in the list above.",
  later: "This report isn't made yet",
  laterText: "It is made when the quarter is over.",
  laterDay: (day: string) => `It is made on ${day}, when the quarter is over.`,
  making: "The report is being made",
  makingText: "This takes a few minutes. It appears here by itself.",
  denied: "You may not read this report",
  deniedText: "Ask whoever sent you the link to let you in.",
  toNewest: "Open the newest report",
};
