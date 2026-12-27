import type { DecisionBoxLabels, FileItemLabels, FormResult } from "glowyx-ui";
import type { ReactNode } from "react";

/** One rule that a thing keeps or breaks, such as a limit. */
export interface ApprovalRule {
  label: string;
  /** What it says of this thing: "Hotel 164, limit 150". */
  detail?: string | undefined;
  isMet: boolean;
}

export interface ApprovalFile {
  name: string;
  bytes?: number | undefined;
  href?: string | undefined;
}

/** What may be loaded for the open item alone. */
export interface ApprovalDetails {
  facts?: readonly { term: string; value: string }[] | undefined;
  rules?: readonly ApprovalRule[] | undefined;
  files?: readonly ApprovalFile[] | undefined;
}

export interface ApprovalItem extends ApprovalDetails {
  id: string;
  title: string;
  /** Its own page. */
  href?: string | undefined;
  /** Who asks. */
  by: string;
  /** When it was asked: an ISO time with its zone. */
  at: string;
  amount?: number | undefined;
  /** How many rules it breaks, where the rules are loaded later. Without it they are not known. */
  broken?: number | undefined;
  /** Somebody else has decided it meanwhile. */
  decided?: { by: string; decision: Decision } | undefined;
}

export type Decision = "yes" | "no" | "back";

export interface ApprovalActions {
  /**
   * Sends one decision. `{ ok: false }` refuses all of them. With `{ ok: true, data }` the ids in `data`
   * were refused, each with why.
   */
  decide: (decision: {
    ids: string[];
    decision: Decision;
    note: string;
    /** The things as they were read, so that your server can refuse one that has changed since. */
    seen: readonly ApprovalItem[];
  }) => Promise<FormResult<Record<string, string>> | undefined>;
}

/** The language of the page, for its numbers and dates. */
export const locale = "en-US";
export const currency = "EUR";
export const timeZone = "Europe/Stockholm";
export const now = "2026-05-04T12:00:00+02:00";

export const text: { title: ReactNode } = { title: "Waiting for you" };

export const items: readonly ApprovalItem[] = [
  {
    id: "E-204",
    title: "Hotel in Malmö, two nights",
    by: "Ada Berg",
    at: "2026-05-01T09:10:00+02:00",
    amount: 328,
    facts: [
      { term: "Trip", value: "Visit to the Malmö workshop" },
      { term: "Nights", value: "2 nights from 27 April" },
      { term: "Cost center", value: "Sales, north" },
    ],
    rules: [
      { label: "Hotel price per night", detail: "Hotel 164, limit 150", isMet: false },
      { label: "Receipt attached", isMet: true },
    ],
    files: [{ name: "Hotel receipt.pdf", bytes: 214_000, href: "/files/hotel-receipt.pdf" }],
  },
  {
    id: "E-205",
    title: "Train to Gothenburg",
    by: "Oskar Lind",
    at: "2026-05-02T14:30:00+02:00",
    amount: 71.5,
    facts: [
      { term: "Trip", value: "Supplier day" },
      { term: "Cost center", value: "Buying" },
    ],
    rules: [{ label: "Booked early", detail: "Booked 12 days ahead", isMet: true }],
    files: [{ name: "Ticket.pdf", bytes: 88_000, href: "/files/ticket.pdf" }],
  },
  {
    id: "H-118",
    title: "Holiday, 22 to 26 June",
    by: "Ida Holm",
    at: "2026-05-03T08:00:00+02:00",
    facts: [
      { term: "Days", value: "5 working days" },
      { term: "Stands in", value: "Mats Ek" },
    ],
    rules: [{ label: "Days left", detail: "19 days left this year", isMet: true }],
  },
  {
    id: "P-77",
    title: "Two chairs for the studio",
    by: "Mats Ek",
    at: "2026-05-03T16:45:00+02:00",
    amount: 540,
    facts: [{ term: "Supplier", value: "Ostrow Furniture" }],
    rules: [{ label: "Within the budget", detail: "540 of 900 left", isMet: true }],
  },
];

