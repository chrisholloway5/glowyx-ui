import type { StatusProps } from "glowyx-ui";

/*
 * Everything the section says, and the shape of what your server knows of a record. Each export goes into the
 * prop of its name.
 */

/** What can be read of it, and changed in groups. */
export interface Facts {
  name: string;
  place: string;
  duty: string;
  keeper: string;
  maker: string;
  model: string;
  serial: string;
  /** A day, such as "2019-05-02". */
  built: string;
  /** In kilowatts. */
  power: number;
  refrigerant: string;
  partner: string;
  contract: string;
  until: string | null;
  cost: number | null;
  phone: string;
}
export type State = "running" | "out" | "archived";

export interface Machine {
  id: string;
  state: State;
  /** Since when it is out of service or in the archive, and why. */
  since?: { day: string; why?: string } | undefined;
  facts: Facts;
  /** What is broken, or was. */
  faults: readonly { id: string; day: string; what: string; solved: string | null }[];
  /** How long it has run in all, and when the next service is due. */
  service: { hours: number; last: number; next: number; day: string };
  /** How much there is in the tabs. Deleting names it. */
  counts: { services: number; papers: number };
  /** Goes up with each change, so that nobody puts something over what another person has written. */
  version: number;
}
export interface Month {
  /** Such as "2026-02". */
  month: string;
  hours: number;
}
export interface Service {
  id: string;
  day: string;
  what: string;
  by: string;
  /** What the counter showed. */
  hours: number;
  cost: number;
}
export interface Paper {
  id: string;
  name: string;
  bytes: number;
  href: string;
  /** Until when it is valid. */
  until: string | null;
}
export interface Happening {
  id: string;
  /** Null when nobody did it, but the system. */
  who: string | null;
  /** A moment, such as "2026-03-11T09:20:00Z". */
  at: string;
  /** What was done. The name stands before it. */
  did: string;
  /** The facts that were changed, by their id. */
  changes?: readonly { fact: keyof Facts; from: string; to: string }[];
}

/** What there is under an id. */
export type Found =
  | { record: Machine }
  | {
      /** It never was there, somebody has deleted it, or whoever is signed in may not see it. */
      missing: "unknown" | "deleted" | "denied";
      /** Who deleted it, and when. */
      by?: string;
      day?: string;
    };

interface Asked {
  /** Ends a request whose answer nobody needs any more. */
  signal: AbortSignal;
}
/** What a server may answer with in place of doing it, as to the forms of this library. */
export interface Refused {
  ok: false;
  /** Why. Without it the section says it in words of its own. */
  message?: string | undefined;
}

export interface RecordServer {
  open: (id: string, asked: Asked) => Promise<Found>;
  /** The hours of each month, the oldest first. */
  hours: (id: string, asked: Asked) => Promise<readonly Month[]>;
  services: (id: string, asked: Asked) => Promise<readonly Service[]>;
  papers: (id: string, asked: Asked) => Promise<readonly Paper[]>;
  /** The newest first, a page at a time. `after` is the id of the last one that is known. */
  history: (
    id: string,
    asked: Asked & { after: string | undefined },
  ) => Promise<{ entries: readonly Happening[]; hasMore: boolean }>;
  /**
   * Saves the facts that were changed, and only those. When somebody else has changed one of them since
   * `version`, save nothing and answer with the record as it is and `isSaved: false`. Without this nothing can
   * be changed.
   */
  save?: (
    id: string,
    change: Partial<Facts>,
    version: number,
  ) => Promise<{ record: Machine; isSaved: boolean } | Refused>;
  /** Takes it out of service, puts it back, or into the archive. Without it there is no such button. */
  move?: (id: string, to: State) => Promise<Machine | Refused>;
  /** Without it there is no button to delete. It rejects, or answers with a `Refused`, when that may not be. */
  remove?: (id: string) => Promise<unknown>;
}

/** The language of the page, for its numbers and days. */
export const locale = "en-US";
export const currency = "EUR";

