import type { InstantLike, OrderActionId, PlainDate, ShopOrder, ShopOrderLine } from "glowyx-ui";
import { orderLinks } from "@/content/order-words";
import { pages } from "@/content/pages";
import { locale as ourLocale, timeZone as ourTimeZone } from "@/content/shop";

/** A last day, which counts to its end in the shop's zone, or a moment. */
export type OrderLimit = PlainDate | InstantLike;

/** An order of the list. Names and addresses aren't shown here, so your server needn't send them. */
export interface ListedOrder
  extends Omit<ShopOrder, "lines" | "customer" | "addresses" | "shop" | "payment"> {
  lines: readonly (ShopOrderLine & {
    /** Set for what isn't sold any more, so that nobody is promised it again. */
    gone?: boolean | undefined;
  })[];
  payment: ShopOrder["payment"] & {
    /**
     * What your payment provider has told your server, for an order that waits for its payment. Only `"open"` and
     * `"failed"` ask for money, and so does an order without it: while a bank is still confirming one,
     * `"checking"`, nobody may be led to pay twice.
     */
    state?: "paid" | "later" | "checking" | "open" | "failed" | undefined;
  };
  /** Until when it has to be paid, for one that waits for its payment. */
  payBy?: OrderLimit | undefined;
}

/** The page hands them in: see components/my-orders.tsx. */
export const orders: readonly ListedOrder[] = [];

/**
 * Where people go for what they can do with an order. `{number}` is the order's. What has no address isn't
 * offered here.
 */
export const links: { readonly [Id in OrderActionId]?: string } = {
  // Where the account stands to which the money goes.
  pay: orderLinks.thanks,
  track: orderLinks.order,
  return: orderLinks.giveBack,
  help: orderLinks.ask,
};

/** The order's own page, with all there is to say about it. */
export const path = orderLinks.thanks;
export const shop: { label: string; href: string } | null = {
  label: "Look at the shelves",
  href: pages.shelves.href,
};
export const cart: { label: string; href: string } | null = {
  label: "To the basket",
  href: pages.cart.href,
};

/** How many show at first, and come with each press. */
export const step = 6;

/** The clock of the visitor counts. */
export const now: InstantLike | undefined = undefined;
export const timeZone = ourTimeZone;
export const locale = ourLocale;

export const text = {
  title: pages.orders.title,
};

export const labels = {
  search: "What was in it, or its number",
  clearSearch: "Empty the search",
  year: "Year",
  allYears: "All years",
  kinds: "Which orders",
  all: "All",
  open: "On the way",
  returns: "Sent back",
  count: (count: number) => (count === 1 ? "1 order" : `${count} orders`),
  asOf: (moment: string) => `as of ${moment}`,

  order: (number: string) => `Order ${number}`,
  card: (order: string, state: string) => `${order}, ${state}`,
  action: (label: string, number: string) => `${label}, order ${number}`,
  more: (number: string) => `More for order ${number}`,
  item: (name: string, quantity: number) => (quantity === 1 ? name : `${quantity} × ${name}`),
  gone: (names: string) => `No longer sold: ${names}`,

  arrives: (day: string) => `At your door ${day}`,
  delivered: (day: string) => `Came ${day}`,
  collect: (until: string) => `On the counter until ${until}`,
  payBy: (until: string) => `Please pay by ${until}`,
  parcels: (count: number, of: number, what: string) =>
    `${count} of ${of} parcels ${{ sent: "sent", delivered: "delivered", "ready-for-pickup": "ready to collect", "delivery-failed": "couldn't be delivered" }[what] ?? ""}`,
  sentBack: (count: number, state: string) =>
    `${count === 1 ? "1 thing" : `${count} things`} sent back: ${state}`,
  /** In place of the state, once somebody has paid and the bank is still thinking. */
  checking: "Your bank is still thinking",
  states: {
    placed: "We have your order",
    "awaiting-payment": "Waiting for your payment",
    preparing: "Being packed",
    "partly-shipped": "Partly on its way",
    shipped: "On its way",
    "out-for-delivery": "On the van today",
    delivered: "It came",
    "delivery-failed": "Nobody opened",
    "ready-for-pickup": "On the counter",
    "cancel-requested": "Being cancelled",
    cancelled: "Cancelled",
    returned: "Sent back",
    refunded: "Money given back",
  },
  returnStates: {
    requested: "asked for",
    "label-ready": "we wait for your parcel",
    sent: "on its way to us",
    received: "it is here",
    checked: "looked over",
    refunded: "money given back",
    refused: "refused",
  },
  actions: {
    pay: "Where to pay",
    track: "Follow it",
    return: "Send something back",
    invoice: "Invoice",
    again: "The same again",
    review: "Write a review",
    help: "Ask us",
  },
  /** What is said once "Buy again" has done its work. */
  added: (count: number, missing: string) =>
    `${count === 1 ? "1 thing is" : `${count} things are`} in your basket.${missing ? ` Not on the shelf at the moment: ${missing}.` : ""}`,
  notAdded: "That didn't work, and nothing was put into your basket. Please try again.",
  /** The answer until you hand in `onAgain`. */
  sample: "This page isn't connected to a shop yet, so nothing was put into a basket.",

  load: {
    load: "Show older orders",
    loading: "Loading",
    retry: "Try again",
    error: "The older orders didn't load.",
    end: null,
    count: (loaded: number, total: number | undefined) =>
      total === undefined ? `${loaded} orders` : `${loaded} of ${total} orders`,
    added: (added: number, loaded: number | undefined, total: number | undefined) =>
      `${added} more orders, ${loaded ?? added} of ${total ?? added}`,
  },
  failed: "We can't look for that right now. What you see is what we knew before.",
  retry: "Try again",
  empty: "You haven't bought anything yet",
  emptyText: "Your orders will stand here, with their parcels and all you can do with them.",
  none: "No order fits that",
  noneText: "The search looks at the names of the goods and at the order numbers.",
  showAll: "Show all orders",
};
