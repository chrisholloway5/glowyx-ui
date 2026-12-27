import { type TimeZoneId, toWallTime } from "glowyx-ui";
import type { ListedOrder } from "./order-list-data";

export type OrderListKind = "all" | "open" | "returns";

/** What people look for. All of it stands in the page's address. */
export interface OrderListQuery {
  text: string;
  /** Null for all of them. */
  year: number | null;
  kind: OrderListKind;
}

const closed = new Set<string>(["delivered", "cancelled", "returned", "refunded"]);

/** "Café" is found by "cafe". */
const plain = (text: string) =>
  text.normalize("NFD").replace(/\p{M}/gu, "").replace(/\s+/g, " ").trim().toLowerCase();

/** The year in which it was placed, on the shop's clock. */
export const yearOf = ({ placedAt }: Pick<ListedOrder, "placedAt">, timeZone: TimeZoneId) =>
  Number(toWallTime(placedAt, timeZone).slice(0, 4));

/** Those of the orders that fit. Each word has to be in the name of one of the goods, or in the number. */
export function findOrders(
  orders: readonly ListedOrder[],
  { text, year, kind }: OrderListQuery,
  timeZone: TimeZoneId,
): readonly ListedOrder[] {
  const words = plain(text).split(" ").filter(Boolean);
  return orders.filter((order) => {
    if (year !== null && yearOf(order, timeZone) !== year) return false;
    if (kind === "open" && closed.has(order.status)) return false;
    if (
      kind === "returns" &&
      !order.returns?.length &&
      order.status !== "returned" &&
      order.status !== "refunded"
    )
      return false;
    const said = [
      order.number,
      ...order.lines.map(({ name, options }) => [name, ...Object.values(options)].join(" ")),
    ].map(plain);
    // All of the words in one of them: "coat moss" is a moss coat, and not a coat beside moss towels.
    return words.length === 0 || said.some((one) => words.every((word) => one.includes(word)));
  });
}
