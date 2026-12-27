import type { HoursSpan, PlainDate, WeeklyHours } from "glowyx-ui";

/**
 * The house in one file: when it is open, its tables, what the kitchen needs, and the card. Every page takes it
 * from here. What can be booked and ordered follows from it, so a holiday in this file closes the book too.
 */

/* ---------------------------------------------------------------- When it is open */

/** Each year on the same day: "12-25". No spans: closed. A span that ends earlier than it starts ends after midnight. */
const everyYear: readonly { day: string; spans: readonly HoursSpan[]; label: string }[] = [
  { day: "12-24", spans: [{ start: "12:00", end: "15:00" }], label: "Christmas Eve" },
  { day: "12-25", spans: [], label: "Christmas Day" },
  { day: "12-26", spans: [], label: "Boxing Day" },
  { day: "12-31", spans: [{ start: "17:30", end: "01:00" }], label: "New Year's Eve" },
  { day: "01-01", spans: [], label: "New Year's Day" },
];

/** Once: a holiday that moves, a wedding, a new floor. `{ date: "2027-03-26", spans: [], label: "Good Friday" }` */
const once: NonNullable<WeeklyHours["overrides"]> = [];

const thisYear = new Date().getFullYear();
const evening: HoursSpan = { start: "17:30", end: "23:00" };
const lunch: HoursSpan = { start: "12:00", end: "15:00" };

export const hours: WeeklyHours = {
  /** The clock on the wall of the house. Whoever looks from abroad sees its times, and that they are not theirs. */
  timeZone: "Europe/London",
  /** From 0, which is Sunday. A day that isn't here is closed. */
  week: {
    3: [evening],
    4: [evening],
    5: [lunch, evening],
    6: [lunch, evening],
    0: [{ start: "12:00", end: "17:00" }],
  },
  overrides: [
    // Last year's too: a page that was made in December is still read in January.
    ...[thisYear - 1, thisYear, thisYear + 1].flatMap((year) =>
      everyYear.map(({ day, ...rest }) => ({ date: `${year}-${day}` as PlainDate, ...rest })),
    ),
    ...once,
  ],
};

/* ---------------------------------------------------------------- Its tables */

export const tables = {
  /** How many chairs a table has, and how many such tables there are. */
  sizes: [
    { chairs: 2, count: 5 },
    { chairs: 4, count: 3 },
    { chairs: 8, count: 1 },
  ],
  /** So many minutes a table is yours. */
  stay: 120,
  /** Guests can come every so many minutes. */
  every: 30,
  /** So many minutes ahead at the latest. */
  notice: 60,
  /** So many days ahead at the most. */
  ahead: 60,
  /** More people than that call the house. */
  most: 8,
};

export const chairs = tables.sizes.reduce((sum, { chairs, count }) => sum + chairs * count, 0);

/* ---------------------------------------------------------------- To take home */

export const kitchen = {
  /** From the order until it is ready, in minutes. */
  cooking: 35,
  /** On top of that until it is at a door. */
  driving: 20,
  /** One can choose among times that are so many minutes apart. */
  every: 15,
  /** So many of one dish at the most in an order. More than that call the house. */
  most: 20,
  delivery: {
    price: 3.5,
    /** From this sum on it costs nothing. */
    freeFrom: 45,
    /** The least that is worth the way. */
    least: 15,
    /** How the postcodes begin that we drive to. */
    postcodes: ["QX1", "QX2"],
  },
  /** To choose from, in per cent. */
  tips: [0, 5, 10, 15],
};

/* ---------------------------------------------------------------- The card */

/** How prices are written. Another currency goes here, and nowhere else. */
export const money = { currency: "GBP", locale: "en-GB" };

/** What the kitchen says of every dish: the fourteen that have to be named in Britain and the EU. */
export type Allergen =
  | "celery"
  | "crustaceans"
  | "eggs"
  | "fish"
  | "gluten"
  | "lupin"
  | "milk"
  | "molluscs"
  | "mustard"
  | "nuts"
  | "peanuts"
  | "sesame"
  | "soya"
  | "sulphites";

/** What a dish can be good for. A vegan one is vegetarian too. */
export const diets = [
  { id: "vegetarian", label: "Vegetarian" },
  { id: "vegan", label: "Vegan" },
];

