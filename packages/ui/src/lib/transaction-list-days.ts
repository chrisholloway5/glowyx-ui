import { isPlainDate, monthOf, type PlainDate, type PlainMonth } from "./date-utils.js";
import { type MoneyAmount, sumMoney } from "./money.js";
import { groupByDay } from "./relative-format.js";
import { epochOf, type InstantLike, type TimeZoneId } from "./time-zone.js";

/**
 * How far a payment has come. A pending or declined one hasn't moved any money. A returned one is the
 * money that came back, as an entry of its own beside the first.
 */
export type TransactionStatus = "done" | "pending" | "declined" | "returned";

/** What the sums and the order of a list depend on. */
export interface TransactionFigures {
  /** The moment it was made, or only its day such as `"2026-12-24"`. */
  at: InstantLike | PlainDate;
  /** What it moved, in the account's own currency. Less than 0 is money out. */
  amount: MoneyAmount;
  /** An ISO 4217 code such as "EUR". Default: that of the list, else of the MoneyProvider. */
  currency?: string | undefined;
  /** Default `"done"`. */
  status?: TransactionStatus | undefined;
  /** What was on the account after it. */
  balance?: MoneyAmount | undefined;
}

export interface TransactionGroup<Item> {
  /** A day, a month such as "2026-12", or `null` for those whose `at` can't be read. */
  date: PlainDate | PlainMonth | null;
  items: Item[];
}

export interface GroupTransactionsOptions {
  /** Whose days they are. */
  timeZone: TimeZoneId;
  group: "day" | "month" | "none";
}

/** Whether it counts: money that is only announced, or was refused, isn't in any sum. */
export const isBooked = ({ status = "done" }: Pick<TransactionFigures, "status">) =>
  status === "done" || status === "returned";

/**
 * The newest day first, in it what is pending, and then the latest. What is equal keeps its order, or is
 * turned round with the rest when the whole list runs from old to new.
 */
export function groupTransactions<Item extends TransactionFigures>(
  items: readonly Item[],
  { timeZone, group }: GroupTransactionsOptions,
): TransactionGroup<Item>[] {
  const days = groupByDay(items, ({ at }) => at, { timeZone, order: "descending" });
  const place = (day = days[0]) => items.indexOf(day?.items[0] as Item);
  const isRising = place() > place(days.filter(({ date }) => date).at(-1));
  const groups: TransactionGroup<Item>[] = [];
  for (const { date, items } of days) {
    // One with only a day has no place among the hours: it comes after them.
    const sorted = (isRising ? [...items].reverse() : items)
      .map((item) => ({
        item,
        waits: item.status === "pending" ? 1 : 0,
        time: date === null || isPlainDate(item.at) ? Number.MIN_SAFE_INTEGER : epochOf(item.at),
      }))
      .sort((a, b) => b.waits - a.waits || b.time - a.time)
      .map(({ item }) => item);
    const key = date && group === "month" ? monthOf(date) : date;
    const last = groups.at(-1);
    if (last && (group === "none" || last.date === key)) last.items.push(...sorted);
    else groups.push({ date: key, items: sorted });
  }
  return groups;
}

export interface TransactionTotal {
  amount: MoneyAmount;
  currency: string;
  /** How many wait and aren't in it. */
  pending: number;
}

/**
 * What a group moved, or what was left after it. `null` when nothing in it is booked, when it has more
 * than one currency, when one of its amounts can't be read, or when the latest doesn't say what was left:
 * no figure rather than a wrong one.
 */
export function totalOf(
  items: readonly TransactionFigures[],
  kind: "sum" | "balance",
  currency: string | undefined,
): TransactionTotal | null {
  const booked = items.filter(isBooked);
  const codes = new Set(booked.map((item) => (item.currency ?? currency)?.toUpperCase()));
  const [code] = codes;
  if (codes.size !== 1 || !code) return null;
  const pending = items.filter(({ status }) => status === "pending").length;
  if (kind === "balance") {
    // They stand with the latest first.
    const amount = booked[0]?.balance;
    return amount === undefined ? null : { amount, currency: code, pending };
  }
  try {
    const amounts = booked.map(({ amount }) => amount);
    return { amount: sumMoney(amounts, code), currency: code, pending };
  } catch {
    return null;
  }
}
