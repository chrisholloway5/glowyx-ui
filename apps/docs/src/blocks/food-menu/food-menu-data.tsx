import { type Allergen, euAllergens, SamplePicture, type WeeklyHours } from "glowyx-ui";
import type { ReactNode } from "react";
import type { MenuLine } from "./food-menu-order";

export interface MenuOption {
  id: string;
  name: string;
  /** What it adds, such as `"1.50"`. */
  price?: string;
  contains?: readonly string[];
}

export interface MenuGroup {
  id: string;
  name: string;
  /** `least: 1, most: 1` is a size: one has to be chosen. */
  least?: number;
  most?: number;
  options: readonly MenuOption[];
}

export interface MenuDish {
  id: string;
  name: string;
  description?: string;
  /** Of one. Of a dish that is weighed, what one costs about. */
  price: string;
  /** For what is weighed: what the guest reads in place of the price. */
  byWeight?: { price: string; per: string; about: string };
  picture?: ReactNode;
  /** What is in it, by the ids of the allergens, and `[]` for none. Without it nobody has said, and the menu says so. */
  contains?: readonly string[];
  /** What may have got in on the way. */
  traces?: readonly string[];
  /** The ids of the diets that it suits. */
  suits?: readonly string[];
  groups?: readonly MenuGroup[];
  soldOut?: boolean;
  /** Doesn't travel: it can be collected, and isn't delivered. */
  collectOnly?: boolean;
}

export interface MenuCourse {
  id: string;
  name: string;
  description?: string;
  /** Only at these times, by the clock of the kitchen: `{ start: "11:30", end: "14:30" }`. */
  served?: { start: string; end: string };
  dishes: readonly MenuDish[];
}

export const text = {
  title: "Brindlecote",
  description: "Flat breads from the stone, bowls, and what the boats bring in the morning.",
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

/** The sample stands still at this moment, a Friday at noon. Put `null` here, and the menu goes by the clock. */
export const at: string | null = "2026-10-09T12:40:00+01:00";

/** How the food gets to people. Both, or one of them with `null` for the other. */
export const delivery: {
  /** How long it takes. */
  time: string;
  fee: string;
  /** From this sum on it costs nothing. */
  freeFrom?: string;
  /** The least that is worth the way. */
  least?: string;
} | null = { time: "35 to 50 min", fee: "2.90", freeFrom: "40.00", least: "15.00" };
export const collection: { time: string } | null = { time: "20 min" };

export const phone: { label: string; href: string } | null = {
  label: "+351 210 555 019",
  href: "tel:+351210555019",
};

/** What has to be named on food. In another language write the list out: `[{ id: "nuts", label: "Nüsse" }, …]`. */
export const allergens: readonly Allergen[] = euAllergens;
export const diets: readonly Allergen[] = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
];

const green = ["vegetarian"];
const vegan = ["vegetarian", "vegan"];
const picture = (seed: number, label: string) => (
  <SamplePicture scene="dish" seed={seed} label={label} />
);
const size: MenuGroup = {
  id: "size",
  name: "Size",
  least: 1,
  most: 1,
  options: [
    { id: "small", name: "For one", contains: [] },
    { id: "large", name: "For two", price: "5.00", contains: [] },
  ],
};
const sauce: MenuGroup = {
  id: "sauce",
  name: "Sauce",
  least: 1,
  most: 1,
  options: [
    { id: "yoghurt", name: "Yoghurt and mint", contains: ["milk"] },
    { id: "pepper", name: "Roasted pepper", contains: [] },
    { id: "walnut", name: "Walnut and garlic", contains: ["nuts"] },
  ],
};

