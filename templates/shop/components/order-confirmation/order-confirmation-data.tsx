import type { InstantLike, PlainDate, ShopOrder } from "glowyx-ui";
import { orderLinks } from "@/content/order-words";
import { site } from "@/content/pages";
import { locale as ourLocale, timeZone as ourTimeZone, ownCurrency } from "@/content/shop";

/** A last day, which counts to its end in the shop's zone, or a moment. */
export type OrderLimit = PlainDate | InstantLike;

/** An order as your server has it, with how its payment stands. */
export interface OrderConfirmationOrder
  extends Omit<ShopOrder, "shop" | "customer" | "addresses" | "payment"> {
  /**
   * Who ordered. Leave it out, and `addresses` too, for a visitor of whom you know nothing but the link: the
   * page then says that they aren't shown. It can't keep a secret that it was given.
   */
  customer?: ShopOrder["customer"] | undefined;
  addresses?: ShopOrder["addresses"] | undefined;
  payment: ShopOrder["payment"] & {
    /**
     * What your payment provider has told your server. `"later"` is an invoice, `"checking"` a payment that
     * isn't through yet, `"open"` one that nobody has made, and `"failed"` one that took no money.
     */
    state: "paid" | "later" | "checking" | "open" | "failed";
    /** Until when it has to be there, or how long the goods are held after a payment that has failed. */
    until?: OrderLimit | undefined;
    /** Where to pay. */
    href?: string | undefined;
    /** For a transfer that people make themselves. */
    transfer?:
      | { holder: string; iban: string; bic?: string | undefined; reference: string }
      | undefined;
  };
  /** For an order in several parcels: when each of them comes, and what is in it. */
  parcels?:
    | readonly { arrives?: PlainDate | undefined; lines: readonly { lineId: string }[] }[]
    | undefined;
  /** What people show to get it from the shop. Whoever knows it gets the goods. */
  pickupCode?: string | undefined;
  /** Where another address can be given, while that is possible. */
  changeAddress?: { href: string; until?: OrderLimit | undefined } | undefined;
}

/** An order without anything in it. The page hands in the real one: see components/thanks.tsx. */
export const order: OrderConfirmationOrder = {
  number: "",
  placedAt: "2026-01-01T12:00:00Z",
  status: "placed",
  lines: [],
  shipments: [],
  currency: ownCurrency,
  amounts: { goods: "0", shipping: "0", total: "0", taxes: [] },
  payment: { kind: "card", label: "", state: "paid" },
};

/** The clock of the visitor counts. */
export const now: InstantLike | undefined = undefined;
export const timeZone = ourTimeZone;

/** Where the order can be followed from now on. `{number}` is its number. */
export const follow: { label: string; href: string } | null = {
  label: "See where it is",
  href: orderLinks.order,
};

/** For somebody of whom only the link is known: where they say who they are. */
export const unlock: { label: string; href: string } | null = null;

export const help: { text: string; label: string; href: string } | null = {
  text: "Something not right?",
  label: "Write to the counter",
  href: `mailto:${site.email}`,
};

/** The fewest signs of a password. */
export const passwordLength = 12;

export const locale = ourLocale;

