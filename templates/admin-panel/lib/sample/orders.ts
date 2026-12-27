import { addDays, compareDates } from "glowyx-ui";
import { dayOf, weekdayOf, workingDaysAfter } from "../days";
import { hash } from "../seeded-random";
import type { Customer, Day, HoldReason, Order, OrderLine, OrderState, Product } from "../types";
import { priceFor } from "./products";

/** How many there are, and the number of the newest. */
export const ORDERS = 5000;
export const NEWEST = 58213;

/** Orders on a day of the week, Sunday first. */
const perWeekday = [3, 27, 23, 22, 21, 19, 6];
const holds: readonly HoldReason[] = ["address", "payment", "stock", "asked"];
const DELIVERY = 690;
/** From this sum on, delivery is free. In cents. */
const FREE_FROM = 15_000;

const byPlace = (count: number, share: number) => Math.floor(count * share ** 1.7);

function linesOf(number: number, products: readonly Product[]): OrderLine[] {
  const count = 1 + Math.floor(hash(number, 31) ** 1.6 * 6);
  const lines = new Map<string, OrderLine>();
  for (let at = 0; at < count; at++) {
    // Not the first in the list the most often, but some more often than others.
    const place = (byPlace(products.length, hash(number, 40 + at)) * 37) % products.length;
    const product = products[place];
    if (!product || lines.has(product.sku)) continue;
    const most = product.price < 1000 ? 40 : 8;
    const quantity = 1 + Math.floor(hash(number, 50 + at) ** 2 * most);
    const price = priceFor(product, quantity);
    lines.set(product.sku, { sku: product.sku, name: product.name, quantity, price });
  }
  return [...lines.values()];
}

/** The day on which it leaves: mostly when it has to or the day before, and now and then too late. */
function leavesOn(number: number, placedOn: Day, due: Day): Day {
  const luck = hash(number, 61);
  if (luck > 0.94) return workingDaysAfter(due, 1 + Math.floor((luck - 0.94) * 50));
  if (luck < 0.35) {
    const before = addDays(due, -1);
    return compareDates(before, placedOn) >= 0 && ![0, 6].includes(weekdayOf(before))
      ? before
      : due;
  }
  return due;
}

function stateOf(number: number, leaves: Day, due: Day, now: Day): OrderState {
  const luck = hash(number, 62);
  if (luck < 0.025) return "cancelled";
  if (compareDates(leaves, now) < 0) {
    const arrived = addDays(leaves, 1 + Math.floor(hash(number, 63) * 3));
    if (compareDates(arrived, now) >= 0) return "sent";
    return luck > 0.98 && compareDates(addDays(arrived, 6), now) < 0 ? "returned" : "delivered";
  }
  // It is still here.
  if (luck > (compareDates(due, now) < 0 ? 0.6 : 0.86)) return "held";
  return hash(number, 64) < (compareDates(leaves, now) === 0 ? 0.45 : 0.15) ? "packed" : "new";
}

/**
 * All orders, the newest first, counted back from a moment. What is in an order comes from its number and
 * is always the same; its day follows the calendar, so that there is always something to do today.
 */
export function sampleOrders(
  from: number,
  products: readonly Product[],
  customers: readonly Customer[],
): Order[] {
  const orders: Order[] = [];
  const now = dayOf(from);
  const midnight = new Date(from);
  midnight.setHours(0, 0, 0, 0);
  for (let back = 0; orders.length < ORDERS; back++) {
    const day = addDays(now, -back);
    const usual = perWeekday[weekdayOf(day)] ?? 0;
    const count = Math.round(usual * (1 - back / 1100) * (0.8 + hash(back, 71) * 0.4));
    const start = new Date(midnight);
    start.setDate(start.getDate() - back);
    // From seven in the morning on, for eleven hours: the latest first.
    const moments = Array.from(
      { length: count },
      (_, at) => start.getTime() + 25_200_000 + Math.floor(hash(back * 100 + at, 72) * 39_600_000),
    )
      .filter((moment) => moment <= from)
      .sort((a, b) => b - a);
    for (const placed of moments) {
      if (orders.length === ORDERS) break;
      const number = NEWEST - orders.length;
      const customer =
        customers[(byPlace(customers.length, hash(number, 73)) * 47) % customers.length];
      if (!customer) continue;
      const lines = linesOf(number, products);
      const goods = lines.reduce((sum, { quantity, price }) => sum + quantity * price, 0);
      const delivery = goods < FREE_FROM ? DELIVERY : 0;
      const isLate = new Date(placed).getHours() >= 14;
      const due = workingDaysAfter(day, isLate ? 2 : 1);
      const leaves = leavesOn(number, day, due);
      const state = stateOf(number, leaves, due, now);
      const hasLeft = state === "sent" || state === "delivered" || state === "returned";
      orders.push({
        id: String(number),
        customerId: customer.id,
        customer: customer.name,
        town: customer.town,
        placed,
        due,
        left: hasLeft ? leaves : null,
        state,
        hold: state === "held" ? (holds[Math.floor(hash(number, 65) * 4)] ?? "asked") : null,
        pieces: lines.reduce((sum, { quantity }) => sum + quantity, 0),
        total: goods + delivery,
        delivery,
        lines,
        address: customer.address,
        note: number % 23 === 0 ? "Please ring before you come: the yard is locked." : "",
      });
    }
  }
  return orders;
}
