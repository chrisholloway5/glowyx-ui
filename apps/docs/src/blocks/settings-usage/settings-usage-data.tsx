/** Something the plan has a limit for. */
export interface Quota {
  id: string;
  label: string;
  /** What is counted, as it stands after the numbers: "8,240 of 10,000 requests". */
  unit: string;
  used: number;
  /** `null` when there is no limit. */
  included: number | null;
  /** The day on which it starts from nothing again. `null` for what stays until somebody deletes it. */
  startsAgain: string | null;
  /** What happens at the limit, and what helps. */
  note: string;
}

export interface UsedBy {
  name: string;
  used: number;
  href?: string;
}

/** What is counted by the day, and paid by use. */
export interface Metered extends Quota {
  /** What was used on each day, from the first of the month on. The last one may have just begun. */
  days: readonly number[];
  /** What your server expects by the end of the month, and what the part above the included would cost. */
  forecast: { used: number; extra: string | null } | null;
  /**
   * What the part above the included has cost so far: a decimal in the currency. `null` for a plan that ends at
   * its limit, where nothing costs more.
   */
  extra: string | null;
  /** Your server refuses more: the plan ends there, or the stop of your customer is reached. */
  isStopped: boolean;
  /** Who or what used it, in lists to choose from. What they leave out is shown as the rest. */
  by: readonly { id: string; label: string; rows: readonly UsedBy[] }[];
}

export interface UsageMonth {
  /** "2026-06". */
  month: string;
  /** How far the numbers reach. `null` for a month that is over and counted. */
  countedUntil: string | null;
  metered: Metered;
  /** The other limits of the plan. Empty for a month that is over, as they are only known for today. */
  others: readonly Quota[];
}

/** What your customer wants to hear, and where it has to stop. */
export interface Limits {
  /** Write to them at so many per cent of the included. `null`: don't. */
  tellAt: number | null;
  /** The most that a month may cost on top, a decimal in the currency. `null`: no stop. */
  stopAt: string | null;
}

export const usage: UsageMonth = {
  month: "2026-06",
  countedUntil: "2026-06-18T09:30:00Z",
  metered: {
    id: "requests",
    label: "Requests",
    unit: "requests",
    used: 8240,
    included: 10000,
    startsAgain: "2026-07-01",
    note: "What your keys and connections ask of Tolmere. Each further 1,000 costs $2.00.",
    days: [571, 634, 602, 588, 547, 64, 41, 612, 655, 629, 598, 560, 72, 38, 441, 668, 702, 218],
    forecast: { used: 13700, extra: "7.40" },
    extra: "0.00",
    isStopped: false,
    by: [
      {
        id: "plans",
        label: "By plan",
        rows: [
          { name: "Harbour festival", used: 5026, href: "#harbour-festival" },
          { name: "Winter programme", used: 1730, href: "#winter-programme" },
          { name: "Quay reopening", used: 806, href: "#quay-reopening" },
          { name: "Rowing weekend", used: 312, href: "#rowing-weekend" },
        ],
      },
      {
        id: "people",
        label: "By person",
        rows: [
          { name: "Priyanka Venkataraghavan", used: 5410 },
          { name: "Ada Berg", used: 1204 },
          { name: "Tendai Muroyi", used: 903 },
          { name: "Layla Haddadin", used: 410 },
        ],
      },
    ],
  },
  others: [
    {
      id: "files",
      label: "Files",
      unit: "GB",
      used: 62,
      included: 100,
      startsAgain: null,
      note: "At the limit nothing new can be uploaded. What is there stays.",
    },
    {
      id: "seats",
      label: "People",
      unit: "seats",
      used: 9,
      included: 9,
      startsAgain: null,
      note: "One more person costs $12.00 a month.",
    },
  ],
};

/** The first month there are numbers for. */
export const firstMonth = "2026-04";

export const limits: Limits = { tellAt: 80, stopAt: null };

/** An ISO 4217 code. */
export const currency = "USD";

/** Where the plan is changed. */
export const planHref = "#plans";

/** Whose clock the times are written by. */
export const timeZone = "Europe/London";

/** The language of the numbers, dates and sums. */
export const locale = "en-US";