export const states: Readonly<Record<State, { label: string; tone: StatusProps["tone"] }>> = {
  running: { label: "Running", tone: "success" },
  out: { label: "Out of service", tone: "warning" },
  archived: { label: "In the archive", tone: "default" },
};

export interface Fact {
  id: keyof Facts;
  label: string;
  /** How it is written and read. Default "text". */
  kind?: "text" | "number" | "money" | "day" | "phone";
  unit?: string;
  isNeeded?: boolean;
}
/** The facts at the side. Each group is changed and saved by itself. */
export const factGroups: readonly { id: string; title: string; facts: readonly Fact[] }[] = [
  {
    id: "place",
    title: "In the building",
    facts: [
      { id: "name", label: "Name", isNeeded: true },
      { id: "place", label: "Place", isNeeded: true },
      { id: "duty", label: "Cools" },
      { id: "keeper", label: "Looked after by" },
    ],
  },
  {
    id: "machine",
    title: "Machine",
    facts: [
      { id: "maker", label: "Maker" },
      { id: "model", label: "Model" },
      { id: "serial", label: "Serial number", isNeeded: true },
      { id: "built", label: "Built", kind: "day" },
      { id: "power", label: "Power", kind: "number", unit: "kW" },
      { id: "refrigerant", label: "Refrigerant" },
    ],
  },
  {
    id: "contract",
    title: "Service contract",
    facts: [
      { id: "partner", label: "With" },
      { id: "contract", label: "Contract" },
      { id: "until", label: "Runs until", kind: "day" },
      { id: "cost", label: "Costs a year", kind: "money" },
      { id: "phone", label: "At any hour", kind: "phone" },
    ],
  },
];

/** The pages above this one. */
export const trail: readonly { label: string; href: string }[] = [
  { label: "Cold store Brackwater", href: "#store" },
  { label: "Machines", href: "#machines" },
];

