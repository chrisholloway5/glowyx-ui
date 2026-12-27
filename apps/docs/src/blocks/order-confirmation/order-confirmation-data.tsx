import {
  type InstantLike,
  type PlainDate,
  SHOP_NOW,
  type ShopOrder,
  sampleOrders,
  sampleShop,
} from "glowyx-ui";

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
    /**
     * Until when it has to be there, or how long the goods are held after a payment that has failed. A day that has gone by isn't
     * said any more.
     */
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

const placed = sampleOrders.find(({ number }) => number === "5307");
if (!placed) throw new Error("There is no sample order 5307.");

/** What somebody sees who has just paid here. For one who has only the link leave `customer` and `addresses` out. */
export const order: OrderConfirmationOrder = {
  number: placed.number,
  placedAt: placed.placedAt,
  status: placed.status,
  customer: placed.customer,
  addresses: placed.addresses,
  lines: placed.lines,
  shipments: placed.shipments,
  currency: placed.currency,
  amounts: placed.amounts,
  arrives: placed.arrives,
  returnBy: placed.returnBy,
  payment: { ...placed.payment, state: "paid" },
  changeAddress: { href: "/orders/5307/address", until: "2026-01-12T18:00:00+01:00" },
};

/** The time on your server. Leave it out, and the clock of the visitor counts. */
export const now: InstantLike | undefined = SHOP_NOW;
export const timeZone = sampleShop.timeZone;

/** Where the order can be followed from now on. `{number}` is its number. */
export const follow: { label: string; href: string } | null = {
  label: "Follow the order",
  href: "/orders/{number}",
};

/** For somebody of whom only the link is known: where they say who they are. */
export const unlock: { label: string; href: string } | null = {
  label: "Show the whole order",
  href: "/orders/find",
};

export const help: { text: string; label: string; href: string } | null = {
  text: "Is something not right?",
  label: "Write to us",
  href: "/contact",
};

/** The fewest signs of a password. */
export const passwordLength = 12;

export const locale = "en-IE";

export const labels = {
  /** The title, by how the payment stands. Without a name when the page doesn't know whose order it is. */
  paid: (name: string | undefined) =>
    name ? `Thank you, ${name}. Your order is placed.` : "The order is placed.",
  later: (name: string | undefined) =>
    name ? `Thank you, ${name}. Your order is placed.` : "The order is placed.",
  checking: () => "We have the order. The payment is still being confirmed.",
  open: () => "We have the order. It isn't paid yet.",
  failed: () => "The payment didn't go through.",
  cancelled: () => "This order was cancelled.",
  /** Below the title: whether money has moved. Many people come here because they aren't sure. */
  paidNote: (amount: string, by: string) => `${amount} is paid, by ${by}.`,
  laterNote: (amount: string, by: string) => `You pay ${amount} later: ${by}.`,
  checkingNote: (amount: string) =>
    `Your bank is still confirming ${amount}. There is nothing for you to do. Please don't pay again: we write to you as soon as it is through.`,
  openNote: (amount: string, until: string | undefined) =>
    until
      ? `Please pay ${amount} by ${until}. Then we begin to pack.`
      : `Please pay ${amount}. Then we begin to pack.`,
  failedNote: (until: string | undefined) =>
    until
      ? `No money was taken. We hold the goods for you until ${until}.`
      : "No money was taken. The goods are still in your order.",
  cancelledNote: "Nothing is sent. What was paid goes back the way it came.",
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
  placedAt: (moment: string) => `Placed ${moment}`,

  transfer: "The details for your transfer",
  amount: "Amount",
  holder: "Paid to",
  iban: "IBAN",
  bic: "BIC",
  reference: "Reference",
  referenceNote: "Please give this reference alone, so that we find your payment.",
  copy: (name: string) => `Copy ${name}`,

  arrives: (day: string) => `Arrives ${day}`,
  /** When no day is known, or the one that was promised has gone by. */
  noDay: "We write to you when it leaves",
  collect: (until: string) => `Ready to collect until ${until}`,
  collectLater: "We write to you when it is ready to collect",
  parcels: (count: number) => `It comes in ${count} parcels`,
  parcel: (at: number) => `Parcel ${at}`,
  code: "Your code for the shop",
  progress: "What happens next",
  /** The first steps, before the parcel's own. */
  received: "Order received",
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
    preparing: "Being packed",
    shipped: "On its way",
    "out-for-delivery": "Out for delivery",
    delivered: "Delivered",
    "ready-for-pickup": "Ready to collect",
  },
  collected: "Collected",
  /** The entry in the calendar. */
  calendarTitle: (number: string) => `Parcel arrives, order ${number}`,
  calendar: {
    add: "Add the day to your calendar",
    over: "The day is over",
    file: "Calendar file (.ics)",
    newTab: "opens in a new tab",
    saved: "The file for your calendar is saved",
  },

  details: "Delivery and payment",
  goesTo: "Goes to",
  collectAt: "Collect at",
  billedTo: "Bill to",
  paidWith: "Payment",
  changeAddress: "Change the address",
  changeUntil: (moment: string) => `Possible until ${moment}`,
  /** In place of names and addresses. */
  hidden:
    "The name, the address and the email aren't shown, since anybody who has the link can open this page.",

  goods: "What you ordered",
  pieces: (count: number) => (count === 1 ? "1 item" : `${count} items`),
  delivery: "Delivery",
  summary: {
    total: "Total",
    free: "Free",
    tax: (tax: string) => `Including ${tax} tax`,
    barTotal: (total: string) => `, total ${total}`,
  },
  line: { quantity: (count: number | string) => `Quantity ${count}` },

  email: {
    sent: "The confirmation goes to",
    change: "Not right? Change it",
    label: "Your email",
    save: "Send it there",
    cancel: "Leave it",
    missing: "Enter your email address.",
    wrong:
      "This doesn't look like an email address. It has an @ in the middle, as in name@example.com.",
    done: (email: string) => `Changed. The confirmation is on its way to ${email} now.`,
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
