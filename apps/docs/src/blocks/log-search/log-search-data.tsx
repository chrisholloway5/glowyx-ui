import type { LiveTimeWindowLabels } from "glowyx-ui";

export const locale = "en-US";

export const text = {
  title: "Log search",
  description: "Search by time and words, and narrow by what an entry says.",
};

/** What entries can be narrowed by. Yours may say how many each value has, as `count`. */
export const fields = [
  {
    id: "level",
    label: "Level",
    values: [{ value: "error" }, { value: "warn" }, { value: "info" }],
  },
  {
    id: "service",
    label: "Service",
    values: [{ value: "checkout" }, { value: "search" }, { value: "mail" }],
  },
];

/** Searches that people keep. */
export const saved: readonly { label: string; query: string }[] = [
  { label: "Errors of checkout", query: 'level:"error" service:"checkout"' },
  { label: "Slow requests", query: '"slow request"' },
];

const entries = (count: number, written: string) =>
  count === 1 ? "1 entry" : `${written} entries`;

/** Where a word depends on a number, it gets the number and how that is written in `locale`. */
export const labels = {
  search: "Search logs",
  run: "Search",
  hint: "Find in page only searches the entries that are shown here.",
  saved: "Saved searches",
  copy: "Copy link",
  copied: "Link copied",
  copyFailed: "Could not copy",
  live: "Live",
  keys: "Move with J and K",
  entries: "Log entries",
  time: "Time",
  level: "Level",
  source: "Source",
  message: "Message",
  values: "All values",
  only: "Only this",
  without: "Without this",
  /** Their full names begin with what is seen, for people who speak to their computer. */
  onlyOf: (field: string, value: string) => `Only this: ${field} ${value}`,
  withoutOf: (field: string, value: string) => `Without this: ${field} ${value}`,
  copyEntry: "Copy entry",
  bars: "Entries over time",
  /** What the entries and the errors of a stretch come to. */
  counted: (count: number, written: string, errors: number, writtenErrors: string) =>
    `${entries(count, written)}, ${errors === 1 ? "1 error" : `${writtenErrors} errors`}`,
  bar: (time: string, counted: string) => `${time}: ${counted}`,
  count: "Entries",
  errors: "Errors",
  searching: "Searching…",
  found: entries,
  tooMany: (shown: string, total: string) => `${shown} of ${total} shown. Narrow the search.`,
  /** Where nobody knows how many there are. */
  andMore: (shown: string) => `${shown} shown, and there are more. Narrow the search.`,
  /** Live entries have pushed out all that was there. */
  newest: (shown: string) => `Only the newest ${shown} are shown.`,
  again: "Search again",
  more: "Load more",
  nothing: "Nothing matches in this time.",
  wider: "Search a wider time",
  failed: "The search failed.",
  late: "No answer yet. Try again.",
  countsFailed: "The bars could not be counted.",
  retry: "Try again",
  held: (_count: number, written: string) => `${written} new`,
  came: (count: number, written: string) =>
    count === 1 ? "1 new entry" : `${written} new entries`,
  liveFailed: "Live didn't start.",
  period: "Time shown",
  periodFailed: "Load the times again",
  /** The words of the time window. */
  window: {
    group: "Time shown",
    last: (length: string) => `Last ${length}`,
    live: (window: string) => `${window}, live`,
    back: "Back",
    on: "On",
    narrower: "Half as long",
    wider: "Twice as long",
    now: "Now",
    hold: "Hold still",
    choices: "Lengths",
    field: "Type a time",
    show: "Show",
    invalid: "Try “last 90 min” or “14:00 to 14:30”.",
    from: "From",
    to: "To",
  } satisfies Partial<LiveTimeWindowLabels>,
};
