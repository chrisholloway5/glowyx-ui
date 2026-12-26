import { type MoneyAmount, toMinor } from "./money.js";

/** What a bill says in figures. What it doesn't say isn't checked. */
export interface InvoiceFigures {
  /** An ISO 4217 code such as "EUR". */
  currency: string;
  /** The amount of each line, with tax or without. */
  lines?: readonly MoneyAmount[] | undefined;
  taxes?: readonly { net: MoneyAmount; tax: MoneyAmount }[] | undefined;
  /** What stands above the total: a subtotal, shipping, a discount below 0, taxes. */
  rows?: readonly MoneyAmount[] | undefined;
  total?: MoneyAmount | undefined;
  paid?: MoneyAmount | undefined;
  due?: MoneyAmount | undefined;
}

/** With more rows than these there are too many sums, and nearly every total would be one of them. */
const MOST_ROWS = 10;

/** Some countries round what is paid in cash to 0.05 or 0.10. */
const CASH = 5;

/** Every sum that some of the amounts have, with that of none. */
function sumsOf(amounts: readonly number[]): number[] {
  let sums = [0];
  for (const amount of amounts) {
    sums = [...new Set([...sums, ...sums.map((sum) => sum + amount)])];
  }
  return sums;
}

const add = (amounts: readonly number[]) => amounts.reduce((sum, amount) => sum + amount, 0);

/**
 * Says in a sentence what doesn't agree in a bill, or `null`. It can't know what a row is, a tax or
 * a subtotal that the lines hold already, so it is content when some of the rows explain the difference. A
 * cent for each line is let pass, since rounding by line or by bill is a matter of law and of your books.
 *
 * It counts in whole cents. An amount that isn't one, such as "on request", ends the check.
 */
export function checkInvoice(figures: InvoiceFigures): string | null {
  const { currency, lines, taxes, rows = [], total, paid, due } = figures;
  if (total === undefined || rows.length > MOST_ROWS) return null;
  try {
    const cents = (amount: MoneyAmount) => toMinor(amount, currency);
    const sum = cents(total);
    const extras = sumsOf(rows.map(cents));
    const slack = Math.max(1, lines?.length ?? 0, taxes?.length ?? 0);
    const reaches = (from: number, to: number, slack: number) =>
      extras.some((extra) => Math.abs(from + extra - to) <= slack);

    const tax = add((taxes ?? []).map((each) => cents(each.tax)));
    if (lines && lines.length > 0) {
      const all = add(lines.map(cents));
      if (!reaches(all, sum, slack) && !reaches(all + tax, sum, slack)) {
        return "its lines don't add up to its total, and neither the taxes nor the rows explain the difference";
      }
    }
    if (taxes && taxes.length > 0) {
      const net = add(taxes.map((each) => cents(each.net)));
      if (!reaches(net + tax, sum, slack)) {
        return "the net amounts and taxes of its table of taxes don't add up to its total";
      }
    }
    if (due !== undefined && !reaches(sum - cents(paid ?? 0), cents(due), CASH)) {
      return "what is due isn't its total less what is paid";
    }
  } catch {
    // Not an amount, or not a currency.
  }
  return null;
}
