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
  from: string;
  until: (day: string) => string;
  rightOf: (name: string) => string;
  remove: (name: string) => string;
  changed: (name: string, right: string) => string;
  removed: (name: string) => string;
  lastOwner: string;
  failed: string;
  ownTitle: string;
  ownText: string;
  ownAction: string;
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
  from: "from",
  until: (day) => `until ${day}`,
  rightOf: (name) => `Right of ${name}`,
  remove: (name) => `Remove ${name}`,
  changed: (name, right) => `${name} now has: ${right}`,
  removed: (name) => `${name} was removed`,
  lastOwner: "Make somebody else an owner first",
  failed: "That didn't work",
  ownTitle: "Change your own access?",
  ownText: "You may not be able to take this back by yourself.",
  ownAction: "Change my access",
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

/** Whether the entry is the only person with the right that owns. One who is invited doesn't count. */
export function isLastOwner(
  entries: readonly AccessEntry[],
  id: string,
  owner: string | undefined,
): boolean {
  if (owner === undefined) return false;
  const owners = entries.filter(
    (entry) => entry.kind === "person" && !entry.pending && entry.right === owner,
  );
  return owners.length === 1 && owners[0]?.id === id;
}

export const accessInitials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("");

/** A day that is written as one is the same day in every time zone. */
export function accessDay(day: string, locale: Intl.LocalesArgument): string {
  const date = new Date(day);
  if (Number.isNaN(date.getTime())) return day;
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    ...(day.length === 10 ? { timeZone: "UTC" } : {}),
  }).format(date);
}

/** Whether a question about an entry can still be asked: nobody else has decided it meanwhile. */
export function isStillAsked(
  entries: readonly AccessEntry[],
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

/**
 * Where the focus goes after the row that had it: the select of a row near by, else the field that
 * adds, else the list itself.
 */
export function focusAfter(list: HTMLElement, ids: readonly string[]): HTMLElement {
  const rows = [...list.querySelectorAll<HTMLElement>("[data-entry]")];
  const near = ids
    .map((id) => rows.find((row) => row.dataset.entry === id))
    .map((row) => row?.querySelector<HTMLElement>("[role=combobox]"))
    .find(Boolean);
  const add = list.parentElement?.querySelector<HTMLElement>(
    "[data-slot=access-list-add] :is(input, [role=combobox])",
  );
  return near ?? add ?? list;
}

/** The record without what is kept for one id. */
export function without<Value>(record: Record<string, Value>, id: string): Record<string, Value> {
  const rest = { ...record };
  delete rest[id];
  return rest;
}
