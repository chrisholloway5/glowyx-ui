import { createElement, Fragment, type ReactNode } from "react";

export type AccessSize = "sm" | "md" | "lg";

export const accessSizes = { sm: "text-[0.8125rem]/5", md: "text-sm", lg: "text-base" };

export interface AccessEntry {
  id: string;
  kind: "person" | "group" | "guest";
  name: string;
  src?: string | undefined;
  detail?: string | undefined;
  /** The id of the right. */
  right: string;
  /** It comes from above, and is changed there. */
  inherited?: { from: string; href?: string | undefined } | undefined;
  /** The last day, such as "2027-05-03". */
  until?: string | undefined;
  /** Invited, and not in yet. */
  pending?: boolean | undefined;
}

export interface AccessRight {
  id: string;
  label: string;
  hint?: string | undefined;
}

export interface AccessLink {
  /** What the link gives, or `null` while it gives nothing. */
  right: string | null;
  url: string;
  until?: string | undefined;
  password?: boolean | undefined;
}

export interface AccessListLabels {
  list: string;
  empty: string;
  you: string;
  guest: string;
  group: string;
  pending: string;
  from: (name: ReactNode) => ReactNode;
  until: (day: string) => string;
  ended: (day: string) => string;
  saving: string;
  rightOf: (name: string) => string;
  remove: (name: string) => string;
  changed: (name: string, right: string) => string;
  removed: (name: string) => string;
  lastOwner: string;
  failed: string;
  ownTitle: string;
  ownText: string;
  ownAction: string;
  leaveTitle: string;
  leaveAction: string;
  ownCancel: string;
  note: string;
  newRight: string;
  add: string;
  added: (count: number) => string;
  nobody: string;
  link: string;
  linkOff: string;
  address: string;
  password: string;
}

export const accessListLabels: AccessListLabels = {
  list: "Who has access",
  empty: "Nobody has access yet",
  you: "(you)",
  guest: "Guest",
  group: "Group",
  pending: "Invited",
  from: (name) => createElement(Fragment, null, "from ", name),
  until: (day) => `until ${day}`,
  ended: (day) => `ended on ${day}`,
  saving: "Saving",
  rightOf: (name) => `Right of ${name}`,
  remove: (name) => `Remove ${name}`,
  changed: (name, right) => `${name} now has: ${right}`,
  removed: (name) => `${name} was removed`,
  lastOwner: "Make somebody else an owner first",
  failed: "That didn't work",
  ownTitle: "Change your own access?",
  ownText: "You may not be able to take this back by yourself.",
  ownAction: "Change my access",
  leaveTitle: "Remove your own access?",
  leaveAction: "Remove my access",
  ownCancel: "Cancel",
  note: "Note to them (optional)",
  newRight: "Right for those you add",
  add: "Add",
  added: (count) => `${count} added`,
  nobody: "Choose somebody first",
  link: "Anyone with the link",
  linkOff: "Gets nothing",
  address: "Link",
  password: "Ask for a password",
};

/** An entry as the list shows it: with a right that was chosen just now, or on its way out. */
export interface ShownEntry extends AccessEntry {
  leaving?: boolean | undefined;
  /** The app hasn't agreed yet. */
  waiting?: boolean | undefined;
}

/**
 * Whether the entry is the only person with the right that owns. One who is invited doesn't count, nor
 * one who is being removed or made an owner just now: two changes at once could leave nobody.
 */
export function isLastOwner(
  entries: readonly ShownEntry[],
  id: string,
  owner: string | undefined,
): boolean {
  if (owner === undefined) return false;
  const owners = entries.filter(
    (entry) =>
      entry.kind === "person" &&
      entry.right === owner &&
      !entry.pending &&
      !entry.leaving &&
      !entry.waiting,
  );
  return owners.length === 1 && owners[0]?.id === id;
}

/** Whether a question about an entry can still be asked: nobody else has decided it meanwhile. */
export function isStillAsked(
  entries: readonly ShownEntry[],
  question: { id: string; was: string } | null,
  owner: string | undefined,
): boolean {
  const entry = entries.find((each) => each.id === question?.id);
  return (
    !!entry &&
    entry.right === question?.was &&
    !entry.inherited &&
    !isLastOwner(entries, entry.id, owner)
  );
}

/** The ids round one, the next one first and then back from it: where to go when it has gone. */
export function neighbours(ids: readonly string[], id: string): string[] {
  const at = ids.indexOf(id);
  return [...ids.slice(at + 1), ...ids.slice(0, Math.max(at, 0)).reverse()];
}

/**
 * Where the focus goes after the row that had it: the select of a row near by, else the field that
 * adds, else the list itself.
 */
export function focusAfter(root: HTMLElement, ids: readonly string[]): HTMLElement {
  const rows = [...root.querySelectorAll<HTMLElement>("[data-entry]")];
  const near = ids
    .map((id) => rows.find((row) => row.dataset.entry === id))
    .map((row) => row?.querySelector<HTMLElement>("[role=combobox]"))
    .find(Boolean);
  const add = root.parentElement?.querySelector<HTMLElement>(
    "[data-slot=access-list-add] :is(input, [role=combobox])",
  );
  return near ?? add ?? root.querySelector<HTMLElement>("[data-slot=access-list-list]") ?? root;
}

/** The record without what is kept for one id. */
export function without<Value>(record: Record<string, Value>, id: string): Record<string, Value> {
  const rest = { ...record };
  delete rest[id];
  return rest;
}

export const isPromise = (value: unknown): value is PromiseLike<unknown> =>
  typeof (value as PromiseLike<unknown> | null | undefined)?.then === "function";