/** The words of the choice buttons. */
export const decisionLabels: DecisionBoxLabels = {
  yes: "Approve",
  no: "Refuse",
  back: "Send back",
  handOver: "Hand over",
  action: (word, subject) => `${word} ${subject}`,
  group: (subject) => `Decision on ${subject}`,
  addNote: "Add a note",
  note: "Note",
  reason: "Reason",
  readyReasons: "Ready reasons",
  reasonMissing: "Choose a reason or write one.",
  person: "Hand over to",
  personMissing: "Choose a person.",
  send: "Send",
  cancel: "Cancel",
  decided: (decision, subject) =>
    decision === "yes"
      ? `You approved ${subject}`
      : decision === "no"
        ? `You refused ${subject}`
        : `You sent back ${subject}`,
  failed: "That didn’t work. Try again.",
};

export const fileLabels: FileItemLabels = {
  kind: (kind) => (kind === "pdf" ? "PDF" : "File"),
  uploading: () => "Uploading",
  progress: (name) => `Uploading ${name}`,
  uploaded: "Uploaded",
  failed: "Upload failed",
  missing: "No longer available",
  selected: "Selected",
  retry: (name) => `Try ${name} again`,
  remove: (name) => `Remove ${name}`,
};

const done: Record<Decision, string> = { yes: "Approved", no: "Refused", back: "Sent back" };

export const labels = {
  /** The name of the list. */
  queue: "Waiting",
  left: (count: number, written: string) => (count === 1 ? "1 left" : `${written} left`),
  /** A line of the list, after its title. */
  asked: (by: string) => `from ${by}`,
  days: (count: number, written: string) =>
    count < 1 ? "asked today" : count === 1 ? "waiting 1 day" : `waiting ${written} days`,
  askedAt: (when: string) => `Asked ${when}`,
  amount: "Amount",
  broken: (count: number, written: string) =>
    count === 1 ? "Breaks 1 rule" : `Breaks ${written} rules`,
  rules: "Rules",
  met: "Kept",
  unmet: "Broken",
  files: "Files",
  skipped: "Skipped",
  skip: "Skip",
  skipIt: (title: string) => `Skip ${title}`,
  select: (title: string) => `Select ${title}`,
  selected: (count: number, written: string) =>
    count === 1 ? "1 selected" : `${written} selected`,
  approveAll: (count: number, written: string) =>
    count === 1 ? "Approve 1" : `Approve ${written}`,
  /** Said and shown after a decision. */
  done: (decision: Decision, title: string) => `${done[decision]} ${title}`,
  doneMany: (count: number, written: string) =>
    count === 1 ? "Approved 1 request" : `Approved ${written} requests`,
  saidLeft: (decision: Decision, count: number, written: string) =>
    `${done[decision]}. ${count === 1 ? "1" : written} left.`,
  undo: "Undo",
  undone: (title: string) => `Took back the decision on ${title}`,
  undoneMany: (several: string) => `Took back the decision on ${several}`,
  /** Stands for the titles where there are more than one. */
  several: (count: number, written: string) => (count === 1 ? "1 request" : `${written} requests`),
  decidedBy: (by: string, decision: Decision, title: string) =>
    `${by} ${done[decision].toLowerCase()} ${title} meanwhile.`,
  gone: (title: string) => `${title} is no longer waiting. Your decision wasn’t sent.`,
  changed: (title: string) => `${title} was changed meanwhile. Read it again.`,
  changedUnsent: (title: string) => `${title} was changed meanwhile. Your decision wasn’t sent.`,
  noAnswer: (what: string) =>
    `No answer yet about ${what}: nobody knows whether your decision arrived.`,
  left1: (title: string) => `${title} is no longer waiting.`,
  refused: (title: string, why: string) => `${title} came back: ${why}`,
  yourWords: (note: string) => `Your words were: ${note}`,
  refusedShort: "Came back",
  show: "Show",
  dismiss: "Dismiss",
  failed: "That didn’t work. Try again.",
  loading: "Loading…",
  loadFailed: "The details couldn’t be loaded.",
  retry: "Try again",
  stillLoading: "Wait for the details before you decide.",
  whole: "Open its page",
  loadFirst: "Load the details before you decide.",
  empty: "Nothing waits for you",
  emptyText: "New requests show up here.",
  sampleNote: "This is a sample: nothing was sent. Pass actions.",
};