export const courses: readonly MenuCourse[] = [
  {
    id: "small-plates",
    name: "Small plates",
    description: "Two or three make a meal.",
    dishes: [
      {
        id: "lentil-soup",
        name: "Lentil soup",
        description: "Red lentils, cumin, a spoon of lemon oil",
        price: "6.50",
        picture: picture(3, "A bowl of lentil soup"),
        contains: ["celery"],
        suits: vegan,
      },
      {
        id: "carrots",
        name: "Carrots from the embers",
        description: "With toasted hazelnuts and honey",
        price: "7.20",
        contains: ["nuts"],
        suits: green,
      },
      {
        id: "pickles",
        name: "Pickles of the week",
        description: "Ask us what is in the jar",
        price: "4.80",
        suits: vegan,
      },
      {
        id: "croquettes",
        name: "Salt cod croquettes",
        description: "Four, with a mustard dip",
        price: "8.40",
        contains: ["fish", "gluten", "eggs", "milk", "mustard"],
        suits: [],
        soldOut: true,
      },
    ],
  },
  {
    id: "lunch",
    name: "Lunch",
    description: "One plate and a glass of water, on the table in ten minutes.",
    served: { start: "11:30", end: "14:30" },
    dishes: [
      {
        id: "plate",
        name: "Plate of the day",
        description: "Today: chickpeas with spinach and an egg",
        price: "9.80",
        contains: ["eggs", "sesame"],
        suits: green,
      },
      {
        id: "sandwich",
        name: "Sardine sandwich",
        description: "Grilled, with onions and parsley",
        price: "8.90",
        contains: ["fish", "gluten"],
        suits: [],
      },
    ],
  },
  {
    id: "breads",
    name: "Flat breads",
    description: "From the stone. Baked when you order.",
    dishes: [
      {
        id: "flat-bread",
        name: "Flat bread with herbs",
        description: "Fresh cheese, a handful of herbs, lemon",
        price: "8.50",
        picture: picture(5, "Flat bread with one slice drawn out"),
        contains: ["gluten", "milk"],
        traces: ["sesame"],
        suits: green,
        groups: [size, sauce],
      },
      {
        id: "aubergine-bread",
        name: "Flat bread with aubergine",
        description: "Tomato, garlic and thyme, without cheese",
        price: "9.20",
        contains: ["gluten"],
        traces: ["sesame"],
        suits: vegan,
        groups: [size, sauce],
      },
      {
        id: "sausage-bread",
        name: "Flat bread with sausage",
        description: "Smoked pork, fennel, a little chilli",
        price: "10.60",
        contains: ["gluten", "sulphites"],
        traces: ["sesame"],
        suits: [],
        groups: [size, sauce],
      },
    ],
  },
  {
    id: "bowls",
    name: "Bowls",
    dishes: [
      {
        id: "leaf-bowl",
        name: "Leaves and tomatoes",
        description: "What grew this week, with pumpkin seeds",
        price: "9.40",
        picture: picture(6, "Green leaves round red tomatoes"),
        contains: ["mustard"],
        suits: vegan,
      },
      {
        id: "pasta",
        name: "Filled pasta",
        description: "Ricotta and spinach, with sage butter",
        price: "12.80",
        picture: picture(1, "Filled pasta with leaves"),
        contains: ["gluten", "eggs", "milk"],
        suits: green,
      },
      {
        id: "rice",
        name: "Rice from the pan",
        description: "Mushrooms, soya and spring onions",
        price: "11.50",
        contains: ["soya"],
        suits: vegan,
      },
    ],
  },
  {
    id: "from-the-boat",
    name: "From the boat",
    description: "Sold by weight. We weigh it before it goes on the fire.",
    dishes: [
      {
        id: "sea-bream",
        name: "Whole sea bream",
        description: "Grilled, with lemon and potatoes",
        price: "16.80",
        byWeight: { price: "4.20", per: "100 g", about: "400 g" },
        picture: picture(4, "A grilled fish with slices of lemon"),
        contains: ["fish"],
        suits: [],
      },
      {
        id: "prawns",
        name: "Red prawns",
        description: "In their shells, with coarse salt",
        price: "19.50",
        byWeight: { price: "7.80", per: "100 g", about: "250 g" },
        contains: ["crustaceans"],
        suits: [],
        collectOnly: true,
      },
    ],
  },
  {
    id: "sweet",
    name: "Sweet",
    dishes: [
      {
        id: "oranges",
        name: "Oranges with cinnamon",
        description: "Cold, with a few drops of olive oil",
        price: "5.20",
        picture: picture(2, "Slices of orange laid in a ring"),
        contains: [],
        suits: vegan,
      },
      {
        id: "almond-cake",
        name: "Almond cake",
        description: "Moist, without flour",
        price: "5.80",
        contains: ["nuts", "eggs"],
        suits: green,
      },
      {
        id: "sorbet",
        name: "Lemon sorbet",
        price: "4.60",
        contains: [],
        suits: vegan,
        soldOut: true,
      },
    ],
  },
  {
    id: "drinks",
    name: "Drinks",
    dishes: [
      {
        id: "water",
        name: "Water from the spring, 0.75 l",
        price: "2.80",
        contains: [],
        suits: vegan,
      },
      { id: "lemonade", name: "Lemonade", price: "3.60", contains: [], suits: vegan },
      {
        id: "white-wine",
        name: "White wine, a glass",
        price: "4.90",
        contains: ["sulphites"],
        suits: vegan,
      },
    ],
  },
];

/** What the guest had last time, by the ids of the menu, or `null`. */
export const last: readonly MenuLine[] | null = [
  { dish: "lentil-soup", choices: {}, quantity: 2 },
  { dish: "flat-bread", choices: { size: { large: 1 }, sauce: { pepper: 1 } }, quantity: 1 },
  { dish: "sorbet", choices: {}, quantity: 2 },
];

const dishesOf = (count: number) => (count === 1 ? "1 dish" : `${count} dishes`);

