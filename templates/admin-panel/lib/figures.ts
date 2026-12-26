import { addDays, compareDates } from "glowyx-ui";
import type { Day, Figures, Order } from "./types";

/**
 * How figures are counted, once for the first page, the list and the report, so that they can't differ:
 * an order counts on the day it came in, with its delivery, unless it was cancelled.
 */
export const counts = ({ state }: Pick<Order, "state">) => state !== "cancelled";

export function sumUp(orders: Iterable<Order>): Figures {
  let number = 0;
  let sales = 0;
  let pieces = 0;
  let gone = 0;
  let inTime = 0;
  for (const order of orders) {
    if (!counts(order)) continue;
    number++;
    sales += order.total;
    pieces += order.pieces;
    if (order.left) {
      gone++;
      if (compareDates(order.left, order.due) <= 0) inTime++;
    }
  }
  return {
    orders: number,
    sales,
    pieces,
    average: number > 0 ? sales / number : null,
    onTime: gone > 0 ? inTime / gone : null,
  };
}

/** The orders that came in from one day to another, both with it. */
export function placedIn(orders: readonly Order[], start: Day, end: Day): Order[] {
  const from = new Date(`${start}T00:00`).getTime();
  const before = new Date(`${addDays(end, 1)}T00:00`).getTime();
  return orders.filter(({ placed }) => placed >= from && placed < before);
}

/** By how much a figure has grown, as a share. `null` where there is nothing to compare with. */
export const growth = (now: number | null, before: number | null | undefined) =>
  now === null || !before ? null : now / before - 1;
