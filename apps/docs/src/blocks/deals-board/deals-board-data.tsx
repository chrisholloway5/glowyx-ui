import type { KanbanLabels } from "glowyx-ui";
import type { ReactNode } from "react";

export interface DealStage {
  id: string;
  label: string;
  /** How likely a deal of this stage is won, from 0 to 1. */
  chance: number;
  /** What moving a deal here asks for. */
  asks?: "day" | "amount" | "reason" | undefined;
}

export interface Deal {
  id: string;
  company: string;
  owner: string;
  amount: number;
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
  /** Moves a deal to a stage. `answer` is what the stage asks for: a day, an amount or a reason. */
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

export const boardLabels: KanbanLabels = {
  handle: (item) => `Move ${item}`,
  up: "Move up",
  down: "Move down",
  earlier: "Move earlier",
  later: "Move later",
  toStart: "Move to the start",
  toEnd: "Move to the end",
  toGroup: (group) => `Move to ${group}`,
  moved: ({ item, group }) => `${item} moved${group ? ` to ${group}` : ""}`,
  interrupted: (card) => `The board has changed, so ${card} was not moved`,
  nowhere: "There is no other place for it",
  empty: "No deals",
  count: (count) => `${count}`,
  loading: "Loading deals",
  columns: "Columns",
  otherLane: "Other",
  collapse: (column) => `Collapse ${column}`,
  expand: (column) => `Expand ${column}`,
  add: "Add a deal",
  addTo: (column) => `Add a deal to ${column}`,
  save: "Add",
  cancel: "Cancel",
  added: (added) => `Added: ${added}`,
  failed: "That couldn’t be added.",
};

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
    amount: "Amount of the offer",
    reason: "Why was it lost?",
  },
  missing: "Fill this in.",
  send: "Save",
  cancel: "Cancel",
  moved: (company: string, stage: string) => `${company} moved to ${stage}`,
  closed: (company: string, as: "won" | "lost") => `${company} is ${as === "won" ? "won" : "lost"}`,
  refused: (company: string, why: string) => `${company} stays where it was: ${why}`,
  elsewhere: (company: string) => `${company} was changed by somebody else meanwhile.`,
  failed: "That didn’t work. Try again.",
  dismiss: "Dismiss",
  none: "No deals match.",
  sampleNote: "This is a sample: nothing was sent. Pass actions.",
};
