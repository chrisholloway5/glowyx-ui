import type { PaymentKind, WeeklyHours } from "glowyx-ui";
import type { FoodFee, FoodLine, FoodPlace, FoodWay } from "./food-checkout-sums";

export interface FoodMethod {
  /** Your own name for it, never a number of the guest's. */
  value: string;
  title: string;
  detail?: string;
  /** Its sign. With `"cash"` the page asks which note the rider needs change for. */
  kind: PaymentKind;
  /** Only for food that is brought, or only for food that is collected. Default: both. */
  way?: FoodWay;
}

/** What you know of somebody who has ordered before. */
export interface FoodUsual {
  way?: FoodWay;
  /** The `id` of one of the `places`. */
  place?: string;
  method?: string;
  name?: string;
  phone?: string;
}

/** What people read, by the names of the props. */
export const text = {
  title: "Order from Brindlecote",
  description: "Nothing goes to the kitchen before you press the last button.",
};

/** How prices and times are written. */
export const locale = "en-GB";
export const currency = "EUR";

/** When the kitchen cooks, by its own clock. Holidays go into `overrides`. */
export const hours: WeeklyHours = {
  timeZone: "Europe/Lisbon",
  week: Object.fromEntries(
    [0, 1, 2, 3, 4, 5, 6].map((day) => [day, [{ start: "11:30", end: "22:00" }]]),
  ),
};

/** The sample stands still at this moment, a Friday evening. Put `null` here, and the page goes by the clock. */
export const at: string | null = "2026-10-09T18:45:00+01:00";

/** What was put in on the menu, with the price of one. */
export const lines: readonly FoodLine[] = [
  { id: "lentil-soup", name: "Lentil soup", quantity: 2, price: "6.50" },
  {
    id: "flat-bread",
    name: "Flat bread with herbs",
    changes: "For two, roasted pepper, no onions",
    quantity: 1,
    price: "13.50",
  },
  { id: "oranges", name: "Oranges with cinnamon", quantity: 1, price: "5.20" },
  { id: "lemonade", name: "Lemonade", quantity: 1, price: "3.60" },
];
/** Where people change it: your menu. */
export const menuHref = "/menu";

/** How long it takes from now, in minutes. Both, or one of them with `null` for the other. */
export const delivery: {
  minutes: number;
  /** The least that is worth the way, for the dishes alone. */
  least?: string;
} | null = { minutes: 40, least: "15.00" };
export const collection: {
  minutes: number;
  /** Where people come to, and a link that shows the way. */
  address: string;
  href?: string;
} | null = {
  minutes: 20,
  address: "Rua do Salgueiro 14, 1100-998 Lisbon",
  href: "https://maps.example/brindlecote",
};

/**
 * What is paid beside the dishes. Each has its reason, which the guest reads. Name them all on the menu already: a
 * sum that grows on the last page is what people turn back at.
 */
export const fees: readonly FoodFee[] = [
  {
    id: "delivery",
    name: "Delivery",
    amount: "2.90",
    reason: "The way to your door. From €40.00 on it is free.",
    way: "delivery",
    freeFrom: "40.00",
  },
];

/** What is offered as a tip, in per cent of the dishes. None is chosen beforehand. `[]` asks for none. */
export const tips: readonly number[] = [5, 10, 15];

export const methods: readonly FoodMethod[] = [
  { value: "card", title: "Card ending 4242", detail: "Valid until 08/29", kind: "card" },
  { value: "phone", title: "Pay with your phone", kind: "wallet" },
  { value: "cash", title: "Cash at the door", kind: "cash", way: "delivery" },
  { value: "counter", title: "Pay at the counter", kind: "cash", way: "collection" },
];
/** The notes that people pay with, for the change. */
export const notes: readonly number[] = [5, 10, 20, 50, 100];

/** Where somebody had it brought before. */
export const places: readonly FoodPlace[] = [
  {
    id: "home",
    name: "Home",
    street: "Travessa do Moinho 4",
    floor: "2nd floor",
    town: "1100-997 Lisbon",
    bell: "Berg",
  },
  { id: "work", name: "Work", street: "Rua da Palmeira 31", town: "1100-996 Lisbon" },
];
/** With all of it set, the same again takes one press. `null` for a first order. */
export const usual: FoodUsual | null = {
  way: "delivery",
  place: "home",
  method: "card",
  name: "Ada Berg",
  phone: "+351 210 555 077",
};

export const phone: { label: string; href: string } | null = {
  label: "+351 210 555 019",
  href: "tel:+351210555019",
};

