import type { InlineEditLabels } from "glowyx-ui";
import type { ReactNode } from "react";

export interface DoubleRecord {
  id: string;
  /** What people call it, such as its number. */
  label: string;
  /** Its own page, to look closer. */
  href?: string | undefined;
  /** When it was made, as an ISO day or time. The oldest one stays. */
  createdAt: string;
  /** By the ids of the fields. */
  values: Readonly<Record<string, unknown>>;
  /** What hangs on it and moves along, such as orders. */
  linked: readonly { label: string; count: number }[];
}

export interface DoublePair {
  id: string;
  /** Why they look like the same, such as "Same e-mail address". */
  alike: readonly string[];
  /** Two or three records. */
  records: readonly DoubleRecord[];
}

export interface DoubleField {
  id: string;
  label: string;
  /** Several values may be kept, such as phones or tags. */
  many?: boolean | undefined;
  /** How a value is drawn. */
  render?: ((value: unknown) => ReactNode) | undefined;
  /** Whether the chosen text can be mended. */
  edit?: boolean | undefined;
}

export interface MergeAnswer {
  ok: boolean;
  message?: string | undefined;
}

export interface MergeActions {
  merge: (merge: {
    pair: string;
    keep: string;
    /** Each field, with `null` or `[]` where nothing is to be kept. */
    values: Record<string, unknown>;
    /** Those that are merged, as they were read, so that your server can refuse one that has changed since. */
    records: readonly DoubleRecord[];
  }) => Promise<MergeAnswer | undefined>;
  notSame: (pair: string) => Promise<MergeAnswer | undefined>;
  undo: (pair: string) => Promise<MergeAnswer | undefined>;
}

export const locale = "en-US";
/** The clock by which the days of the records are written. */
export const timeZone = "Europe/Stockholm";

export const text: { title: ReactNode } = { title: "Merge doubles" };

export const fields: readonly DoubleField[] = [
  { id: "name", label: "Name", edit: true },
  { id: "email", label: "E-mail", edit: true },
  { id: "city", label: "City" },
  { id: "phones", label: "Phones", many: true },
  { id: "tags", label: "Tags", many: true },
];

export const pairs: readonly DoublePair[] = [
  {
    id: "p-1",
    alike: ["Same e-mail address"],
    records: [
      {
        id: "C-104",
        label: "C-104",
        createdAt: "2024-03-11",
        values: {
          name: "Pinnock Fencing",
          email: "office@pinnock.example",
          city: "Malmö",
          phones: ["+46 40 12 34 56"],
          tags: ["Fences"],
        },
        linked: [{ label: "orders", count: 12 }],
      },
      {
        id: "C-230",
        label: "C-230",
        createdAt: "2026-02-02",
        values: {
          name: "Pinnock Fencing Ltd",
          email: "office@pinnock.example",
          city: "Lund",
          phones: ["+46 46 98 76 54"],
          tags: ["Fences"],
        },
        linked: [{ label: "invoices", count: 2 }],
      },
    ],
  },
  {
    id: "p-2",
    alike: ["Same phone", "Names that look alike"],
    records: [
      {
        id: "C-88",
        label: "C-88",
        createdAt: "2023-09-01",
        values: { name: "Ida Holm", city: "Ystad", phones: ["+46 70 11 22 33"], tags: [] },
        linked: [],
      },
      {
        id: "C-301",
        label: "C-301",
        createdAt: "2026-04-17",
        values: {
          name: "Ida Holm Studio",
          email: "hello@holm.example",
          phones: ["+46 70 11 22 33"],
          tags: ["Design"],
        },
        linked: [{ label: "orders", count: 1 }],
      },
    ],
  },
];

export const editLabels: Partial<InlineEditLabels> = {
  edit: (label) => `Edit ${label}`,
  save: "Save",
  cancel: "Cancel",
  saving: "Saving",
  // Nothing goes to your server before the merge.
  saved: "Changed",
  canceled: "Change taken back",
  failed: "That couldn’t be saved. Try again.",
};

export const labels = {
  left: (count: number, written: string) => (count === 1 ? "1 pair left" : `${written} pairs left`),
  alike: "Why they look the same",
  keeps: "Stays",
  goes: "Goes, and leads to it",
  made: (day: string) => `Made ${day}`,
  oldest: "The older number stays.",
  first: "The first one stays, as nobody knows which is older.",
  only: "Only one record has it.",
  same: "They say the same.",
  lookSame: "They look the same, but aren’t. One may hold a sign or a blank that nobody sees.",
  differ: "They differ: look which one is right.",
  fuller: "The fuller one.",
  newer: "The newer one.",
  all: "All of them are kept.",
  chosen: "Chosen by you.",
  differs: "differs",
  empty: "Nothing",
  result: "What will be kept",
  mended: (label: string) => `Mended ${label}`,
  stays: (label: string) => `${label} stays.`,
  leads: (label: string, to: string) => `${label} goes, and leads to ${to}.`,
  moves: (what: string, written: string) => `Moves over: ${what} (${written})`,
  unseen: (names: string) => `These records also hold ${names}, which this page doesn’t ask about.`,
  leaveOut: "Leave out",
  leaveOutOne: (label: string) => `Leave ${label} out`,
  takeIn: "Take in",
  takeInOne: (label: string) => `Take ${label} in`,
  isOut: "Isn’t merged",
  staysOut: (label: string) => `${label} isn’t merged and stays as it is.`,
  dropped: "Values that are dropped",
  merge: "Merge",
  notSame: "Not the same",
  later: "Later",
  merged: (count: number, written: string) =>
    count === 1 ? "Merged. 1 pair left" : `Merged. ${written} pairs left`,
  apart: (count: number, written: string) =>
    count === 1 ? "Kept apart. 1 pair left" : `Kept apart. ${written} pairs left`,
  didMerge: (label: string) => `Merged into ${label}`,
  didApart: "Marked as not the same",
  merging: "Merging…",
  marking: "Marking…",
  undo: "Undo",
  undoing: "Undoing…",
  undone: "Taken back",
  undoneOne: (label: string) => `Taken back: ${label}`,
  undoFailed: "This couldn’t be undone.",
  refused: (label: string, why: string) => `${label} came back: ${why}`,
  changed: "These records were changed meanwhile. Check them again.",
  settled: "Somebody else has settled that pair.",
  held: (count: number, written: string) =>
    count === 1
      ? "1 more pair holds a record that you have just merged. It waits for the new list."
      : `${written} more pairs hold a record that you have just merged. They wait for the new list.`,
  noAnswer: (label: string) => `No answer yet about ${label}: nobody knows whether it arrived.`,
  dismiss: "Dismiss",
  failed: "That didn’t work. Try again.",
  none: "No doubles left",
  noneText: "New ones show up here.",
  sampleNote: "This is a sample: nothing was changed. Pass actions.",
};
