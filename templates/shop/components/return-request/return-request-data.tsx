import type { InstantLike, PlainDate, ShopOrder, ShopOrderLine } from "glowyx-ui";
import { orderLinks } from "@/content/order-words";
import { pages, site } from "@/content/pages";
import { locale as ourLocale, timeZone as ourTimeZone, returnDays } from "@/content/shop";

/** Something else of the same kind, that can be had in exchange. */
export interface ReturnExchange {
  /** The variant's id. */
  value: string;
  /** What sets it apart: "L", or "Moss, L". */
  label: string;
  soldOut?: boolean | undefined;
}

/** An order as this page needs it. It shows neither the name nor the address of who has ordered. */
export interface ReturnableOrder
  extends Pick<
    ShopOrder,
    "number" | "status" | "shipments" | "returns" | "currency" | "amounts" | "returnBy"
  > {
  lines: readonly (ShopOrderLine & {
    /** The last day for this one alone, where it isn't that of the order. */
    returnBy?: PlainDate | undefined;
    /** What it can be exchanged for. Without any it can't be. */
    exchanges?: readonly ReturnExchange[] | undefined;
  })[];
  payment: ShopOrder["payment"];
  /**
   * Set for the one who was given it. The page then shows no price, offers credit first, and says of money that
   * it goes to the one who paid.
   */
  isGift?: boolean | undefined;
}

export interface ReturnReason {
  value: string;
  label: string;
  /** Whether a few words are asked for. */
  note?: "optional" | "required" | undefined;
  /** It is the shop's fault: nothing is charged, and the page leads to where it is put right. */
  fault?: boolean | undefined;
}

export interface ReturnWay {
  value: string;
  title: string;
  /** Two short sentences at most: how it goes. */
  text: string;
  /** What it costs the customer, taken off the money. */
  price: string;
}

export type ReturnOutcome = "money" | "exchange" | "credit";

/** The page hands it in: see components/give-back.tsx. */
export const order: ReturnableOrder | null = null;

export const reasons: readonly ReturnReason[] = [
  { value: "large", label: "Too large" },
  { value: "small", label: "Too small" },
  { value: "different", label: "Not what I had in mind", note: "optional" },
  { value: "changed", label: "I don't need it after all" },
  { value: "broken", label: "It is broken", note: "optional", fault: true },
  { value: "wrong", label: "You sent me something else", note: "optional", fault: true },
];

/** What people get for it, in this order. Money comes first, and nothing is recommended. */
export const outcomes: readonly ReturnOutcome[] = ["money", "exchange", "credit"];

/** Those without a printer come first. All of them cost nothing: the first page promises it. */
export const ways: readonly ReturnWay[] = [
  {
    value: "post",
    title: "At any post office",
    text: "Say the code, and they print the label.",
    price: "0",
  },
  {
    value: "label",
    title: "With a label that you print",
    text: "Stick it on the parcel and give it to whoever brings the post.",
    price: "0",
  },
  {
    value: "counter",
    title: "Over our counter",
    text: `${site.address.lines.join(", ")}, ${site.address.city}. ${site.counterHours}.`,
    price: "0",
  },
];

/** Where people are helped with what is broken or wrong. `{number}` is the order's. The time to send back doesn't count for that. */
export const problem: { text: string; label: string; href: string } | null = {
  text: `Broken, or not what you ordered? Then the ${returnDays} days don't matter, and you needn't send anything before we have looked at it together.`,
  label: "Tell us what is wrong",
  href: `${orderLinks.ask}: something is wrong`,
};

/** Where the law lets people step back from the purchase without a word about why. */
export const withdraw: { text: string; label: string; href: string } | null = {
  text: "You can also just step back from the purchase, without a word about why.",
  label: "How that goes",
  href: `${pages.terms.href}#withdrawal`,
};

/** Whether the delivery is given back when all of an order goes back for money. */
export const deliveryBack = true;

/** The clock of the visitor counts. */
export const now: InstantLike | undefined = undefined;
export const timeZone = ourTimeZone;
export const locale = ourLocale;

export const text = {
  title: pages.giveBack.title,
};

