import {
  type InstantLike,
  type OrderActionId,
  type PlainDate,
  SHOP_NOW,
  type ShopOrder,
  type ShopOrderLine,
  sampleOrders,
  sampleShop,
} from "glowyx-ui";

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

/** The chairs of 2024 are no longer made. */
const isGone = ({ placedAt }: ShopOrder, { variantId }: ShopOrderLine) =>
  placedAt < "2025" && variantId === "dining-chair-moss";

/** The newest first. All of them, or the first page with `total` and `onFind`. */
export const orders: readonly ListedOrder[] = sampleOrders
  .filter(({ customer }) => !customer.guest)
  .map((order) => ({
    number: order.number,
    placedAt: order.placedAt,
    status: order.status,
    lines: order.lines.map((line) => (isGone(order, line) ? { ...line, gone: true } : line)),
    shipments: order.shipments,
    returns: order.returns,
    currency: order.currency,
    amounts: order.amounts,
    payment: order.payment,
    pickup: order.pickup,
    arrives: order.arrives,
    returnBy: order.returnBy,
  }));

/**
 * Where people go for what they can do with an order. `{number}` is the order's. What has no address isn't
 * offered here.
 */
export const links: { readonly [Id in OrderActionId]?: string } = {
  pay: "/orders/{number}/pay",
  track: "/orders/{number}/parcels",
  return: "/orders/{number}/return",
  invoice: "/orders/{number}/invoice",
  review: "/orders/{number}/review",
  help: "/orders/{number}/help",
};

/** The order's own page, with all there is to say about it. */
export const path = "/orders/{number}";
export const shop: { label: string; href: string } | null = {
  label: "Look around the shop",
  href: "/",
};
export const cart: { label: string; href: string } | null = {
  label: "Go to the cart",
  href: "/cart",
};

/** How many show at first, and come with each press. */
export const step = 6;

/** The time on your server, when it looked. The page says so. */
export const now: InstantLike | undefined = SHOP_NOW;
export const timeZone = sampleShop.timeZone;
export const locale = "en-IE";

export const text = {
  title: "Your orders",
};

export const labels = {
  search: "Look for a product or an order number",
  clearSearch: "Empty the search",
  year: "Year",
  allYears: "All years",
  kinds: "Which orders",
  all: "All",
  open: "On the way",
  returns: "Returns",
  count: (count: number) => (count === 1 ? "1 order" : `${count} orders`),
  asOf: (moment: string) => `as of ${moment}`,

  order: (number: string) => `Order ${number}`,
  card: (order: string, state: string) => `${order}, ${state}`,
  action: (label: string, number: string) => `${label}, order ${number}`,
  more: (number: string) => `More for order ${number}`,
  item: (name: string, quantity: number) => (quantity === 1 ? name : `${quantity} × ${name}`),
  gone: (names: string) => `No longer sold: ${names}`,

  arrives: (day: string) => `Arrives ${day}`,
  delivered: (day: string) => `Delivered ${day}`,
  collect: (until: string) => `Ready to collect until ${until}`,
  payBy: (until: string) => `Please pay by ${until}`,
  parcels: (count: number, of: number, what: string) =>
    `${count} of ${of} parcels ${{ sent: "sent", delivered: "delivered", "ready-for-pickup": "ready to collect", "delivery-failed": "couldn't be delivered" }[what] ?? ""}`,
  sentBack: (count: number, state: string) =>
    `${count === 1 ? "1 item" : `${count} items`} sent back: ${state}`,
  /** In place of "Waiting for your payment", once somebody has paid. */
  checking: "Your payment is being confirmed",
  states: {
    placed: "We have your order",
    "awaiting-payment": "Waiting for your payment",
    preparing: "Being packed",
    "partly-shipped": "Partly on its way",
    shipped: "On its way",
    "out-for-delivery": "Out for delivery today",
    delivered: "Delivered",
    "delivery-failed": "The delivery didn't work",
    "ready-for-pickup": "Ready to collect",
    "cancel-requested": "Being cancelled",
    cancelled: "Cancelled",
    returned: "Sent back",
    refunded: "Money given back",
  },
  returnStates: {
    requested: "asked for",
    "label-ready": "the label is ready",
    sent: "on its way to us",
    received: "it is here",
    checked: "looked over",
    refunded: "money given back",
    refused: "refused",
  },
  actions: {
    pay: "Pay now",
    track: "Follow it",
    return: "Send something back",
    invoice: "Invoice",
    again: "Buy again",
    review: "Write a review",
    help: "Get help",
  },
  /** What is said once "Buy again" has done its work. */
  added: (count: number, missing: string) =>
    `${count === 1 ? "1 item is" : `${count} items are`} in your cart.${missing ? ` No longer sold: ${missing}.` : ""}`,
  notAdded: "That didn't work, and nothing was put into your cart. Please try again.",
  /** The answer until you hand in `onAgain`. */
  sample: "This page isn't connected to a shop yet, so nothing was put into a cart.",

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
  empty: "You haven't ordered anything yet",
  emptyText: "Your orders will stand here, with their parcels and all you can do with them.",
  none: "No order fits that",
  noneText: "The search looks at the names of the goods and at the order numbers.",
  showAll: "Show all orders",
};