export const labels = {
  tabs: { overview: "Overview", services: "Services", papers: "Papers", history: "History" },
  record: (id: string) => `Machine ${id}`,
  cools: (what: string) => `Cools ${what.charAt(0).toLowerCase()}${what.slice(1)}`,
  tabsOf: (name: string) => `Pages of ${name}`,
  trail: "Where this page stands",
  backTo: (page: string) => `Back to ${page}`,
  morePages: "More pages",
  // What can be done with it
  enterService: "Enter a service",
  more: "More",
  copyLink: "Copy the link",
  copied: "Link copied",
  notCopied: "The link could not be copied. It is in the address bar.",
  print: "Print",
  takeOut: "Take out of service",
  putBack: "Put back into service",
  archive: "Put into the archive",
  bringBack: "Bring back from the archive",
  remove: "Delete…",
  removeTitle: (name: string) => `Delete ${name}?`,
  removeText: (services: string, papers: string) =>
    `This also deletes its ${services} and ${papers}, for everybody. Nobody can bring them back.`,
  services: (count: string, one: boolean) => (one ? "1 service" : `${count} services`),
  papers: (count: string, one: boolean) => (one ? "1 paper" : `${count} papers`),
  removeAction: "Delete",
  cancel: "Cancel",
  refused: "This was refused. Nothing was changed.",
  notRemoved: "No answer came back, so it isn’t clear whether it was deleted. Try again.",
  notMoved: "No answer came back, so it isn’t clear whether this was done. Load the page again.",
  dismiss: "Close this message",
  isOut: (day: string) => `Out of service since ${day}.`,
  isArchived: (day: string) => `In the archive since ${day}. It can be read, but not changed.`,
  // The first tab
  openFaults: "Faults",
  faultSince: (day: string) => `Since ${day}`,
  faultSolved: (from: string, to: string) => `${from}, solved on ${to}`,
  isOpen: "Not solved",
  noFaults: "Nothing is broken.",
  hours: "Running hours",
  hoursText: "In each of the last 24 months",
  hoursUnit: "Hours",
  month: "Month",
  sum: "Total",
  noHours: "It hasn’t run yet.",
  next: "Next service",
  nextOn: (day: string) => `Due on ${day}`,
  nextIn: (hours: string) => `${hours} hours to go`,
  isDue: (hours: string) => `Due since ${hours} hours`,
  // Services
  serviceList: "List of services",
  day: "Day",
  what: "What was done",
  by: "By",
  counter: "Counter",
  cost: "Cost",
  oldest: "Oldest first",
  newest: "Newest first",
  lowest: "Lowest first",
  highest: "Highest first",
  hoursShort: (hours: string) => `${hours} h`,
  noServices: "No service yet",
  noServicesText: "The first one stands here as soon as somebody enters it.",
  // Papers
  valid: (day: string) => `Valid until ${day}`,
  expired: (day: string) => `Not valid since ${day}`,
  always: "Valid for good",
  noPapers: "No papers yet",
  noPapersText: "Manuals, certificates and reports of this machine stand here.",
  // Changing its facts
  change: "Change",
  changeGroup: (group: string) => `Change: ${group}`,
  save: "Save",
  saved: "Saved",
  needed: "This can’t be empty.",
  needNumber: "Write a number, such as 24.5 or 12000.",
  nothing: "Nothing there",
  taken:
    "Somebody else has changed this too, so nothing was saved. Save again to put yours in its place.",
  takenNow: (value: string) => `It is now: ${value}`,
  notSaved: "No answer came back, so it isn’t clear whether this was saved. Try again.",
  leave: "Go on without saving?",
  leaveText: "What you have written will be lost.",
  leaveAction: "Go on",
  stay: "Keep writing",
  // When something isn't there
  loading: "Loading",
  failed: "This could not be loaded.",
  failedOver: "This could not be loaded again. What stands here may be out of date.",
  retry: "Try again",
  toList: "To the list of machines",
  unknown: (id: string) => `There is no machine ${id}`,
  unknownText: "Look whether the address is complete, or search for it in the list.",
  deleted: (id: string) => `${id} was deleted`,
  deletedBy: (who: string, day: string) => `${who} deleted it on ${day}.`,
  deletedText: "Somebody has deleted this machine, with its services and papers.",
  denied: "You can’t see this machine",
  deniedText: "It belongs to a building that you have no access to. Ask whoever looks after it.",
  unsaved: "What you were writing wasn’t saved",
  chart: {
    chart: "Chart",
    table: "Table",
    view: "View",
    retry: "Try again",
    loading: "Loading",
    updated: "Updated",
  },
  feed: {
    system: "The system",
    and: "and",
    several: (count: number, plural: string | undefined) => `${count} ${plural ?? "entries"}`,
    times: (count: number) => `${count} times`,
    field: (field: string) => `${field}:`,
    to: "changed to",
    removed: "taken out",
    showMore: "Show all of it",
    showLess: "Show less of it",
    ofValue: (field: string, when: "before" | "after") => `${field}, ${when} the change`,
    empty: "Nothing has happened yet",
    load: "Show older ones",
    loading: "Loading",
    error: "The older ones could not be loaded.",
    retry: "Try again",
    end: "This is where it began.",
    count: (loaded: number, total: number | undefined) =>
      total === undefined ? `${loaded} shown` : `${loaded} of ${total}`,
    added: (added: number) => `${added} older ones are shown now`,
  },
  table: {
    sorted: (columns: readonly { column: string; direction: "ascending" | "descending" }[]) =>
      `Sorted by ${columns.map(({ column, direction }) => `${column}, ${direction === "ascending" ? "upwards" : "downwards"}`).join(", then by ")}`,
    unsorted: "Not sorted",
    matching: (count: string, total: string | undefined) =>
      total ? `${count} of ${total} match` : `${count} match`,
    retry: "Try again",
    loading: "Loading",
    sortBy: "Sort by",
    sortOption: (column: string, direction: string) => `${column}: ${direction}`,
    ascending: "A to Z",
    descending: "Z to A",
  },
};