export const labels = {
  /** The title, by how the payment stands. Without a name when the page doesn't know whose order it is. */
  paid: (name: string | undefined) =>
    name ? `Thank you, ${name}. We have your order.` : "We have the order.",
  later: (name: string | undefined) =>
    name ? `Thank you, ${name}. We have your order.` : "We have the order.",
  checking: () => "We have the order. Your bank is still thinking.",
  open: () => "We have put it all aside. It isn't paid yet.",
  failed: () => "Your bank said no.",
  cancelled: () => "This order was called off.",
  /** Below the title: whether money has moved. Many people come here because they aren't sure. */
  paidNote: (amount: string, by: string) =>
    `${amount} is paid, by ${by}. There is nothing more for you to do.`,
  laterNote: (amount: string, _by: string) =>
    `The bill over ${amount} lies in the parcel. You have 14 days.`,
  checkingNote: (amount: string) =>
    `Your bank is still confirming ${amount}. There is nothing for you to do. Please don't pay again: we write to you as soon as it is through.`,
  openNote: (amount: string, until: string | undefined) =>
    until
      ? `Please pay ${amount} by ${until}. We pack it on the day the money is here.`
      : `Please pay ${amount}. We pack it on the day the money is here.`,
  failedNote: (until: string | undefined) =>
    until
      ? `No money was taken. We keep the goods for you until ${until}.`
      : "No money was taken. The goods are still in your order.",
  cancelledNote: "Nothing is sent, and what was paid goes back the way it came.",
  payNow: "Pay now",
  payAgain: "Pay another way",
  /** "Card ending in 4021". */
  card: (last4: string) => `card ending in ${last4}`,
  by: {
    card: "card",
    bank: "bank transfer",
    wallet: "wallet",
    invoice: "invoice",
    "gift-card": "gift card",
  },

  number: "Order number",
  copyNumber: "Copy the order number",
  placedAt: (moment: string) => `Ordered ${moment}`,

  transfer: "Where the money goes",
  amount: "Amount",
  holder: "Paid to",
  iban: "IBAN",
  bic: "BIC",
  reference: "Reference",
  referenceNote: "Write only this as the reference, or we have to guess whose money it is.",
  copy: (name: string) => `Copy ${name}`,

  arrives: (day: string) => `At your door on ${day}`,
  /** When no day is known, or the one that was promised has gone by. */
  noDay: "We write to you on the day it leaves",
  collect: (until: string) => `On the counter until ${until}`,
  collectLater: "We write to you as soon as it is on the counter",
  parcels: (count: number) => `It comes in ${count} parcels`,
  parcel: (at: number) => `Parcel ${at}`,
  code: "Say this at the counter",
  progress: "What happens next",
  /** The first steps, before the parcel's own. */
  received: "Order written down",
  payment: "Payment",
  /** For each step of the way, what a screen reader says of it. */
  step: {
    done: "Done",
    current: "Now",
    upcoming: "Not yet",
    failed: "Failed",
    skipped: "Not needed",
  },
  states: {
    preparing: "Packed",
    shipped: "On its way",
    "out-for-delivery": "On the van",
    delivered: "At your door",
    "ready-for-pickup": "On the counter",
  },
  collected: "Fetched",
  /** The entry in the calendar. */
  calendarTitle: (number: string) => `A parcel from ${site.name}, ${number}`,
  calendar: {
    add: "Put the day in your calendar",
    over: "The day is over",
    file: "Calendar file (.ics)",
    newTab: "opens in a new tab",
    saved: "The file for your calendar is saved",
  },

  details: "Where and how",
  goesTo: "Goes to",
  collectAt: "You fetch it at",
  billedTo: "The bill goes to",
  paidWith: "Payment",
  changeAddress: "Send it somewhere else",
  changeUntil: (moment: string) => `Write to us by ${moment}`,
  /** In place of names and addresses. */
  hidden:
    "The name, the address and the e-mail address aren't shown, since anybody who has the link can open this page.",

  goods: "What you ordered",
  pieces: (count: number) => (count === 1 ? "1 thing" : `${count} things`),
  delivery: "How it comes",
  summary: {
    total: "Total",
    free: "Free",
    tax: (tax: string) => `${tax} of it is tax`,
    barTotal: (total: string) => `, total ${total}`,
  },
  line: { quantity: (count: number | string) => `Quantity ${count}` },

  email: {
    sent: "Our letter goes to",
    change: "Not right? Change it",
    label: "Your e-mail address",
    save: "Send it there",
    cancel: "Leave it",
    missing: "Write your e-mail address here.",
    wrong:
      "This doesn't look like an e-mail address. It has an @ in the middle, as in name@example.com.",
    done: (email: string) => `Changed. Our letter is on its way to ${email} now.`,
    failed: "That didn't work. Please try again.",
    /** The answer until you hand in `onChangeEmail`. */
    sample: "This page isn't connected to a shop yet, so nothing was changed or sent.",
  },
  account: {
    title: "Keep this order in an account",
    text: "Choose a password, and the order is there the next time. All the rest we know already.",
    password: "Password",
    hint: (length: number) => `At least ${length} characters.`,
    save: "Create the account",
    short: (length: number) => `The password needs at least ${length} characters.`,
    done: "Your account is there, with this order in it.",
    failed: "That didn't work. Please try again.",
    /** The answer until you hand in `onCreateAccount`. */
    sample: "This page isn't connected to a shop yet, so there is no account.",
    show: "Show the password",
    hide: "Hide the password",
    shown: "The password is shown",
    hidden: "The password is hidden",
    capsLock: "Caps Lock is on",
  },
};
