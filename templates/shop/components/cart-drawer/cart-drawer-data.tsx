import type { CartItem } from "glowyx-ui";
import { pages } from "@/content/pages";
import { locale as ourLocale, ownCurrency } from "@/content/shop";

/** What people read, by the names of the props. The pages use the panel alone, around the button in the header. */
export const text = { title: "Your basket", description: "What you have put in so far." };

/** What stands on the page and can be put in, and what is in it already. The basket comes from components/till.tsx. */
export const goods: readonly CartItem[] = [];
export const items: readonly CartItem[] = [];

/** From this sum of goods on, sending costs nothing. `null` leaves the line about it out. */
export const freeFrom: string | null = null;

export const checkout = { label: "To the till", href: pages.checkout.href };

/** The page with all of the cart. `null` leaves the link out. */
export const whole: { label: string; href: string } | null = {
  label: "See all of the basket",
  href: pages.cart.href,
};

export const currency: string = ownCurrency;
export const locale = ourLocale;

const pieces = (count: number) => (count === 1 ? "1 thing" : `${count} things`);

export const labels = {
  /** Below the sum. */
  note: "Tax is in it. The parcel comes on top, on the next page.",
  /** The same once delivery is free. */
  noteFree: "Tax is in it, and nothing is added.",
  /** In its place when all that is in it is sold out. There is no way to the checkout then. */
  nothing: "Nothing in it can be ordered at the moment.",
  /** On the button of an empty cart, which closes it. */
  goOn: "Go on looking",
  close: "Close the basket",
  /** When the drawer couldn't be fetched. The link to the page with all of the basket follows it. */
  lost: "The basket didn't open here.",
  /** The button that opens it. */
  opener: {
    cart: "Basket",
    name: (count: number | undefined) =>
      count === undefined ? "Basket" : `Basket, ${count === 0 ? "empty" : pieces(count)}`,
  },
  add: {
    add: "Add",
    added: "It's in",
    error: "Try again",
    /** When all that you have of it is in the cart. */
    soldOut: "All in your basket",
    item: (name: string) => `, ${name}`,
    addedMessage: (name: string | undefined) => `${name ?? "It"} is in the basket`,
    errorMessage: (name: string | undefined) => `${name ?? "It"} couldn't be put in the basket`,
  },
  cart: {
    title: "Your basket",
    count: pieces,
    region: (count: number | undefined) =>
      count === undefined ? "Things in it" : `Things in it, ${pieces(count)}`,
    total: "Goods so far",
    empty: "There is nothing in it yet",
    emptyHint: "What you put in is shown here.",
    loading: "One moment",
    failed: "The shop doesn't answer, so prices and stock may be a little old.",
    retry: "Try again",
    notSaved: "That wasn't saved. It is as it was before.",
    notRestored: (name: string) => `${name} couldn't be put back`,
    saidChange: (changes: readonly { name: string; quantity: number }[], total: string) =>
      `${changes.map(({ name, quantity }) => `${name}, ${quantity}. `).join("")}Together ${total}`,
    saidFailure: (name: string, total: string) => `${name} wasn't saved. Together ${total}`,
    saidElsewhere: (count: number, total: string) =>
      `Your basket has changed: ${pieces(count)}, together ${total}`,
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
};
