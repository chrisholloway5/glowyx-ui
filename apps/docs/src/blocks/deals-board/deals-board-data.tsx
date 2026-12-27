import type { KanbanLabels } from "glowyx-ui";
import type { ReactNode } from "react";

export interface DealStage {
  id: string;
  label: string;
  /** How likely a deal of this stage is won, from 0 to 1. */
  chance: number;
  /** What moving a deal here asks for. */
  asks?: "day" | "amount" | "reason" | undefined;
  /** The question in words of its own: "Starts on". */
  question?: string | undefined;
}

export interface Deal {
  id: string;
  company: string;
  /** The page of the deal. */
  href?: string | undefined;
  owner: string;
  /** Leave it out while nobody knows it. */
  amount?: number | undefined;
  /** Default: the board's. */
  currency?: string | undefined;
  stage: string;
  /** Its own chance, in place of the stage's. */
  chance?: number | undefined;
  /** What comes next, and its day as "2026-05-04". */
  next?: { what: string; day: string } | undefined;
  /** The day of the last contact. */
  lastContact: string;
  /** Won or lost: it leaves the board. */
  closed?: "won" | "lost" | undefined;
}

/** What one unit of each other currency was worth in the board's, and on what day. */
export interface DealRates {
  day: string;
  values: Readonly<Record<string, number>>;
}

export interface DealActions {
  /** Moves a deal to a stage. `answer` is what the stage asks for: a day as "2026-05-04", an amount as "1250.50", or a reason. */
  move: (move: {
    id: string;
    to: string;
    answer?: string | undefined;
  }) => Promise<{ ok: true } | { ok: false; message?: string | undefined } | undefined>;
  /** Closes a deal. */
  close: (close: {
    id: string;
    as: "won" | "lost";
    reason?: string | undefined;
  }) => Promise<{ ok: true } | { ok: false; message?: string | undefined } | undefined>;
}

export const locale = "en-US";
export const currency = "EUR";
export const timeZone = "Europe/Stockholm";
export const now = "2026-05-04T12:00:00+02:00";

export const text: { title: ReactNode } = { title: "Deals" };

export const stages: readonly DealStage[] = [
  { id: "lead", label: "First talk", chance: 0.1 },
  { id: "offer", label: "Offer", chance: 0.4, asks: "amount" },
  { id: "agreed", label: "Agreed", chance: 0.8, asks: "day" },
];

export const deals: readonly Deal[] = [
  {
    id: "D-1",
    company: "Nordwind",
    owner: "Ada Berg",
    amount: 12_000,
    stage: "offer",
    next: { what: "Call", day: "2026-05-06" },
    lastContact: "2026-04-28",
  },
  {
    id: "D-2",
    company: "Pinnock Fencing",
    owner: "Oskar Lind",
    amount: 4_800.5,
    stage: "lead",
    next: { what: "Visit", day: "2026-05-12" },
    lastContact: "2026-04-02",
  },
  {
    id: "D-3",
    company: "Marsh & Fell Builders",
    owner: "Ada Berg",
    amount: 36_000,
    stage: "agreed",
    next: { what: "Sign", day: "2026-05-08" },
    lastContact: "2026-05-02",
  },
  {
    id: "D-4",
    company: "Ida Holm Studio",
    owner: "Oskar Lind",
    amount: 2_000,
    currency: "USD",
    stage: "offer",
    lastContact: "2026-05-01",
  },
];

export const rates: DealRates = { day: "2026-05-01", values: { USD: 0.92 } };

/** The board has more words than these, for what this section doesn't use. */
export const boardLabels = {
  handle: (item) => `Move ${item}`,
  toGroup: (group) => `Move to ${group}`,
  interrupted: (card) => `The board has changed, so ${card} was not moved`,
  nowhere: "There is no other place for it",
  empty: "No deals",
  columns: "Columns",
} satisfies Partial<KanbanLabels>;

export const labels = {
  board: "Deals by stage",
  search: "Search by company",
  searchHint: "Company",
  clearSearch: "Clear search",
  owner: "Owner",
  everybody: "Everybody",
  expected: (sum: string) => `Expected ${sum}`,
  expectedTitle: "Expected: amount times chance",
  line: (amount: string, chance: string, sum: string) => `${amount} × ${chance} = ${sum}`,
  converted: (day: string) => `Other currencies with the rate of ${day}.`,
  apart: (sum: string) => `+ ${sum} not converted`,
  without: (count: number, written: string) =>
    count === 1 ? "without 1 deal that has no rate" : `without ${written} deals that have no rate`,
  noAmount: "No amount yet",
  otherStage: "Other stage",
  deals: (count: number, written: string) => (count === 1 ? "1 deal" : `${written} deals`),
  quiet: (days: number, written: string) =>
    days === 1 ? "Quiet for 1 day" : `Quiet for ${written} days`,
  next: (what: string, day: string) => `${what} on ${day}`,
  noStep: "No next step",
  actions: (company: string) => `Actions for ${company}`,
  moveTo: (stage: string) => `Move to ${stage}`,
  won: "Won",
  lost: "Lost",
  asks: {
    day: "Day of signing",
    amount: (currency: string) => `Amount of the offer in ${currency}`,
    reason: "Why does it go there?",
    lost: "Why was it lost?",
  },
  missing: "Fill this in.",
  wrongAmount: "Write an amount above 0.",
  send: "Save",
  cancel: "Cancel",
  moved: (company: string, stage: string) => `${company} moved to ${stage}`,
  closed: (company: string, as: "won" | "lost") => `${company} is ${as === "won" ? "won" : "lost"}`,
  refused: (company: string, why: string) => `${company} stays where it was: ${why}`,
  elsewhere: (company: string) => `${company} was changed by somebody else meanwhile.`,
  failed: "That didn’t work. Try again.",
  noAnswer: (company: string) => `No answer yet about ${company}: nobody knows whether it arrived.`,
  dismiss: "Dismiss",
  none: "No deals match.",
  sampleNote: "This is a sample: nothing was sent. Pass actions.",
};