export interface Option {
  id: string;
  name: string;
  /** On top of the price of the dish. Below 0 it is cheaper. */
  price?: number;
  contains?: readonly Allergen[];
}

/** What somebody can choose with a dish that goes home. `least: 1, most: 1` is a size, which has to be chosen. */
export interface Choice {
  id: string;
  name: string;
  least?: number;
  most?: number;
  options: readonly Option[];
}

export interface Dish {
  id: string;
  name: string;
  /** What is on the plate, in one line. */
  about: string;
  price: number;
  /** All that is in it, and `[]` where none of the fourteen are. */
  contains: readonly Allergen[];
  /** What may have got in on the way. */
  traces?: readonly Allergen[];
  diet?: "vegetarian" | "vegan";
  /** Goes home well, with these choices. Without it the dish is only had at the table. */
  home?: readonly Choice[];
}

export interface Course {
  id: string;
  name: string;
  /** A sentence below the name. */
  about?: string;
  dishes: readonly Dish[];
}

const sauces: Choice = {
  id: "sauce",
  name: "A pot of something",
  most: 3,
  options: [
    { id: "green", name: "Green sauce", price: 1.5, contains: ["mustard", "fish"] },
    { id: "lemon", name: "Burnt lemon mayonnaise", price: 1.5, contains: ["eggs", "mustard"] },
    { id: "pickle", name: "Pickled walnuts", price: 2, contains: ["nuts", "sulphites"] },
  ],
};