export const labels = {
  order: (number: string) => `Order ${number}`,
  until: (day: string) => `You can send things back until ${day}.`,
  steps: {
    goods: "What goes back",
    want: "What you want for it",
    way: "How it goes back",
    check: "Look it over",
  },
  wizard: {
    back: "Back",
    next: "Continue",
    finish: "Tell the shop",
    progress: "The steps of the return",
    position: (step: number, count: number) => `Step ${step} of ${count}`,
    failed: "That didn't work. Please try again: nothing is asked for twice.",
  },
  restored: "What you entered before is filled in again.",
  /** In its place, when a request was sent before and no answer came. */
  unsure:
    "We don't know whether your request has reached us. Please send it once more: it doesn't count twice.",

  picker: {
    title: "What was in the order",
    returnAll: "All of it",
    chosen: ({ chosen, of }: { chosen: number; of: number }) => `${chosen} of ${of} chosen`,
    bought: (quantity: number) => `${quantity} bought`,
    returned: (quantity: number) => `${quantity} sent back already`,
    allReturned: "Sent back already",
    until: (day: string) => `Until ${day}`,
    wasUntil: (day: string) => `Was possible until ${day}`,
    each: (price: string) => `${price} each`,
    nothing: "Nothing in this order can go back.",
    quantity: "Quantity",
    of: (max: number) => `of ${max}`,
    limit: (max: string) => `Only ${max} can go back`,
    reason: "Why",
    chooseReason: "Choose a reason",
    noReason: "Rather not say",
    note: "Tell us more",
    optional: "optional",
    missingItems: "Tick what you want to send back.",
    missingReason: "Choose a reason.",
    missingNote: "Write a few words.",
  },
  stepper: {
    increase: "One more",
    decrease: "One less",
  },
  tooLate: "The time to send it back is over",
  notArrived: "This order hasn't arrived yet",
  notArrivedText: "Once it is with you, you can send things back here.",
  closed: "There is nothing left of this order to send back",
  fault:
    "That is our fault, not yours. We send you a new one or pay it back, also after the time is over.",

  want: {
    money: "The money back",
    exchange: "Another size or colour",
    credit: "Credit for the next time",
    /** The sum stands in the title of the choice, so that nobody has to work it out. */
    sum: (outcome: string, sum: string) => `${outcome}, ${sum}`,
    moneyText: (by: string) =>
      `The way you paid, by ${by}, a day after it is here and never later than 14.`,
    /** For something that was given. */
    moneyGift: "It goes to the one who paid for it, who then hears of the return.",
    exchangeText: "We put it aside for you today and send it as soon as yours is on its way.",
    creditText: "By e-mail, as soon as yours is here. It never runs out.",
    creditGift: "By e-mail to you alone. The one who gave it to you hears nothing.",
    noExchange: "Nothing of what you send back can be exchanged.",
    by: {
      card: "card",
      bank: "bank transfer",
      wallet: "wallet",
      invoice: "invoice",
      "gift-card": "gift card",
    },
    card: (last4: string) => `card ending in ${last4}`,
    size: (name: string) => `${name}: which one instead?`,
    chooseSize: "Choose one",
    soldOut: (size: string) => `${size}, sold out`,
    /** For one of several things that can't be exchanged, or shall not be. */
    moneyInstead: "None, the money back",
    missing: "Choose what you want for it.",
    missingSize: (name: string) => `Choose what you want in place of ${name}.`,
  },
  way: {
    legend: "How it goes back",
    free: "free",
    costs: (price: string) => `${price}, taken off your money`,
    title: (title: string, price: string) => `${title}, ${price}`,
    missing: "Choose how it goes back.",
  },
  check: {
    goods: "You send back",
    outcome: "You get",
    way: "It goes back",
    item: (name: string, quantity: number) => (quantity === 1 ? name : `${quantity} × ${name}`),
    exchanged: (name: string, size: string) => `${name} in ${size}`,
    change: "Change",
  },
  summary: {
    title: "What you get back",
    goods: "Goods",
    delivery: "Delivery",
    fee: "For sending it back",
    total: "Money back",
    credit: "Credit",
    note: "It is what you paid, with your discount taken into account.",
    changed: (sum: string) =>
      `We have worked it out once more: it is ${sum}. Please look at it, and send the request again.`,
    /** When your server gives no reason. */
    refused:
      "It couldn't be registered like this. Please look through it once more, or write to us.",
  },

  done: {
    title: "We know that it is coming",
    number: "Return number",
    steps: "What to do now",
    pack: "Pack it so that it survives the way. The box it came in is best.",
    bringBy: (way: string, day: string | undefined) => (day ? `${way}, by ${day}.` : `${way}.`),
    money: (sum: string) => `${sum} are on their way to you within 14 days of getting it back.`,
    credit: (sum: string) => `A credit of ${sum} comes by e-mail as soon as it is here.`,
    noSum: "We write to you as soon as it is here.",
    label: "Open the label",
    code: "Your code",
    /** Until you hand in `onSend`. */
    sample: "This is where your return ends",
    sampleText:
      "The page isn't connected to a shop yet. Nothing was registered, so please send nothing.",
  },
  toOrder: "Back to the order",

  /** The form for somebody without an account. */
  find: {
    text: "Enter the number of your order and the e-mail address you ordered with. You don't need an account.",
    number: "Order number",
    email: "E-mail",
    find: "Find the order",
    missingNumber: "Enter the number of your order.",
    missingEmail: "Enter the e-mail address you ordered with.",
    wrongEmail:
      "This doesn't look like an e-mail address. It has an @ in the middle, as in name@example.com.",
    notFound: (number: string) =>
      `There is no order ${number} with this e-mail address. Look at both once more: it is the e-mail address to which the confirmation went.`,
    failed: "That didn't work. Please try again.",
  },
};