export const labels = {
  /** The rows of links to the courses. */
  courses: "On the menu",
  way: "How you get it",
  delivery: "Delivery",
  collection: "Collect",
  fee: (fee: string, freeFrom?: string) =>
    freeFrom ? `Delivery ${fee}, free from ${freeFrom}` : `Delivery ${fee}`,
  least: (sum: string) => `At least ${sum}`,
  open: (until: string) => `Open until ${until}`,
  closed: (next: string) => `Closed. What you order now is made from ${next}.`,
  closedLong: "Closed for now. Please ring us.",
  search: "Search the menu",
  clearSearch: "Clear search",
  filter: "Allergens and diets",
  filterCount: (count: number) => `${count} chosen`,
  leaveOut: "Leave out",
  diets: "Diet",
  clear: "Clear",
  result: ({ all, fit, unknown }: { all: number; fit: number; unknown: number }) =>
    `${fit} of ${dishesOf(all)} ${fit === 1 ? "fits" : "fit"}.${unknown > 0 ? ` Of ${unknown} the kitchen hasn't said enough.` : ""}`,
  /** Said while something is left out: the fryer and the board are shared. */
  shared: "Everything is cooked in one kitchen. With an allergy, please ring us before you order:",
  /** Below a course: what the filter has left out, each with its reason. */
  hidden: "Left out:",
  hiddenDish: (dish: string, reason: string) => `${dish} (${reason})`,
  traces: (names: string) => `traces of ${names}`,
  unsuited: (names: string) => `not ${names}`,
  contains: (names: string) => `Contains ${names}`,
  mayContain: (names: string) => `Traces of ${names}`,
  notStated: "Allergens not stated",
  /** Of a line in the order of which some is known, and one part isn't. */
  moreUnknown: "Not stated for all of it",
  none: "None of the 14 allergens",
  nothing: (query: string) => `Nothing on the menu is called “${query}”.`,
  nothingFits: "Nothing on the menu fits. Ring us: the kitchen can often leave something out.",
  served: (start: string, end: string) => `From ${start} to ${end}`,
  notNow: (start: string, end: string) => `Only from ${start} to ${end}`,
  soldOut: "Sold out today",
  collectOnly: "Only to collect",
  from: (price: string) => `from ${price}`,
  byWeight: (price: string, per: string, about: string) => `${price} per ${per}, about ${about}`,
  /** The round button of a dish. The price belongs to its name. */
  add: (dish: string, price: string) => `Add ${dish}, ${price}`,
  addMore: (dish: string, count: number) => `Add one more ${dish}, ${count} in your order`,
  choose: (dish: string, price: string) => `Choose for ${dish}, ${price}`,
  /** The window with the sizes and sauces of a dish. */
  chooseOne: "Choose 1",
  chooseUpTo: (most: number) => `Up to ${most}`,
  ifYouLike: "If you like",
  chosen: (count: number, of: number | undefined) =>
    of === undefined ? `${count} chosen` : `${count} of ${of} chosen`,
  missing: "Please choose here",
  most: (count: number) => `${count} at most: take one away first`,
  noThanks: "None",
  plus: (price: string) => `, ${price} more`,
  addSum: (sum: string) => `Add, ${sum}`,
  close: "Close",
  /** The order. */
  order: "Your order",
  empty: "Nothing in it yet. The plus beside a dish puts it here.",
  viewOrder: (count: number, sum: string) => `View order, ${count}, ${sum}`,
  quantity: (dish: string) => `How many ${dish}`,
  more: (dish: string) => `One more ${dish}`,
  fewer: (dish: string) => `One fewer ${dish}`,
  remove: (dish: string) => `Take ${dish} out`,
  tooMany: (count: string) => `${count} at most. For more, ring us.`,
  removed: (dish: string) => `${dish} is out of your order.`,
  putBack: "Put it back",
  added: (dish: string, sum: string) => `${dish} is in your order. ${sum} in all.`,
  gone: "No longer on the menu",
  /** Behind the reason why a line can't come along. */
  notOrdered: "It isn't in the sum, and won't be ordered.",
  dishes: "Dishes",
  sum: "In all",
  about: (sum: string) => `about ${sum}`,
  free: "free",
  weighed: "What is sold by weight is weighed first, so the sum may change a little.",
  short: (sum: string) => `${sum} more until we deliver`,
  freeSoon: (sum: string) => `${sum} more, and delivery is free`,
  send: "Go on to your address",
  sendCollect: "Go on to the time",
  sending: "One moment",
  failed: "That didn't work. Your order is still here: please try again.",
  lost: "This could not be loaded. Try again.",
  /** Said while nobody takes the order: take it out once you pass `onOrder`. */
  sample: "This is a sample, so nothing was ordered.",
  /** The order of last time. */
  again: "As last time",
  repeat: "Put it in again",
  repeated: "It is in your order",
  missingNow: "Not today:",
  /** For a browser without scripts. */
  ring: "To order, ring us:",
};