export const labels = {
  title: (month: string) => `Used in ${month}`,
  /** `null` for a month that is over and counted. */
  counted: (until: string | null) =>
    until
      ? `Counted up to ${until}. What you do now is here within an hour.`
      : "This month is over, and all of it is counted.",
  usedOf: (used: string, included: string | null, unit: string) =>
    included === null ? `${used} ${unit}, without a limit` : `${used} of ${included} ${unit}`,
  states: { near: "Close to the limit", full: "All in use", over: "Above the limit" },
  startsAgain: (day: string) => `Starts again on ${day}.`,
  stays: "It doesn’t start again: it is what there is now.",

  over: (included: string, unit: string) => `The ${included} included ${unit} are used up`,
  /** `sum` is what the rest has cost so far. */
  overText: (sum: string, day: string | null) =>
    `Everything goes on, and what comes on top is on the next bill: ${sum} so far.${day ? ` It starts again on ${day}.` : ""}`,
  stopped: (unit: string) => `New ${unit} are refused`,
  /** Comes first when it was the own stop, and not the end of the plan. */
  stoppedAt: (sum: string) =>
    `Your stop at ${sum} is reached. You can raise it at the end of this page.`,
  stoppedText: (day: string | null) =>
    `Your keys and connections get no answer${day ? ` until ${day}` : ""}. In Tolmere itself all goes on.`,
  changePlan: "Change the plan",
  warning: "Warning:",

  chart: (unit: string) => `All ${unit} of the month, day by day`,
  day: "Day",
  soFar: "Used so far",
  included: "Included",
  /** Stands after the number of a day to come. */
  forecastWord: "at this pace",
  forecast: (used: string, unit: string, day: string) =>
    `At this pace it will be about ${used} ${unit} by ${day}.`,
  forecastWithin: "The plan holds that.",
  forecastOver: (more: string, sum: string) =>
    `That is ${more} more than the plan holds, and costs ${sum}.`,
  /** For a plan that ends at its limit. */
  forecastEnds: (more: string) =>
    `That is ${more} more than the plan holds, and those would be refused.`,
  /** The sum of the stop is reached before that. */
  forecastStops: (sum: string) =>
    `The plan holds less, and your stop at ${sum} comes first: what is above it is refused.`,
  tooEarly: "A forecast needs five days, so there is none yet.",
  /** For a month that is over. */
  total: (used: string, unit: string) => `${used} ${unit} in all.`,
  totalWithin: "The plan held that.",
  totalOver: (more: string, sum: string) =>
    `That was ${more} more than the plan held, and cost ${sum}.`,

  by: "Who and what used it",
  /** The name of the choice, for a screen reader. */
  showBy: "Show",
  share: "The share is that of the whole month.",
  rest: "Everything else",
  more: "Show all {count}",
  fewer: "Show fewer",

  none: "Nothing was counted in this month.",
  nothing: "Usage",
  noneYet:
    "Nothing has been counted yet. The first numbers are here an hour after the first request.",
  loading: "Loading the month",
  noAnswer: "No answer came, so this month can’t be shown.",
  again: "Try again",
  error: "Error:",
  noValue: "Not counted",

  /** The words of the arrows. The month they lead to stands behind them: "Month before, May 2026". */
  month: { period: "Month", previous: () => "Month before", next: () => "Month after" },
  thisMonth: "This month",
  soFarIn: (month: string) => `${month} so far`,

  limits: "Notice and stop",
  limitsText: "They hold for every month.",
  tell: "Write to me before it is used up",
  tellText: "Once a month, to everybody who looks after the plan.",
  tellAt: "At this share of the included",
  noTellAt: "Enter a share between 10 and 100 per cent.",
  stop: "Stop at a sum",
  stopText: "Without a stop everything goes on, and what comes on top is on the next bill.",
  stopAt: "At most on top in a month",
  noStopAt: "Enter a sum. 0 stops at what is included.",
  increase: "More",
  decrease: "Less",
  askTitle: (sum: string) => `Stop at ${sum}?`,
  /** `unit` is what is refused. */
  askText: (unit: string) =>
    `Once that is reached, new ${unit} are refused until the next month, at night and at weekends too. Your keys and connections then get no answer. In Tolmere itself all goes on.`,
  /** The sum is spent already, so it stops at once. `spent` is what this month has cost on top so far. */
  askNowText: (unit: string, spent: string) =>
    `This month has cost ${spent} on top already, so new ${unit} are refused at once, and until the next month. Your keys and connections then get no answer. In Tolmere itself all goes on.`,
  ask: "Set the stop",
  cancel: "Leave it",
  form: {
    save: "Save",
    saved: "Saved",
    nothing: "Nothing to save",
    failed: "No answer came, so it may not be saved. Try again.",
    wait: "That wasn’t saved. Wait a moment and try again.",
    invalid: "Some fields need a look",
    changedElsewhere: "This was changed elsewhere while you were typing.",
    takeOver: "Show the new values",
    leaveTitle: "Leave without saving?",
    leaveText: "What you changed here will be lost.",
    stay: "Keep editing",
    leave: "Leave",
  },
  /** Stands there until `actions` are yours. */
  sample: "This is a sample: nothing was saved.",
};
