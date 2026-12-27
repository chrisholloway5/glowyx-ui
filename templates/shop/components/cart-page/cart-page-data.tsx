import type { CartItem, GiftWrap, PaymentKind } from "glowyx-ui";
import { pages } from "@/content/pages";
import { locale as ourLocale, ownCurrency, returnDays } from "@/content/shop";

/** A line of the cart, with what this page says of it besides. */
export interface CartPageItem extends CartItem {
  /** What one cost when it was put in. When that has changed, the line says so. */
  priceThen?: string | undefined;
  /** In per cent. The prices include it. */
  taxRate?: number | undefined;
}

/** A discount in per cent, and the sum of goods that it needs. */
export interface CartPageDiscount {
  code: string;
  percent: number;
  least?: string | undefined;
}

/** What it costs to send, or `null` while nobody knows where to. */
export interface CartPageDelivery {
  label: string;
  price: string;
  /** From this sum on it costs nothing. */
  freeFrom?: string | undefined;
}

/** What people read, by the names of the props. */
export const text = {
  title: "Your basket",
  note: "This is all there is to pay. Nothing is added later.",
};

/** The basket comes from components/till.tsx, with what the server says of it. */
export const items: readonly CartPageItem[] = [];
export const saved: readonly CartPageItem[] = [];

/** The page works it out for the country that is chosen. */
export const delivery: CartPageDelivery | null = null;

/** Codes are checked on the server, where nobody can read them: see lib/server.ts. */
export const sampleCodes: readonly CartPageDiscount[] = [];

/** What a gift can be wrapped in. `null` leaves gifts out: everything we sell comes in brown paper anyway. */
export const wraps: readonly GiftWrap[] | null = null;

export const checkout = { label: "To the till", href: pages.checkout.href };

/** Where people go on from an empty cart. */
export const onward = { label: "Look along the shelves", href: pages.shelves.href };

/** What people can pay with. The marks are neutral, as the real ones belong to their owners. */
export const payments: readonly { kind: PaymentKind; label: string }[] = [
  { kind: "card", label: "Card" },
  { kind: "bank", label: "Bank transfer" },
  { kind: "invoice", label: "Invoice" },
];

/** One line on what happens if it isn't right. `null` leaves it out. */
export const returns: { label: string; href: string } | null = {
  label: `${returnDays} days to send it back, and the label is on us`,
  href: pages.delivery.href,
};

export const currency: string = ownCurrency;
export const locale = ourLocale;

const pieces = (count: number) => (count === 1 ? "1 thing" : `${count} things`);

export const labels = {
  save: "Put aside",
  saveName: (name: string) => `Put aside, ${name}`,
  /** At a line whose price isn't what it was. */
  cheaper: (difference: string) => `${difference} less than when you put it in`,
  dearer: (difference: string) => `${difference} more than when you put it in`,
  /** Above the list. */
  changed: (count: number) =>
    count === 1
      ? "One thing has changed since you were here. It says so below."
      : `${count} things have changed since you were here. They say so below.`,
  goods: "Goods",
  saving: (codes: string) => `Code ${codes}`,
  deliveryUnknown: "Parcel",
  /** Below the total while nobody knows where to. */
  deliveryLater: "Delivery is added once we know where it goes.",
  coupon: "Code",
  codeRefused: "We don't know this code.",
  /** Below a code that counts from a sum on. */
  codeFrom: (sum: string) => `Counts from ${sum} on`,
  codeLabel: (percent: number) => `${percent}% off`,
  payments: "You can pay with",
  cart: {
    title: "Your basket",
    count: pieces,
    region: (count: number | undefined) =>
      count === undefined ? "Things in it" : `Things in it, ${pieces(count)}`,
    total: "Total",
    empty: "There is nothing in it yet",
    emptyHint: "What you put in stays here, also when you close the page.",
    loading: "One moment",
    failed: "The shop doesn't answer, so prices and stock may be a little old.",
    retry: "Try again",
    notSaved: "That wasn't saved. It is as it was before.",
    notRestored: (name: string) => `${name} couldn't be put back`,
    saved: "Put aside for another day",
    moveToCart: "Back into the basket",
    moveToCartName: (name: string) => `Back into the basket, ${name}`,
    saidChange: (changes: readonly { name: string; quantity: number }[], total: string) =>
      `${changes.map(({ name, quantity }) => `${name}, ${quantity}. `).join("")}Total ${total}`,
    saidFailure: (name: string, total: string) => `${name} wasn't saved. Total ${total}`,
    saidElsewhere: (count: number, total: string) =>
      `Your basket has changed: ${pieces(count)}, total ${total}`,
    line: {
      remove: "Remove",
      removeName: (name: string) => `Remove ${name}`,
      removed: (name: string) => `${name} is taken out`,
      undo: "Undo",
      undoName: (name: string) => `Undo, put ${name} back`,
      restored: (name: string) => `${name} is back in the basket`,
      quantity: (quantity: string) => `Quantity ${quantity}`,
      each: (price: string) => `${price} each`,
      notCounted: "Not counted",
      warning: "Please note:",
      error: "That went wrong:",
    },
    quantity: {
      quantity: (item: string | undefined) => (item ? `How many, ${item}` : "How many"),
      increase: (item: string | undefined) => `One more${item ? `, ${item}` : ""}`,
      decrease: (item: string | undefined) => `One less${item ? `, ${item}` : ""}`,
      remove: (item: string | undefined) => `Remove${item ? ` ${item}` : ""}`,
      add: (item: string | undefined) => `Add${item ? ` ${item}` : ""}`,
      max: (max: string) => `We have ${max} of it`,
      min: (min: string) => `At least ${min}`,
    },
  },
  meter: {
    goal: "a free parcel",
    from: (goal: string, at: string) => `${at} and more: ${goal}`,
    missing: (missing: string, goal: string) => `${missing} to ${goal}`,
    reached: () => "The parcel is free",
  },
  summary: {
    title: "What it comes to",
    total: "Total",
    estimatedTotal: "Total without the parcel",
    pending: "Told once we know where to",
    free: "Free",
    tax: (tax: string) => `Including ${tax} tax`,
  },
  codes: {
    open: "I have a code",
    apply: "Use it",
    empty: "Type a code first.",
    unknown: "We don't know this code.",
    failed: "We couldn't check the code. Try again.",
    present: (code: string) => `${code} counts already.`,
    remove: (code: string) => `Take ${code} off`,
    applied: (code: string, saving: string) => `${code} counts, you save ${saving}`,
    removed: (code: string) => `${code} is taken off`,
    list: "Codes in use",
  },
  gift: {
    gift: "This is a gift",
    to: "To",
    from: "From",
    message: "Message on the card",
    hidePrices: "Send no prices along",
    pricesHidden: "A slip without prices lies in the parcel. The bill comes to you by mail.",
    pricesShown: "The bill with the prices lies in the parcel.",
  },
  /** For what is wrapped, in the list of amounts. */
  wrapping: "Wrapping",
  /** Below the amounts when nothing in the cart can be ordered. */
  nothing: "There is nothing to pay for now.",
};
