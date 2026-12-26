import type { Question } from "glowyx-ui";
import type { FoodPlan } from "./food-order-tracking-map";
import type { FoodStatus } from "./food-order-tracking-status";

export interface FoodOrdered {
  /** What people say at the counter or on the phone. */
  number: string;
  way: "delivery" | "collection";
  /** Where it goes, or where it is collected. */
  place: string;
  /** For what is collected: a link that shows the way. */
  placeHref?: string;
  lines: readonly { id: string; name: string; changes?: string; quantity: number; price: string }[];
  /** What was paid beside the dishes. */
  fees?: readonly { name: string; amount: string }[];
  total: string;
}

/** What people read, by the names of the props. */
export const text = {
  title: "Order 72 from Brindlecote",
};

/** How prices and times are written, and by whose clock. */
export const locale = "en-GB";
export const currency = "EUR";
export const timeZone = "Europe/Lisbon";

/** The sample stands still at this moment. Put `null` here, and the page goes by the clock. */
export const at: string | null = "2026-10-09T19:03:00+01:00";

export const order: FoodOrdered = {
  number: "72",
  way: "delivery",
  place: "Travessa do Moinho 4, 2nd floor, 1100-997 Lisbon",
  lines: [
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
  ],
  fees: [{ name: "Delivery", amount: "2.90" }],
  total: "38.20",
};

/** Where the order is as the page loads. Later ones come from `onRefresh`, or by this prop. */
export const status: FoodStatus = {
  stage: "cooking",
  heardAt: "2026-10-09T19:02:10+01:00",
  at: "2026-10-09T19:23:00+01:00",
  rider: {
    name: "Ravi",
    by: "Comes by bicycle",
    ring: "tel:+351210555019",
    write: "sms:+351210555019",
  },
};

/** The streets between the kitchen and the door, drawn. They are made up. `null` for none: the bar is enough. */
export const plan: FoodPlan | null = {
  streets: [
    "M-200 -104L700 -132M-200 -44L700 -72M-200 14L700 -14M-200 68L700 42M-200 122L700 104",
    "M-200 174L700 169M-200 262L700 256M-200 318L700 312M-110 -200L-100 400M-25 -200L-12 400",
    "M55 -200L77 400M142 -200L153 400M230 -200L224 400M301 -200L317 400M399 -200L378 400",
    "M480 -200L466 400M560 -200L548 400M640 -200L630 400",
  ].join(""),
  green: "M234 119L304 117L306 165L233 166ZM397 0L474 -2L472 43L395 45Z",
  water: "M-200 222C-110 206 -20 196 90 200C180 204 260 214 350 204C440 194 560 206 700 196",
  way: [
    [148, 115],
    [227, 113],
    [226, 56],
    [308, 53],
    [309, 111],
    [350, 110],
  ],
};

/** The three things that people ask while they wait. */
export const helps: readonly Question[] = [
  {
    id: "change-the-order",
    question: "Can I still change something?",
    answer:
      "Until the kitchen begins. Once it says “Cooking”, the dishes are on the stove, and we can only add a drink.",
  },
  {
    id: "wrong-address",
    question: "The address is wrong",
    answer: "Ring us at once, and we tell whoever brings it. Within Lisbon it costs nothing more.",
  },
  {
    id: "call-it-off",
    question: "I don’t want it any more",
    answer:
      "Before the kitchen begins you get everything back. After that we have cooked for you, and can’t take it back.",
  },
];

export const phone: { label: string; href: string } | null = {
  label: "+351 210 555 019",
  href: "tel:+351210555019",
};
/** Where people go on when the kitchen can't cook it. */
export const menuHref = "/menu";

export const labels = {
  /** The largest line of the page. */
  comes: (time: string) => `Here at about ${time}`,
  collect: (time: string) => `Ready at about ${time}`,
  /** The time has come, and it is on the way. */
  soon: "Any minute now",
  /** The time has gone by, and nobody has said a new one. */
  over: (time: string) => `Later than ${time}`,
  waiting: "The kitchen has your order",
  ready: "It is ready",
  door: (name: string) => `${name} is at your door`,
  lost: (name: string) => `${name} can’t find your door`,
  here: "Enjoy your meal",
  refused: "The kitchen can’t cook this today",

  /** Below it. A screen reader hears it when something has changed. */
  says: {
    waiting: "It says yes or no within a few minutes.",
    cooking: "The kitchen is cooking for you.",
    ready: "It is packed, and waits for somebody to bring it.",
    readyToCollect: (number: string) => `Say ${number} at the counter.`,
    riding: (name: string, stops: number) => {
      if (stops === 0) return `${name} is on the way to you.`;
      return `${name} is on the way, with ${stops === 1 ? "one stop" : `${stops} stops`} before yours.`;
    },
    lost: (place: string) =>
      `We have this address: ${place}. Please ring, or go down to the street.`,
    door: "Please open.",
    here: (time: string) => `It came at ${time}.`,
    collected: (time: string) => `You collected it at ${time}.`,
    refused: "Nothing was cooked.",
  },
  /** Where nobody has said who brings it. */
  someone: "Your rider",

  /** The four parts of the bar. */
  steps: "Where your order is",
  taken: "Taken",
  cooking: "Cooking",
  cooked: "Cooked",
  riding: "On the way",
  arrived: "Here",
  toCollect: "Ready",
  collected: "Collected",
  status: (status: string) =>
    ({ done: "done", current: "now", failed: "not done" })[status] ?? "not yet",

  lateTitle: "It gets later than we said",
  lateWas: (time: string) => `We had said ${time}.`,
  heard: (time: string) => `Last heard at ${time}. What stands here may have changed since.`,

  /** Whoever brings it. */
  rider: "Who brings it",
  ring: "Ring",
  ringName: (name: string) => `Ring ${name}`,
  write: "Write",
  writeName: (name: string) => `Write to ${name}`,

  /** The drawn map, for a screen reader. */
  map: "Map of the way from the kitchen to your door",
  mapAlong: (name: string, share: string) =>
    `Map of the way from the kitchen to your door. ${name} has done about ${share} of it.`,

  order: "Your order",
  goes: "It goes to",
  from: "You collect it from",
  showWay: "Show the way",
  count: (count: number) => (count === 1 ? "1 dish" : `${count} dishes`),
  line: (quantity: string, dish: string) => `${quantity} × ${dish}`,
  dishes: "Dishes",
  total: "In all",
  folded: (total: string) => `, ${total} in all`,

  help: "While you wait",
  /** Before the telephone number. */
  call: "Something else? Ring the kitchen:",

  /** Once it has come. */
  rate: "How was it?",
  food: "The food",
  way: "The way here",
  stars: (count: number) => {
    if (count === 0) return "No stars";
    return count === 1 ? "1 star" : `${count} stars`;
  },
  noStars: "Choose a star first.",
  send: "Send",
  rated: "Thank you. The kitchen reads it.",
  missing: "Something is missing",
  missingWhat: "What didn’t come?",
  noMissing: "Choose at least one dish.",
  missingSend: "Tell the kitchen",
  missed: "The kitchen knows, and rings you back.",
  offline: "That didn’t reach us. Please try again, or ring us.",
  /** Said while nobody takes the answers: it goes once you pass `onRate` and `onMissing`. */
  sample: "This is a sample, so nothing was sent.",

  toMenu: "To the menu",
  /** For a browser without scripts. */
  noScript: "Without JavaScript this page stands still. Load it again for news.",
};
