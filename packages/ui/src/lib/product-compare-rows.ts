/**
 * What Product Compare works out about a row: whether it says the same of every product, and which
 * value in it is the best. Kept free of "use client".
 */
import type { ReactNode } from "react";

export interface ProductCompareRow {
  /** What is compared, such as "Weight". Unique in the table. */
  label: string;
  /** Explains the row, behind a small button beside its label. */
  help?: ReactNode | undefined;
  /**
   * The value of each product, by its id. True and false are a check and a dash, a number is written in
   * the visitor's language, and null or nothing means that it isn't known, which is not "no".
   */
  values: Readonly<Record<string, ReactNode>>;
  /** How numbers are written, such as `{ style: "unit", unit: "gram" }`. */
  format?: Intl.NumberFormatOptions | undefined;
  /** Marks the highest or the lowest number. Default: none, as more isn't always better. */
  better?: "high" | "low" | undefined;
  /** Says it for values that are elements, which can't be compared. */
  same?: boolean | undefined;
}

/** The value, or null for one that isn't known: nothing, an empty text, or a number that is none. */
export const known = (value: ReactNode) =>
  typeof value === "string" ? value.trim() || null : Number.isNaN(value) ? null : (value ?? null);

/** Whether all of `ids` have the same value. One that isn't known differs from one that is. */
export function isSameRow({ values, same }: ProductCompareRow, ids: readonly string[]): boolean {
  if (same !== undefined) return same;
  const [first, ...others] = ids.map((id) => known(values[id]));
  return others.every((value) => Object.is(value, first));
}

/**
 * The products with the best number, all of them when several share it. None when one of the numbers
 * isn't known, since that might be the best, and none when all are equal.
 */
export function bestIn(
  { values, better }: ProductCompareRow,
  ids: readonly string[],
): ReadonlySet<string> {
  const numbers = ids.map((id) => values[id]);
  if (!better || !numbers.every((value) => typeof value === "number" && Number.isFinite(value))) {
    return new Set();
  }
  const best = Math[better === "high" ? "max" : "min"](...(numbers as number[]));
  const winners = ids.filter((id) => values[id] === best);
  return new Set(winners.length < ids.length ? winners : []);
}
