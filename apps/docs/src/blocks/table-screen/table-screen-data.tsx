import type { DataTableState, QueryCondition, StatusProps, TableView } from "glowyx-ui";

export type State = "planned" | "loading" | "underway" | "delivered" | "failed";

/** A row of the list. */
export interface Delivery {
  id: string;
  customer: string;
  place: string;
  depot: string;
  state: State;
  /** It should be there by now and isn't. Your server says so, whose clock is right. */
  late: boolean;
  /** The day it is due, "2026-03-18". */
  day: string;
  driver: string | null;
  /** In kg. Null until it has been weighed. */
  weight: number | null;
  worth: number;
  /** Goes up with each change, so that your server notices when somebody else was faster. */
  version: number;
}

/** What the list asks your server for. */
export type ListQuery = Pick<DataTableState, "search" | "filters" | "sort" | "page" | "pageSize">;

export interface ListAnswer {
  /** Those of the page that was asked for, and none when there is no such page. */
  rows: readonly Delivery[];
  /** How many match on all pages. */
  count: number;
  /** How many each view has, by its id. */
  views?: Readonly<Record<string, number>>;
  /** How many each choice of a filter would leave, by the column and the value. */
  counts?: Readonly<Record<string, Readonly<Record<string, number>>>>;
}

/** The rows a change is for: some of them, or all that match, of which nobody here has the list. */
export type Target =
  | {
      ids: readonly string[];
      /** The versions people have seen, of those that are known here. */
      versions: Readonly<Record<string, number>>;
    }
  | {
      query: Pick<ListQuery, "search" | "filters">;
      /** How many were agreed to. Refuse the change when there are more by now. */
      count: number;
    };

export type ListChange = { kind: "state"; state: State } | { kind: "delete" };

/** What a server may answer with in place of doing it, as to the forms of this library. */
export interface Refused {
  ok: false;
  /** Why. Without it the section says it in words of its own. */
  message?: string | undefined;
}

export interface Outcome {
  /** How many were changed. */
  done: number;
  /** Those that weren't, and why. */
  failed?: readonly { id: string; reason: string }[];
  /** Puts the others back as they were. Left out, there is no Undo. */
  undo?: () => Promise<Outcome | Refused>;
}

export interface ListServer {
  /** One page of what matches. */
  find: (query: ListQuery, options: { signal: AbortSignal }) => Promise<ListAnswer>;
  /** Changes or deletes. Left out for people who may only read: nothing can be ticked then. */
  change?: (target: Target, change: ListChange) => Promise<Outcome | Refused>;
  /** The rows for a file, without pages: all that match, or those with these ids. Left out, there is no Export. */
  all?: (
    query: Omit<ListQuery, "page" | "pageSize">,
    options: { ids?: readonly string[]; signal: AbortSignal },
  ) => Promise<readonly Delivery[]>;
}

/** The language of the page, for its numbers and days. */
export const locale = "en-US";
export const currency = "EUR";

export const text = {
  title: "Deliveries",
};

/** The words for a state, and its colour. */
export const states: Readonly<Record<State, { label: string; tone: StatusProps["tone"] }>> = {
  planned: { label: "Planned", tone: "default" },
  loading: { label: "Loading", tone: "warning" },
  underway: { label: "On the way", tone: "info" },
  delivered: { label: "Delivered", tone: "success" },
  failed: { label: "Failed", tone: "error" },
};

export const depots: readonly string[] = ["Birch Quay", "Long Yard", "Mill Siding", "North Gate"];

const only = (field: string, value: QueryCondition["value"]): QueryCondition => ({
  id: field,
  field,
  operator: "is",
  value,
});
const newest = [{ column: "day", direction: "descending" }] as const;

/** What stands above the list, side by side. The first one is there when the address says nothing. */
export const views: readonly TableView[] = [
  { id: "all", name: "All", state: { search: "", filters: [], sort: newest }, locked: true },
  {
    id: "late",
    name: "Late",
    state: {
      search: "",
      filters: [only("late", true)],
      sort: [{ column: "day", direction: "ascending" }],
    },
  },
  {
    id: "unweighed",
    name: "Not weighed",
    state: {
      search: "",
      filters: [{ id: "weight", field: "weight", operator: "empty", value: null }],
      sort: newest,
    },
  },
  {
    id: "failed",
    name: "Failed",
    state: { search: "", filters: [only("state", ["failed"])], sort: newest },
  },
];

