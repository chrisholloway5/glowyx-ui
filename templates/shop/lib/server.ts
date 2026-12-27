import type { CheckoutValues, PlainDate, ShopOrder, ShopOrderLine } from "glowyx-ui";
import type { CountryCode, DeliveryWay } from "@/content/shop";
import type { Live } from "./prices";
import type { Saving, Sums } from "./sums";
import type { Line } from "./use-basket";

/**
 * Here your shop system is connected: goods, stock, prices, orders, payment and returns. No page asks anybody else.
 * Put a request into each function below in place of the one to `pretend`, and set `isPretend` to false. The README says
 * which files can go then. `addressOf` is in content/pages.ts and adds the path that the site stands below:
 *
 *   const answer = await fetch(addressOf("/api/goods?ids=…"), { signal });
 *   if (!answer.ok) throw new Error(`The server answers ${answer.status}`);
 *   return await answer.json();
 *
 * A function that throws means "no answer", and the page then offers to ask again. A refusal is an answer: give it back
 * as `{ error }`, in words for the buyer.
 *
 * What a browser sends can be changed by whoever sits before it. The README says what your server has to work out again.
 */

/** The stand-in. It brings the whole assortment along, so it is loaded when it is asked for the first time. */
const pretend = () => import("./pretend");

/** True for as long as this is no server. The pages say so then. */
export const isPretend = true;

/** What is ordered: the number of a kind in the stock, and how many. Never a price. */
export interface Wanted {
  id: string;
  quantity: number;
}

/** What the goods cost at this moment in the money of a country, and how many there are. By their numbers. */
export const askGoods = (
  ids: readonly string[],
  country: CountryCode,
  signal?: AbortSignal,
): Promise<Record<string, Live>> =>
  pretend().then((server) => server.askGoods(ids, country, signal));

/** What stands behind the numbers of an old order, for whoever buys it again: those that are still there, as many as there are. */
export const askLines = (wanted: readonly Wanted[], country: CountryCode): Promise<Line[]> =>
  pretend().then((server) => server.askLines(wanted, country));

/** What a code does for this basket. `label` stands beside the sum. */
export type CodeAnswer = { saving: Saving; label: string } | { error: string };

export const askCode = (
  code: string,
  lines: readonly Wanted[],
  country: CountryCode,
): Promise<CodeAnswer> => pretend().then((server) => server.askCode(code, lines, country));

export interface OrderRequest {
  /**
   * One for each order, made by the browser. When it comes a second time, the answer to the first got lost, or two
   * windows have sent the same basket, maybe in the same moment: give back the order that you have, and take no money
   * again. Refuse one of which `checkOrder` has said that it never came.
   */
  id: string;
  lines: readonly Wanted[];
  codes: readonly string[];
  country: CountryCode;
  way: DeliveryWay["id"];
  /** What was typed, by the names of the fields: `email`, `delivery.city`. */
  values: CheckoutValues;
  method: string;
  /** The sum on the button. If yours is another one, take nothing, and answer with `changed`. */
  amount: string;
  /** What the fields of your payment provider gave back. It is no number of a card: that never comes to you. */
  payment: string;
}

export type OrderAnswer =
  /** It is placed. The money is there, or comes later as agreed. */
  | { number: string }
  /** The bank wants to ask the buyer first. */
  | { status: "confirm" }
  /** Nobody knows yet. `checkOrder` is asked next. */
  | { status: "unclear" }
  /** No. Nothing is ordered. */
  | { error: string; notCharged?: true; step?: "contact" | "delivery" | "payment" | "check" }
  /** Prices, stock or a code have changed since the page was opened. Nothing is ordered, and nothing was taken. */
  | { changed: Sums; error: string };

export const placeOrder = (request: OrderRequest): Promise<OrderAnswer> =>
  pretend().then((server) => server.placeOrder(request));

/**
 * How the order with this id ended. Once you say that it never came, it mustn't come any more: the buyer orders again
 * with another id, and a request that was only slow would be a second order.
 */
export const checkOrder = (id: string): Promise<OrderAnswer> =>
  pretend().then((server) => server.checkOrder(id));

/** An order as the pages show it. */
export interface PlacedOrder extends Omit<ShopOrder, "payment" | "lines"> {
  lines: readonly (ShopOrderLine & {
    /** The other kinds that it can be exchanged for, by their numbers: those that cost the same. */
    exchanges?: readonly { value: string; label: string; soldOut?: boolean }[];
  })[];
  payment: ShopOrder["payment"] & {
    state: "paid" | "later" | "checking" | "open" | "failed";
    until?: PlainDate;
    transfer?: { holder: string; iban: string; bic?: string; reference: string };
  };
  country: CountryCode;
  /** The first and the last day on which it may come. */
  expected: readonly [first: PlainDate, last: PlainDate];
  /** What people say at the counter when they fetch it. */
  pickupCode?: string;
  /** Until this moment nobody has packed it, and the address can still be changed. */
  changeUntil?: string;
}

/**
 * An order by its number and the address it was made with. `null` when the two don't belong together: say no more than
 * that, or people could try out whose number it is.
 */
export const findOrder = (
  number: string,
  email: string,
  signal?: AbortSignal,
): Promise<PlacedOrder | null> =>
  pretend().then((server) => server.findOrder(number, email, signal));

/**
 * Another address for the letters about an order, because the first had a slip in it. From then on the order is found
 * with the new one. Only while nothing is packed, and write to the old one too.
 */
export const changeEmail = (
  order: { number: string; email: string },
  email: string,
): Promise<{ error: string } | undefined> =>
  pretend().then((server) => server.changeEmail(order, email));

export interface BackRequest {
  /** As with an order: the same one twice is one return. */
  id: string;
  number: string;
  email: string;
  lines: readonly {
    lineId: string;
    quantity: number;
    reason?: string | undefined;
    note?: string | undefined;
    /** The kind that is wanted instead. */
    exchangeFor?: string | undefined;
  }[];
  outcome: "money" | "exchange" | "credit";
  way: string;
  /** What the page has worked out. If yours is another sum, answer with it. */
  refund: string | null;
  /** Requests that were changed before their answer came. If you have one of them, this one takes its place. */
  replaces?: readonly string[] | undefined;
}

export type BackAnswer =
  | {
      number: string;
      /** What is said or shown at the counter of the post, and the label for whoever prints it. */
      code?: string;
      label?: { href: string };
      sendBy: PlainDate;
    }
  | { error: string; refund?: string };

export const sendBack = (request: BackRequest): Promise<BackAnswer> =>
  pretend().then((server) => server.sendBack(request));

/** Writes once, when a kind is there again. */
export const tellWhenBack = (id: string, email: string): Promise<{ error: string } | undefined> =>
  pretend().then((server) => server.tellWhenBack(id, email));
