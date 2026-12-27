import { type InstantLike, splitMoney, sumMoney, type TimeZoneId, toWallTime } from "glowyx-ui";
import type { ReturnableOrder } from "./return-request-data";

/** How many of a line go back. */
export interface ReturnPick {
  id: string;
  quantity: number;
}

const minus = (amount: string) => (amount.startsWith("-") ? amount.slice(1) : `-${amount}`);

/** How many of each line went back before. One that was refused is with its owner again. */
export function returnedBefore({ returns = [] }: Pick<ReturnableOrder, "returns">) {
  const counts = new Map<string, number>();
  for (const { status, lines } of returns) {
    if (status === "refused") continue;
    for (const { lineId, quantity } of lines) {
      counts.set(lineId, (counts.get(lineId) ?? 0) + quantity);
    }
  }
  return counts;
}

/**
 * What was paid for the picked goods: their prices less their part of the order's discount. The pieces of a line
 * are counted one by one, so that three returns of one each come to the same as one of three.
 */
export function paidFor(order: ReturnableOrder, picks: readonly ReturnPick[]): string {
  const { lines, amounts, currency } = order;
  const before = returnedBefore(order);
  const totals = lines.map(({ total }) => total);
  const hasGoods = lines.some(({ total }) => Number(total) > 0);
  const shares =
    amounts.discount && hasGoods
      ? splitMoney(amounts.discount.amount.replace("-", ""), totals, currency)
      : totals.map(() => "0");
  const parts = picks.flatMap(({ id, quantity }) => {
    const at = lines.findIndex((line) => line.id === id);
    const line = lines[at];
    if (!line || quantity <= 0) return [];
    const paid = sumMoney([line.total, minus(shares[at] ?? "0")], currency);
    const gone = before.get(id) ?? 0;
    const most = Math.min(quantity, line.quantity - gone);
    if (most <= 0) return [];
    // What is weighed has no pieces.
    if (!Number.isInteger(line.quantity) || !Number.isInteger(most)) {
      return splitMoney(paid, [most, line.quantity - most], currency)[0] ?? [];
    }
    const pieces = splitMoney(
      paid,
      Array.from({ length: line.quantity }, () => 1),
      currency,
    );
    return pieces.slice(gone, gone + most);
  });
  return sumMoney(parts, currency);
}

export interface ReturnSums {
  goods: string;
  /** The delivery of the order, when all of it goes back. */
  delivery: string | null;
  /** What sending it back costs. */
  fee: string | null;
  total: string;
}

/** What somebody gets back. It is never less than nothing. */
export function refundFor(
  order: ReturnableOrder,
  picks: readonly ReturnPick[],
  { fee, deliveryBack }: { fee: string; deliveryBack: boolean },
): ReturnSums {
  const { currency, amounts, lines } = order;
  const goods = paidFor(order, picks);
  const before = returnedBefore(order);
  const picked = new Map(picks.map(({ id, quantity }) => [id, quantity]));
  const isAll =
    before.size === 0 && lines.every(({ id, quantity }) => (picked.get(id) ?? 0) >= quantity);
  const delivery = deliveryBack && isAll && Number(amounts.shipping) > 0 ? amounts.shipping : null;
  const sum = sumMoney([goods, delivery ?? "0"], currency);
  const isMore = sumMoney([sum, minus(fee)], currency).startsWith("-");
  const taken = isMore ? sum : fee;
  return {
    goods,
    delivery,
    fee: Number(taken) > 0 ? taken : null,
    total: sumMoney([sum, minus(taken)], currency),
  };
}

/** Whether a last day has gone by on the clock of the shop. */
export const isOver = (last: string | undefined, now: InstantLike, timeZone: TimeZoneId) =>
  last !== undefined && toWallTime(now, timeZone).slice(0, 10) > last;
