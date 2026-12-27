import type { BulkField, BulkRecord, Change, Value, Values, Verb } from "./bulk-change-data";

/** What can be done with a field. Emptying it is a choice of its own, and never a value left out. */
export function verbsOf({ kind, clearable }: BulkField): Verb[] {
  const verbs: Verb[] = kind === "tags" ? ["add", "remove", "set"] : ["set"];
  return clearable ? [...verbs, "clear"] : verbs;
}

/** Whether a change says all it needs. Until then it changes nothing. */
export const isReady = ({ field, verb, value }: Change) =>
  field !== "" && (verb === "clear" || (value !== null && value.length > 0));

/** An empty text is nothing, as `null` is. */
const listOf = (value: Value | undefined): readonly string[] =>
  typeof value === "string" ? (value ? [value] : []) : (value ?? []);

/** Whether two values are the same to a reader. The order of tags says nothing. */
export function isSame(a: Value | undefined, b: Value | undefined): boolean {
  const [one, other] = [new Set(listOf(a)), new Set(listOf(b))];
  return one.size === other.size && [...one].every((entry) => other.has(entry));
}

/** A record's values after the changes. Those of the other fields are the ones it had. */
export function applyTo(values: Values, changes: readonly Change[]): Values {
  const after: Record<string, Value> = { ...values };
  for (const { field, verb, value } of changes.filter(isReady)) {
    const now = listOf(after[field]);
    const given = listOf(value);
    if (verb === "clear") after[field] = null;
    else if (verb === "set") after[field] = value;
    else if (verb === "add") after[field] = [...new Set([...now, ...given])];
    else after[field] = now.filter((entry) => !given.includes(entry));
  }
  return after;
}

export interface Entry {
  record: BulkRecord;
  after: Values;
}

export interface Plan {
  /** Those that will be another than before. This is the number people are told. */
  changed: Entry[];
  /** Those that have the values already. */
  same: BulkRecord[];
  /** Those that can't be changed. */
  locked: BulkRecord[];
}

/** What the changes would do, as your server counts it. The rest of `all` has the values already. */
export interface Tally {
  /** How many match, or how many of the picked ones are still there. */
  all: number;
  /** Those that will be another than before. */
  changed: number;
  /** Those that can't be changed. */
  locked?: number;
}

/** What the changes would do to each of the records. */
export function planOf(records: readonly BulkRecord[], changes: readonly Change[]): Plan {
  const plan: Plan = { changed: [], same: [], locked: [] };
  const ready = changes.filter(isReady);
  for (const record of records) {
    const after = applyTo(record.values, ready);
    if (record.locked) plan.locked.push(record);
    else if (ready.some(({ field }) => !isSame(record.values[field], after[field]))) {
      plan.changed.push({ record, after });
    } else plan.same.push(record);
  }
  return plan;
}

/**
 * The values after Undo: the old one in each field that still has what the change gave it. What somebody
 * has changed since stays. `null` when nothing goes back.
 */
export function undoTo(now: Values, before: Values, after: Values): Values | null {
  const back = Object.keys(after).filter(
    (field) => !isSame(before[field], after[field]) && isSame(now[field], after[field]),
  );
  if (back.length === 0) return null;
  return { ...now, ...Object.fromEntries(back.map((field) => [field, before[field] ?? null])) };
}

/** Which values the records have in a field, and how many of them, the most frequent first. */
export function countsOf(records: readonly BulkRecord[], field: string): [string | null, number][] {
  const counts = new Map<string | null, number>();
  for (const { values } of records) {
    const list = listOf(values[field]);
    for (const value of list.length > 0 ? list : [null]) {
      counts.set(value, (counts.get(value) ?? 0) + 1);
    }
  }
  return [...counts].sort((a, b) => b[1] - a[1]);
}