export const labels = {
  way: "How you get it",
  delivery: "Bring it to me",
  collection: "I collect it",

  /** The parts of the page. On a phone each is a row that opens. */
  where: "Where it goes",
  whereCollect: "Where you collect it",
  when: "When",
  tip: "Tip for the rider",
  payment: "How you pay",
  done: "Done",
  close: "Close",
  /** A part or a field that is fetched with the press, such as without a network. */
  lost: "This could not be loaded. Try again.",
  /** What stands in the row of a part that is still open, and below the last button. */
  noPlace: "Add your address",
  noPerson: "Add your name and number",
  noName: "Add your name",
  noWish: "Choose a time",
  noTime: "Choose another time",
  noMethod: "Choose how you pay",
  noChange: "Choose the note you pay with",

  /** Where it goes. */
  places: "Your addresses",
  another: "Another address",
  street: "Street and number",
  streetMissing: "Enter the street and the number.",
  town: "Postcode and town",
  townMissing: "Enter the postcode and the town.",
  floor: "Floor or flat",
  bell: "Name at the bell",
  name: "Your name",
  nameMissing: "Enter your name.",
  phone: "Phone",
  phoneHint: "Only so that the rider can reach you.",
  phoneMissing: "Enter a number that the rider can call.",
  optional: "(optional)",
  note: "A note for the rider",
  noteHint: "The kitchen doesn’t read it. For an allergy, please ring us.",
  door: "Leave it at the door",
  doorWhere: "Where exactly?",
  doorWhereHint: "Such as “on the bench beside the door”.",
  showWay: "Show the way",

  /** When. */
  soon: "As soon as possible",
  about: (time: string) => `at about ${time}`,
  later: "At a time of your choice",
  times: "Times",
  moreTimes: "Later times",
  /** A time on another day, after the kitchen has closed. */
  onDay: (day: string, time: string) => `${day}, ${time}`,
  /** While it is closed: when it cooks again. */
  closed: (time: string) => `The kitchen is closed. It cooks again from ${time}.`,
  closedLong: "The kitchen is closed for now. Please ring us.",
  closing: (time: string) =>
    `The kitchen closes at ${time}. What you order before then still comes.`,
  /** The chosen time has gone by while somebody was still choosing. */
  timeGone: (time: string) => `${time} can’t be done any more.`,
  takeTime: (time: string) => `Take ${time}`,
  moved: (time: string) => `The time has moved: at about ${time} now.`,

  /** The tip. */
  noTip: "No tip",
  percent: (percent: string, sum: string) => `${percent}, ${sum}`,
  ownTip: "Another sum",
  ownTipSum: "Your tip",
  tipWhere: "All of it goes to whoever brings the food. It isn’t counted on the fees.",

  /** The payment. */
  cash: "Do you need change?",
  exact: "I have it exactly",
  change: (note: string) => `Change for ${note}`,
  declined: "The payment was refused, and nothing was taken. Everything you chose is still here.",
  tryOther: "Refused just now",

  /** The order. */
  order: "Your order",
  sums: "What it comes to",
  edit: "Change the dishes",
  line: (quantity: string, dish: string) => `${quantity} × ${dish}`,
  dishes: "Dishes",
  free: "free",
  freeFrom: (sum: string) => `Free from ${sum} on.`,
  tipRow: "Tip for the rider",
  total: "In all",
  count: (count: number) => (count === 1 ? "1 dish" : `${count} dishes`),
  folded: (total: string) => `, ${total} in all`,
  short: (sum: string) => `${sum} more until we deliver. You can also collect it.`,
  shortOnly: (sum: string) => `${sum} more until we deliver.`,
  nothing: "There is nothing in your order.",
  toMenu: "To the menu",

  /** A dish that has run out while somebody was ordering. */
  gone: (dish: string) => `${dish} has just run out.`,
  goneTitle: "Something changed in the kitchen",
  instead: (dish: string, price: string) => `Take ${dish}, ${price}`,
  leaveOut: (dish: string) => `Leave ${dish} out`,
  goneOpen: (dish: string) => `Say first what we do about ${dish}`,
  taken: (dish: string) => `${dish} comes along in its place.`,
  out: (dish: string) => `${dish} is out of your order.`,

  /** The last button and what comes of it. */
  send: {
    order: (total: string | null) => (total ? `Order, ${total}` : "Order"),
    paid: () => "Ordered",
    pending: "One moment, we are asking the kitchen.",
    slow: "This takes longer than usual. Please keep this page open.",
    unclear:
      "No answer came, so we don’t know whether the kitchen has it. Press again: the same order is never cooked twice.",
    failed: "That didn’t work. Everything you chose is still here.",
    notCharged: "Nothing was taken.",
    changed: (total: string) => `It comes to ${total} now.`,
    check: "Ask once more",
  },
  thanks: "The kitchen has your order",
  number: (number: string) => `Its number is ${number}.`,
  arrives: (time: string) => `It is with you at about ${time}.`,
  ready: (time: string) => `You can collect it at about ${time}.`,
  follow: "See where it is",
  /** Said while nobody takes the order: it goes once you pass `onOrder`. */
  sample: "This is a sample, so nothing was ordered and nobody cooks.",
  /** Before the number of the kitchen, below the last button. */
  ring: "An allergy, or another question? Ring us:",
  /** For a browser without scripts. */
  noScript: "Ordering here needs JavaScript. You can also ring us:",
};
