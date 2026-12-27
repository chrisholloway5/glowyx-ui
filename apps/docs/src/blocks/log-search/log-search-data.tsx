import type { LiveTimeWindowLabels } from "glowyx-ui";

export const locale = "en-US";

export const text = {
  title: "Log search",
  description: "Search by time and words, and narrow by what an entry says.",
};

/** What entries can be narrowed by, with the values that are most common. */
export const fields = [
  {
    id: "level",
    label: "Level",
    values: [
      { value: "error", count: 42 },
      { value: "warn", count: 118 },
      { value: "info", count: 2310 },
    ],
  },
  {
    id: "service",
    label: "Service",
    values: [
      { value: "checkout", count: 1204 },
      { value: "search", count: 803 },
      { value: "mail", count: 463 },
    ],
  },
];

/** Searches that people keep. */
export const saved: readonly { label: string; query: string }[] = [
  { label: "Errors of checkout", query: 'level:"error" service:"checkout"' },
  { label: "Slow requests", query: '"slow request"' },
];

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
  onlyOf: (field: string, value: string) => `Only ${field}: ${value}`,
  withoutOf: (field: string, value: string) => `Without ${field}: ${value}`,
  copyEntry: "Copy entry",
  bars: "Entries over time",
  barsSummary: (total: string, errors: string) => `${total} entries, ${errors} of them errors.`,
  bar: (time: string, count: string, errors: string) =>
    `${time}: ${count} entries, ${errors} errors`,
  searching: "Searching…",
  found: (count: string) => `${count} entries`,
  one: "1 entry",
  tooMany: (shown: string, total: string) => `${shown} of ${total} shown. Narrow the search.`,
  more: "Load more",
  nothing: "Nothing matches in this time.",
  wider: "Search a wider time",
  failed: "The search failed.",
  countsFailed: "The bars could not be counted.",
  retry: "Try again",
  held: (count: string) => `${count} new`,
  came: (count: string) => `${count} new entries`,
  period: "Time shown",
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
