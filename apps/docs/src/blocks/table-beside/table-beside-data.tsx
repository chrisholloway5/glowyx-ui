import type { DataTableState, StatusProps } from "glowyx-ui";

export type State = "free" | "out" | "repair";

/** A row of the list. What only the panel shows is in `more`, which comes when the record is opened. */
export interface Tool {
  id: string;
  name: string;
  group: string;
  /** Where it stands or belongs. */
  place: string;
  state: State;
  /** The day it comes back, "2026-03-20". Null while it isn't out. */
  back: string | null;
  /** For a day. */
  rate: number;
  /** Goes up with each change, so that your server notices when somebody else was faster. */
  version: number;
  more?: ToolMore | undefined;
}

export interface ToolMore {
  maker: string;
  serial: string;
  /** Days, "2024-05-02". */
  bought: string;
  nextCheck: string;
  note: string;
  /** The last ones, the newest first. */
  hires: readonly { id: string; who: string; from: string; to: string }[];
  papers: readonly { name: string; bytes: number; href: string }[];
}

/** What people can change here, field by field. */
export interface ToolChange {
  name?: string;
  rate?: number;
  note?: string;
  state?: State;
}

export type ListQuery = Pick<DataTableState, "search" | "filters" | "sort" | "page" | "pageSize">;

export interface ListAnswer {
  /** Those of the page that was asked for, and none when there is no such page. */
  rows: readonly Tool[];
  /** How many match on all pages. */
  count: number;
  /** How many each choice of a filter would leave, by the column and the value. */
  counts?: Readonly<Record<string, Readonly<Record<string, number>>>>;
}

/** What a server may answer with in place of doing it, as to the forms of this library. */
export interface Refused {
  ok: false;
  /** Why. Without it the section says it in words of its own. */
  message?: string | undefined;
}

export interface ToolServer {
  /** One page of what matches. */
  find: (query: ListQuery, options: { signal: AbortSignal }) => Promise<ListAnswer>;
  /** The whole record, or null when there is none with this id. */
  open: (id: string, options: { signal: AbortSignal }) => Promise<Tool | null>;
  /**
   * Saves a change to the record as it was in `version`. When somebody else has changed the same field since,
   * save nothing and answer with the record as it is and `isSaved: false`. Left out for people who may only
   * read.
   */
  save?: (
    id: string,
    change: ToolChange,
    version: number,
  ) => Promise<{ record: Tool; isSaved: boolean } | Refused>;
}

/** The language of the page, for its numbers and days. */
export const locale = "en-US";
export const currency = "EUR";

export const text = {
  title: "Tools",
};

/** The words for a state, its colour, and what can be done with a tool that is in it. */
export const states: Readonly<
  Record<
    State,
    { label: string; tone: StatusProps["tone"]; actions: { label: string; to: State }[] }
  >
> = {
  free: {
    label: "In the yard",
    tone: "success",
    actions: [
      { label: "Send to repair", to: "repair" },
      { label: "Hand out", to: "out" },
    ],
  },
  out: {
    label: "Hired out",
    tone: "info",
    actions: [
      { label: "Back, but broken", to: "repair" },
      { label: "Take back", to: "free" },
    ],
  },
  repair: {
    label: "In repair",
    tone: "warning",
    actions: [{ label: "Repaired", to: "free" }],
  },
};

export const groups: readonly string[] = ["Digging", "Drilling", "Lifting", "Power", "Sawing"];

export const labels = {
  count: (count: string, one: boolean) => (one ? "1 tool" : `${count} tools`),
  list: "List of tools",
  search: "Search tools",
  searchHint: "Name, number, place",
  clearSearch: "Empty the search",
  pages: "Pages of tools",
  // The columns, and the facts in the panel
  name: "Tool",
  nameField: "name",
  group: "Group",
  state: "State",
  place: "Place",
  back: "Back on",
  rate: "Price a day",
  rateField: "price a day",
  maker: "Maker",
  serial: "Serial number",
  bought: "Bought",
  nextCheck: "Next check",
  note: "Note",
  noteField: "note",
  noNote: "No note yet",
  nothing: "Nothing there",
  hires: "Last hires",
  noHires: "Nobody has hired it yet.",
  hire: (from: string, to: string) => `${from} to ${to}`,
  papers: "Papers",
  noPapers: "No papers yet.",
  // When something isn't there
  slow: "This takes longer than usual. You can wait, or load the page again.",
  failed: "The list could not be loaded.",
  failedOver: "The list could not be loaded again. What stands here may be out of date.",
  empty: "No tool yet",
  emptyText: "The first one stands here as soon as somebody enters it.",
  noMatches: "No tool is like that",
  noMatchesText: "Take a filter away, or search for something shorter.",
  clear: "Clear all",
  // Changing it
  needName: "It needs a name.",
  needRate: "Write a price, such as 24.50.",
  taken: (now: string) =>
    `Somebody else has written “${now}” here. Save again to put yours in its place.`,
  takenState: (now: string) => `Somebody else was faster. It is now: ${now}`,
  notSaved: "No answer came back, so it isn’t clear whether this was saved. Try again.",
  /** When the panel shows another record by then. */
  refused: "This was refused. Nothing was changed.",
  notSavedElsewhere: (name: string, why: string, written: string | undefined) =>
    `Your change to ${name}: ${why}${written ? ` You wrote: ${written}` : ""}`,
  show: "Show it",
  dismiss: "Close this message",
  leave: "Go on without saving?",
  leaveText: "What you have written in the open field will be lost.",
  leaveAction: "Go on",
  stay: "Keep writing",
  edit: {
    edit: (field: string) => `Change ${field}`,
    save: "Save",
    cancel: "Cancel",
    saving: "Saving",
    saved: "Saved",
    canceled: "Not changed",
    failed: "That could not be saved. Try again.",
  },
  panel: {
    previous: "Previous tool",
    next: "Next tool",
    close: "Close",
    position: (position: string, count: string | undefined) =>
      count === undefined ? position : `${position} of ${count}`,
    untitled: "Tool",
    loading: "Loading",
    failed: "This tool could not be loaded.",
    retry: "Try again",
    notFound: "This tool isn’t there. Somebody may have deleted it.",
    notInList: "This tool isn’t in the list as you see it now.",
    resize: "Change the width",
  },
  table: {
    sorted: (columns: readonly { column: string; direction: "ascending" | "descending" }[]) =>
      `Sorted by ${columns.map(({ column, direction }) => `${column}, ${direction === "ascending" ? "upwards" : "downwards"}`).join(", then by ")}`,
    unsorted: "Not sorted",
    matching: (count: string, total: string | undefined) =>
      total ? `${count} of ${total} match` : `${count} match`,
    retry: "Try again",
    loading: "Loading",
  },
  filters: {
    filterBy: "Filter by",
    filters: "Filters",
    clear: "Clear",
    clearAll: "Clear all",
    apply: "Apply",
    show: (count: string | undefined) =>
      count === undefined ? "Show tools" : `Show ${count} tools`,
    close: "Close",
    search: (column: string) => `Search ${column}`,
    noMatch: "Nothing found",
    noValue: "Nothing there",
    matching: (count: string) => `Tools that match: ${count}`,
  },
  paging: {
    previous: "Previous",
    next: "Next",
    page: (page: string) => `Page ${page}`,
    position: (page: string, pageCount: string) => `${page} of ${pageCount}`,
    announcement: (page: string, pageCount: string) => `Page ${page} of ${pageCount}`,
    more: "More pages",
    range: (from: string, to: string, total: string) => `${from} to ${to} of ${total}`,
    empty: "No tools",
  },
};