export const card: readonly Course[] = [
  {
    id: "first",
    name: "To begin",
    dishes: [
      {
        id: "bread",
        name: "Bread from the hearth",
        about: "Two days old in the dough, an hour out of the fire, with smoked butter",
        price: 4.5,
        contains: ["gluten", "milk"],
        diet: "vegetarian",
        home: [
          {
            id: "size",
            name: "How much",
            least: 1,
            most: 1,
            options: [
              { id: "half", name: "Half a loaf" },
              { id: "whole", name: "A whole loaf", price: 4 },
            ],
          },
        ],
      },
      {
        id: "eggs",
        name: "Pickled quail's eggs",
        about: "Five of them, with celery salt",
        price: 4,
        contains: ["eggs", "celery", "sulphites"],
        diet: "vegetarian",
      },
      {
        id: "beetroot",
        name: "Beetroot baked in salt",
        about: "Fresh curd, hazelnuts, its own leaves",
        price: 8.5,
        contains: ["milk", "nuts"],
        diet: "vegetarian",
        home: [],
      },
      {
        id: "trout",
        name: "Smoked trout",
        about: "Cucumber, buttermilk, horseradish grated at the table",
        price: 9.5,
        contains: ["fish", "milk"],
      },
      {
        id: "broth",
        name: "Onion broth",
        about: "Barley, lovage, a spoon of cider vinegar",
        price: 7.5,
        contains: ["gluten", "celery", "sulphites"],
        diet: "vegan",
        home: [
          {
            id: "size",
            name: "How much",
            least: 1,
            most: 1,
            options: [
              { id: "bowl", name: "A bowl" },
              { id: "litre", name: "A litre, for three", price: 11 },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "fire",
    name: "From the fire",
    about: "Oak and old apple wood. It is lit at ten and burns until the last plate.",
    dishes: [
      {
        id: "chicken",
        name: "Chicken on the string",
        about: "Turned before the fire for an hour and a half, thyme, burnt lemon",
        price: 19,
        contains: [],
        home: [
          {
            id: "size",
            name: "How much",
            least: 1,
            most: 1,
            options: [
              { id: "half", name: "Half a bird" },
              { id: "whole", name: "The whole bird", price: 16 },
            ],
          },
          sauces,
        ],
      },
      {
        id: "lamb",
        name: "Shoulder of lamb, for two",
        about: "In the embers since the morning, mint and vinegar",
        price: 42,
        contains: ["sulphites"],
        home: [sauces],
      },
      {
        id: "hake",
        name: "Hake and mussels",
        about: "Leeks, dry cider, the pan put on the table",
        price: 22.5,
        contains: ["fish", "molluscs", "milk", "sulphites"],
      },
      {
        id: "pumpkin",
        name: "Pumpkin roasted in its skin",
        about: "Sage, brown butter, a hard sheep's cheese",
        price: 16.5,
        contains: ["milk"],
        diet: "vegetarian",
        home: [
          {
            id: "way",
            name: "If you like",
            most: 2,
            options: [
              { id: "cheese", name: "More of the cheese", price: 2, contains: ["milk"] },
              { id: "seeds", name: "Its seeds, toasted with chilli", price: 1.2 },
            ],
          },
        ],
      },
      {
        id: "mushrooms",
        name: "Flat mushrooms on toast",
        about: "Tarragon, cream, an egg fried in the ashes' heat",
        price: 14.5,
        contains: ["gluten", "eggs", "milk"],
        diet: "vegetarian",
      },
    ],
  },
  {
    id: "side",
    name: "On the side",
    dishes: [
      {
        id: "potatoes",
        name: "Potatoes in dripping",
        about: "Crushed, salted, crisp all round",
        price: 5.5,
        contains: [],
        traces: ["celery"],
        home: [
          {
            id: "size",
            name: "How much",
            least: 1,
            most: 1,
            options: [
              { id: "one", name: "For one" },
              { id: "two", name: "For two", price: 4 },
            ],
          },
          sauces,
        ],
      },
      {
        id: "greens",
        name: "Greens and garlic",
        about: "Whatever stood in the field this morning",
        price: 5,
        contains: [],
        diet: "vegan",
        home: [],
      },
      {
        id: "leaves",
        name: "Bitter leaves",
        about: "Mustard dressing, a few herbs",
        price: 5,
        contains: ["mustard", "sulphites"],
        diet: "vegan",
        home: [],
      },
    ],
  },
  {
    id: "after",
    name: "Afterwards",
    dishes: [
      {
        id: "tart",
        name: "Sloe and almond tart",
        about: "Thick cream",
        price: 8,
        contains: ["gluten", "eggs", "milk", "nuts"],
        diet: "vegetarian",
        home: [
          {
            id: "size",
            name: "How much",
            least: 1,
            most: 1,
            options: [
              { id: "slice", name: "A slice" },
              { id: "whole", name: "The whole tart, for eight", price: 38 },
            ],
          },
        ],
      },
      {
        id: "quince",
        name: "Baked quince",
        about: "Honey, sheep's yoghurt, a leaf of bay",
        price: 7.5,
        contains: ["milk"],
        diet: "vegetarian",
        home: [],
      },
      {
        id: "pudding",
        name: "Steamed ginger pudding",
        about: "For whoever has walked here",
        price: 8,
        contains: ["gluten", "eggs", "milk"],
        diet: "vegetarian",
      },
      {
        id: "cheese",
        name: "Three cheeses",
        about: "Oat biscuits, an apple cut at the table",
        price: 11,
        contains: ["milk", "gluten"],
        diet: "vegetarian",
      },
    ],
  },
  {
    id: "glass",
    name: "In the glass",
    dishes: [
      {
        id: "gin",
        name: "Our own sloe gin",
        about: "Picked after the first frost, two winters in the cellar, 4 cl",
        price: 6.5,
        contains: [],
        diet: "vegan",
      },
      {
        id: "wine",
        name: "Red or white of the house",
        about: "A glass from the barrel, 175 ml",
        price: 6,
        contains: ["sulphites"],
        diet: "vegan",
      },
      {
        id: "cider",
        name: "Dry cider",
        about: "A pint, still, from the orchard behind the mill",
        price: 5.5,
        contains: ["sulphites"],
        diet: "vegan",
      },
      {
        id: "juice",
        name: "Apple and lovage",
        about: "Pressed in the morning, with no spirit in it",
        price: 4,
        contains: [],
        diet: "vegan",
        home: [],
      },
    ],
  },
];

export const dishes: readonly Dish[] = card.flatMap((course) => course.dishes);

/** What the allergen filter and the marks of a dish are given. */
export const factsOf = ({ contains, traces, diet }: Dish) => ({
  contains,
  traces: traces ?? [],
  suits: diet === "vegan" ? ["vegan", "vegetarian"] : diet ? [diet] : [],
});