export const labels = {
  count: (count: string, one: boolean) => (one ? "1 delivery" : `${count} deliveries`),
  add: "New delivery",
  // The columns
  id: "Number",
  customer: "Customer",
  place: "Place",
  depot: "Depot",
  state: "State",
  late: "Late",
  day: "Day",
  driver: "Driver",
  weight: "Weight",
  worth: "Worth",
  oldest: "Oldest first",
  newest: "Newest first",
  lightest: "Lightest first",
  heaviest: "Heaviest first",
  lowest: "Lowest first",
  highest: "Highest first",
  stateFirst: (state: string) => `${state} first`,
  noDriver: "No driver yet",
  noWeight: "Not weighed yet",
  // The tools
  list: "List of deliveries",
  search: "Search deliveries",
  searchHint: "Number or name",
  clearSearch: "Empty the search",
  refresh: "Load again",
  refreshed: "The list is up to date",
  export: "Export",
  fileName: "deliveries",
  columnsButton: "Columns",
  columnsLost: "The columns could not be loaded.",
  pages: "Pages of deliveries",
  // When something isn't there
  slow: "This takes longer than usual. You can wait, or load the list again.",
  failed: "The list could not be loaded.",
  failedOver: "The list could not be loaded again. What stands here may be out of date.",
  retry: "Try again",
  empty: "No delivery yet",
  emptyText: "The first one stands here as soon as somebody plans it.",
  noMatches: "No delivery is like that",
  noMatchesText: "Take a filter away, or search for something shorter.",
  clear: "Clear all",
  // What can be done to a row, and to many
  rowMenu: (id: string) => `Actions for ${id}`,
  open: "Open",
  markAs: "Mark as",
  mark: "Mark",
  change: "Change…",
  delete: "Delete",
  bar: "What to do with the ticked deliveries",
  // The question before a change
  ask: {
    delete: (count: string, one: boolean) =>
      one ? "Delete this delivery?" : `Delete ${count} deliveries?`,
    mark: (count: string, state: string, one: boolean) =>
      one ? `Mark this delivery as ${state}?` : `Mark ${count} deliveries as ${state}?`,
    /** `before` stands there when the list had another number of them. */
    all: (count: string, before: string | undefined) =>
      before === undefined
        ? `All ${count} that match now, also those on other pages.`
        : `${count} match by now. There were ${before} when you ticked them.`,
    /** Leave it empty if your server gives no `undo`. */
    undo: "You can undo it afterwards.",
    none: "None of them match any more. Nothing was changed.",
    cancel: "Cancel",
  },
  // What became of a change
  counting: "Counting how many match",
  notCounted: "It could not be counted how many match. Nothing was changed.",
  working: (count: string, one: boolean) =>
    one ? "Changing 1 delivery" : `Changing ${count} deliveries`,
  deleted: (count: string, one: boolean) =>
    one ? "1 delivery deleted" : `${count} deliveries deleted`,
  marked: (count: string, state: string, one: boolean) =>
    one ? `1 delivery is now: ${state}` : `${count} deliveries are now: ${state}`,
  notDone: (count: string, one: boolean) =>
    one ? "1 could not be changed" : `${count} could not be changed`,
  reason: (id: string, reason: string) => `${id}: ${reason}`,
  moreReasons: (count: string) => `and ${count} more`,
  undo: "Undo",
  undoing: "Putting them back",
  undone: (count: string, one: boolean) =>
    one ? "1 delivery is as before" : `${count} deliveries are as before`,
  refused: "This was refused. Nothing was changed.",
  silent:
    "No answer came back, so it isn’t clear what was changed. The list is being loaded again.",
  dismiss: "Close this message",
  // The parts of the table
  table: {
    selectPage: "Tick all on this page",
    selectRow: (id: string) => `Tick ${id}`,
    select: "Tick",
    sorted: (columns: readonly { column: string; direction: "ascending" | "descending" }[]) =>
      `Sorted by ${columns.map(({ column, direction }) => `${column}, ${direction === "ascending" ? "upwards" : "downwards"}`).join(", then by ")}`,
    unsorted: "Not sorted",
    matching: (count: string, total: string | undefined) =>
      total ? `${count} of ${total} match` : `${count} match`,
    retry: "Try again",
    loading: "Loading",
    yes: "Yes",
    no: "No",
    actions: "Actions",
    sortBy: "Sort by",
    sortOption: (column: string, direction: string) => `${column}: ${direction}`,
    ascending: "A to Z",
    descending: "Z to A",
  },
  views: {
    views: "Views",
    view: "View:",
    more: (count: number) => `${count} more`,
    changed: "with changes",
    locked: "can’t be changed",
    options: (name: string) => `Options for ${name}`,
    save: "Save changes",
    saveAs: "Save as new",
    undo: "Undo changes",
    rename: "Rename",
    moveEarlier: "Move earlier",
    moveLater: "Move later",
    delete: "Delete",
    deleteTitle: (name: string) => `Delete “${name}”?`,
    deleteText: "Only the view goes. The deliveries stay.",
    cancel: "Cancel",
    newView: "New view",
    name: "Name",
    submit: "Save",
    nameMissing: "Give it a name.",
    failed: "That didn’t work. Try again.",
  },
  filters: {
    filterBy: "Filter by",
    filters: "Filters",
    clear: "Clear",
    clearAll: "Clear all",
    apply: "Apply",
    show: (count: string | undefined) =>
      count === undefined ? "Show deliveries" : `Show ${count} deliveries`,
    close: "Close",
    search: (column: string) => `Search ${column}`,
    noMatch: "Nothing found",
    more: (shown: string, total: string) => `${shown} of ${total} shown. Search for the others.`,
    noValue: "Nothing there",
    loading: "Loading",
    failed: "Could not be loaded",
    retry: "Try again",
    from: "From",
    to: "To",
    contains: "Contains",
    is: "Is exactly",
    text: "Text",
    comparison: "Comparison",
    all: "All",
    yes: "Yes",
    no: "No",
    range: (from: string | undefined, to: string | undefined) =>
      from === undefined ? `up to ${to}` : to === undefined ? `from ${from}` : `${from} to ${to}`,
    matching: (count: string) => `Deliveries that match: ${count}`,
    active: "Filters in use",
    remove: (name: string) => `Remove ${name}`,
    removed: (name: string) => `${name} removed`,
  },
  /** For the filters in use, as sentences: "Weight is between 200 and 900". */
  words: {
    operators: {
      is: "is",
      "is-not": "is not",
      contains: "contains",
      "not-contains": "doesn’t contain",
      starts: "starts with",
      ends: "ends with",
      more: "is more than",
      "at-least": "is at least",
      less: "is less than",
      "at-most": "is at most",
      before: "is before",
      until: "is on or before",
      after: "is after",
      from: "is on or after",
      between: "is between",
      empty: "is missing",
      "not-empty": "is there",
    },
    yes: "yes",
    no: "no",
    missing: "(not set)",
  },
  columns: {
    hidden: (label: string, count: string) => `${label}, ${count} hidden`,
    search: "Find a column",
    noneFound: "No column has that name",
    pinnedStart: "Pinned to the start",
    columns: "Not pinned",
    pinnedEnd: "Pinned to the end",
    pin: (column: string) => `Pin ${column}`,
    pinToStart: "To the start",
    pinToEnd: "To the end",
    unpin: "Not pinned",
    locked: "Always there",
    last: "The last one stays",
    inUse: "Still in use",
    showAll: "Show all",
    hideAll: "Hide all",
    reset: "Reset",
    density: "Row height",
    low: "Low",
    medium: "Medium",
    high: "High",
  },
  move: {
    handle: (column: string) => `Move ${column}`,
    up: "Move up",
    down: "Move down",
    earlier: "Move earlier",
    later: "Move later",
    toStart: "Move to the start",
    toEnd: "Move to the end",
    toGroup: (group: string) => `Move to ${group}`,
    moved: ({ item, position, count }: { item: string; position: number; count: number }) =>
      `${item} is now ${position} of ${count}`,
    fixed: "Stays in place",
    interrupted: (column: string) => `The list has changed, so ${column} was not moved`,
  },
  paging: {
    previous: "Previous",
    next: "Next",
    page: (page: string) => `Page ${page}`,
    position: (page: string, pageCount: string) => `${page} of ${pageCount}`,
    announcement: (page: string, pageCount: string) => `Page ${page} of ${pageCount}`,
    more: "More pages",
    range: (from: string, to: string, total: string) => `${from} to ${to} of ${total}`,
    openRange: (from: string, to: string) => `${from} to ${to}`,
    empty: "No deliveries",
    pageSize: "On a page",
    jump: "Go to page",
    jumpButton: "Go",
    all: "All",
  },
  picked: {
    selected: (count: string) => `${count} ticked`,
    none: "Nothing ticked",
    allSelected: "All that match are ticked",
    otherPages: (count: string) => `${count} on other pages`,
    hidden: (count: string) => `${count} hidden by filters`,
    elsewhere: (count: string) => `${count} not on this page`,
    selectAll: (count: string | undefined, filtered: boolean) =>
      ["Tick all", count, filtered && "that match"].filter(Boolean).join(" "),
    someFailed: (failed: string, count: string | undefined) =>
      count ? `${failed} of ${count} could not be changed` : `${failed} could not be changed`,
    clear: "Untick all",
    more: "More actions",
  },
  file: {
    rows: "Rows",
    selected: (count: string | undefined) => (count ? `${count} ticked` : "All ticked"),
    matching: (count: string | undefined) => (count ? `${count} that match` : "All that match"),
    all: (count: string | undefined) => (count ? `All ${count}` : "All of them"),
    page: (count: string | undefined) => `${count} on this page`,
    count: (count: string | undefined, rows: number | undefined) =>
      count ? `${count} ${rows === 1 ? "row" : "rows"}` : "All rows",
    csv: "CSV file",
    tsv: "TSV file",
    json: "JSON file",
    copy: "Copy",
    print: "Print",
    working: "Making the file",
    cancel: "Stop the export",
    cancelled: "Export stopped",
    done: (name: string, rows: string) => `${name}, ${rows}`,
    copied: (rows: string) => `${rows} copied`,
    refused: "The browser didn’t allow copying.",
    error: "The file could not be made. Try again.",
  },
};
