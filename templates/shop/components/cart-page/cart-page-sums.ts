import { type MoneyAmount, multiplyMoney, splitMoney, sumMoney, taxIn } from "glowyx-ui";
import type { CartPageDelivery, CartPageDiscount, CartPageItem } from "./cart-page-data";

export interface CartPageAmounts {
  /** All that can be ordered, before any discount. */
  goods: MoneyAmount;
  /** What each code takes off, as numbers above 0. */
  savings: readonly { code: string; saving: MoneyAmount }[];
  /** `null` while nobody knows where to. */
  delivery: MoneyAmount | null;
  /** What wrapping costs. `null` without any. */
  wrap: MoneyAmount | null;
  /** What counts besides, such as a tax that comes on top: `{ label: "Sales tax", value: "3.20" }`. */
  extras?: readonly { label: string; value: MoneyAmount }[] | undefined;
  total: MoneyAmount;
  /** The tax that is in the total. */
  tax: MoneyAmount;
}

/** What counts of a line: nothing of what can't be ordered any more. */
const counted = (items: readonly CartPageItem[]) =>
  items.filter(({ quantity, unavailable }) => quantity > 0 && !unavailable);

/** Pieces, not lines. What is weighed counts as one. */
export const piecesIn = (items: readonly CartPageItem[]) =>
  counted(items).reduce((sum, { quantity, unit }) => sum + (unit === undefined ? quantity : 1), 0);

const costOf = ({ price, quantity, total }: CartPageItem, currency: string) =>
  total ?? multiplyMoney(price, quantity, currency);

/** Whether one amount is as much as another, or more. The difference is worked out exactly. */
const reaches = (amount: MoneyAmount, least: MoneyAmount, currency: string) =>
  Number(sumMoney([amount, multiplyMoney(least, -1, currency)], currency)) >= 0;

export const goodsIn = (items: readonly CartPageItem[], currency: string) =>
  sumMoney(
    counted(items).map((item) => costOf(item, currency)),
    currency,
  );

/** What a code takes off the goods, or `null` while they come to less than it needs. */
export function savingOf(
  { percent, least }: CartPageDiscount,
  goods: MoneyAmount,
  currency: string,
): string | null {
  if (least != null && !reaches(goods, least, currency)) return null;
  const share = Math.min(Math.max(percent, 0), 100);
  // Shares of a sum and no product with 0.1, so that no cent comes from rounding twice.
  return splitMoney(goods, [share, 100 - share], currency)[0] ?? null;
}

/**
 * What the cart comes to, in exact amounts. It is what people see until your server has worked it out:
 * what they pay is always the sum of your server.
 */
export function sumsOf(
  items: readonly CartPageItem[],
  {
    discounts = [],
    codes,
    delivery,
    wrap = null,
    currency,
  }: {
    discounts?: readonly CartPageDiscount[] | undefined;
    /** What each code takes off, when that is known already. It takes the place of `discounts`. */
    codes?: CartPageAmounts["savings"] | undefined;
    delivery: CartPageDelivery | null;
    wrap?: MoneyAmount | null | undefined;
    currency: string;
  },
): CartPageAmounts {
  const minus = (amount: MoneyAmount) => multiplyMoney(amount, -1, currency);
  const lines = counted(items);
  const goods = goodsIn(items, currency);
  const all =
    codes ??
    discounts.flatMap((discount) => {
      const saving = savingOf(discount, goods, currency);
      return saving === null ? [] : { code: discount.code, saving };
    });
  // Two codes for 60 % each, or a voucher of 20 for goods of 15: they take off what there is, and no more.
  let left = goods;
  const savings = all.map(({ code, saving }) => {
    const taken = reaches(left, saving, currency) ? saving : left;
    left = sumMoney([left, minus(taken)], currency);
    return { code, saving: taken };
  });
  const isFree =
    lines.length === 0 ||
    (delivery?.freeFrom !== undefined && reaches(left, delivery.freeFrom, currency));
  const send = delivery && (isFree ? "0" : delivery.price);
  const wrapping = lines.length > 0 ? wrap : null;
  const total = sumMoney([left, send ?? "0", wrapping ?? "0"], currency);

  // A discount, delivery and wrapping belong to all goods: each rate has its share by what its goods cost.
  const rates = [...new Set(lines.map(({ taxRate }) => taxRate ?? 0))];
  const byRate = rates.map((rate) =>
    sumMoney(
      lines.filter(({ taxRate }) => (taxRate ?? 0) === rate).map((item) => costOf(item, currency)),
      currency,
    ),
  );
  const shares = Number(goods) > 0 ? splitMoney(total, byRate, currency) : [];
  const tax = sumMoney(
    shares.map((share, at) => taxIn(share, rates[at] ?? 0, currency)),
    currency,
  );
  return { goods, savings, delivery: send, wrap: wrapping, total, tax };
}
