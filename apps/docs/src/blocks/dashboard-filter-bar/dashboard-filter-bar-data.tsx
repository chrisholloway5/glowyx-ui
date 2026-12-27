import type { DashboardStateLabels, FilterBarLabels, QueryField, QueryWords } from "glowyx-ui";

export const locale = "en-US";

export const text = {
  title: "Sales",
};

/** What people can filter by. The ids are the keys of your rows and the names in the address. */
export const fields: readonly QueryField[] = [
  {
    id: "country",
    label: "Country",
    kind: "choice",
    options: [
      { value: "de", label: "Germany" },
      { value: "it", label: "Italy" },
      { value: "fr", label: "France" },
    ],
  },
  {
    id: "channel",
    label: "Channel",
    kind: "choice",
    options: [
      { value: "shop", label: "In the shop" },
      { value: "web", label: "On the web" },
    ],
  },
  { id: "total", label: "Order total", kind: "number" },
];

/** The fields that always show a chip. */
export const pinned: readonly string[] = ["country"];

export interface DashboardView {
  id: string;
  label: string;
  /** As the address has it: what `state.query` says. */
  query: string;
}

export const views: readonly DashboardView[] = [
  { id: "web", label: "Web orders", query: "?channel=web" },
  { id: "large", label: "Large orders", query: "?total=>100" },
];

export interface Order {
  country: string;
  channel: string;
  total: number;
}

/** Sample orders of a made-up shop. The dashboard below counts those that the filters leave. */
export const orders: readonly Order[] = [
  { country: "de", channel: "web", total: 64 },
  { country: "de", channel: "shop", total: 210 },
  { country: "it", channel: "web", total: 38 },
  { country: "it", channel: "shop", total: 145 },
  { country: "de", channel: "web", total: 92 },
  { country: "fr", channel: "shop", total: 180 },
  { country: "fr", channel: "web", total: 120 },
];

export const labels = {
  search: "Filter this page",
  period: "Period",
  periodIs: (period: string) => `Period: ${period}`,
  view: "Saved view",
  noView: "No saved view",
  changed: "Changed",
  update: "Update view",
  saveAs: "Save as new",
  name: "Name of the view",
  save: "Save",
  cancel: "Cancel",
  saveFailed: "The view could not be saved.",
  add: "Filter",
  normal: "Back to normal",
  filters: "Filters",
  filtersChosen: (count: string) => `Filters, ${count} chosen`,
  apply: "Apply",
  close: "Close",
  updating: "Updating…",
  results: (count: string) => `${count} results`,
  oneResult: "1 result",
  noMatch: "Nothing matches. Try another period or fewer filters.",
  dropped: (list: string) => `This link names things that are gone: ${list}.`,
  notFiltered: (list: string) => `Not filtered by ${list}.`,
  orders: "Orders",
  revenue: "Revenue",
  stock: "Items in stock",
  currency: "EUR",
  state: {
    presets: {
      today: "Today",
      yesterday: "Yesterday",
      "last-7-days": "Last 7 days",
      "last-14-days": "Last 14 days",
      "last-30-days": "Last 30 days",
      "last-90-days": "Last 90 days",
      "this-week": "This week",
      "last-week": "Last week",
      "this-month": "This month",
      "last-month": "Last month",
      "this-quarter": "This quarter",
      "last-quarter": "Last quarter",
      "this-year": "This year",
      "last-year": "Last year",
      "year-to-date": "Year to date",
    },
    comparisons: {
      "previous-period": "the period before",
      "previous-year": "the year before",
      "same-weekdays": "the same weekdays a year before",
    },
    comparedWith: (what: string) => `compared with ${what}`,
    not: (what: string) => `not ${what}`,
  } satisfies Partial<DashboardStateLabels>,
  /** The words of the chips. Leave out what may stay English. */
  chips: {} as Partial<FilterBarLabels>,
  words: {} as QueryWords,
};
