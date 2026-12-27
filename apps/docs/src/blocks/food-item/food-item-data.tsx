import {
  type AddOnPickerLabels,
  type Allergen,
  type AllergenMarksLabels,
  euAllergens,
  SamplePicture,
} from "glowyx-ui";
import type { ReactNode } from "react";

export interface FoodOption {
  id: string;
  name: string;
  /** What it adds, such as `"1.50"`. */
  price?: string;
  /** What is in it, by the ids of `euAllergens`. Leave it out where nobody has said. */
  contains?: readonly string[];
  soldOut?: boolean;
}

export interface FoodGroup {
  id: string;
  name: string;
  /** So many have to be chosen. `least: 1, most: 1` is a size. */
  least?: number;
  most?: number;
  /** So many of them cost nothing, the dearest first. */
  free?: number;
  options: readonly FoodOption[];
}

export interface FoodDish {
  id: string;
  name: string;
  description: string;
  price: string;
  /** An `img` or a drawing, or `null`: a dish without one leaves no gap. */
  picture?: ReactNode;
  /** What is in it, by the ids of `euAllergens`, `[]` for none of the fourteen. Without it nobody has said, and the page says so. */
  contains?: readonly string[];
  /** What may have got in on the way. */
  traces?: readonly string[];
  groups?: readonly FoodGroup[];
  /** What the kitchen can leave out: a list of its own, as a note is overlooked when the kitchen is full. */
  leaveOut?: readonly { id: string; name: string }[];
}

/** How prices are written. */
export const locale = "en-GB";
export const currency = "EUR";

export const dish: FoodDish = {
  id: "flat-bread",
  name: "Flat bread with herbs",
  description:
    "From the stone, with fresh cheese, a handful of herbs and lemon. Baked when you order it.",
  price: "8.50",
  picture: <SamplePicture scene="dish" seed={5} label="Flat bread with one slice drawn out" />,
  contains: ["gluten", "milk"],
  traces: ["sesame"],
  groups: [
    {
      id: "size",
      name: "Size",
      least: 1,
      most: 1,
      options: [
        { id: "small", name: "For one", contains: [] },
        { id: "large", name: "For two", price: "5.00", contains: [] },
      ],
    },
    {
      id: "sauce",
      name: "Sauce",
      least: 1,
      most: 1,
      options: [
        { id: "yoghurt", name: "Yoghurt and mint", contains: ["milk"] },
        { id: "pepper", name: "Roasted pepper", contains: [] },
        { id: "walnut", name: "Walnut and garlic", contains: ["nuts"] },
        { id: "green", name: "Green chilli", contains: ["mustard"] },
      ],
    },
    {
      id: "extras",
      name: "Extras",
      most: 3,
      options: [
        { id: "egg", name: "Egg", price: "1.50", contains: ["eggs"] },
        { id: "olives", name: "Olives", price: "1.80", contains: [] },
        { id: "aubergine", name: "Grilled aubergine", price: "2.40", contains: [] },
        { id: "sheep", name: "Sheep's cheese", price: "2.90", contains: ["milk"], soldOut: true },
        { id: "seeds", name: "Toasted seeds", price: "1.20", contains: ["sesame"] },
      ],
    },
  ],
  leaveOut: [
    { id: "coriander", name: "No coriander" },
    { id: "onion", name: "No onion" },
    { id: "cheese", name: "No cheese" },
  ],
};

/** The way back to all dishes, or `null`. */
export const menu: { label: string; href: string } | null = {
  label: "The whole menu",
  href: "#menu",
};

/** The telephone of the kitchen, for an allergy and for everybody whose browser can't send an order. `null` for none. */
export const phone: { label: string; href: string } | null = {
  label: "+351 210 555 019",
  href: "tel:+351210555019",
};

/** The rules of the groups, and what is said when one isn't met. */
const choices: AddOnPickerLabels = {
  rule: ({ min, max }) => {
    if (min > 0) return max === min ? `Choose ${min}` : `Choose at least ${min}`;
    return max === undefined || max === 1 ? "If you like" : `Up to ${max}`;
  },
  chosen: ({ count, of }) => (of === undefined ? `${count} chosen` : `${count} of ${of} chosen`),
  limit: (max) => `${max} at most: take one away first`,
  optionLimit: (max) => `${max} of this at most`,
  missing: ({ missing, count }) => `Choose ${missing}${count > 0 ? " more" : ""} here`,
  tooMany: (count) => `Take ${count} away`,
  includedRule: ({ included }) => (included === 1 ? "One is free" : `${included} are free`),
  included: "Free",
  someIncluded: (count) => `${count} free`,
  none: "None",
  plus: (price) => `, ${price} more`,
  minus: (price) => `, ${price} less`,
};

/** What has to be named on food. In another language write the list out: `[{ id: "nuts", label: "Nüsse" }, …]`. */
export const allergens: readonly Allergen[] = euAllergens;

/** The list of what is in the dish. */
const marks: AllergenMarksLabels = {
  name: "Allergens",
  traces: (label) => `Traces of ${label.toLowerCase()}`,
  unsuited: (label) => `Not ${label.toLowerCase()}`,
  avoided: "you leave this out",
  unknown: "Allergens not stated",
  unknownDiet: "Diet not stated",
  none: (count) => `None of the ${count} allergens`,
};

export const labels = {
  choices,
  marks,
  /** Before the price of a dish whose sizes or extras cost more. */
  from: (price: string) => `from ${price}`,
  /** The list of what the kitchen leaves out. */
  leaveOut: "Leave out",
  soldOut: "Sold out today",
  /** Below the name of an extra that has one of the fourteen allergens in it. */
  contains: (names: string) => `Contains ${names}`,
  /** The heading of what is in the dish as it is chosen now. */
  allergens: "In it as you have chosen it",
  /** Below them, where nobody has said what is in one part of it. */
  moreUnknown: "Not stated for all of it, so there may be more.",
  note: "A note to the kitchen",
  /** Stands below the note, and the telephone behind it. */
  allergy: "With an allergy, please ring: a note can be overlooked.",
  noteLong: (count: number) => `Take ${count} ${count === 1 ? "character" : "characters"} out.`,
  noteLeft: (left: number) =>
    left < 0 ? `${-left} too many` : `${left} ${left === 1 ? "character" : "characters"} left`,
  noteMost: (max: number) => `Up to ${max} characters`,
  quantity: "How many",
  fewer: "One fewer",
  more: "One more",
  remove: "Take it out of the order",
  /** The button, with the whole sum. */
  add: (sum: string) => `Add, ${sum}`,
  /** The same for a line of the order that somebody changes. */
  save: (sum: string) => `Change, ${sum}`,
  /** Read out a moment after a choice. */
  sum: (sum: string) => `${sum} in all`,
  adding: "Adding",
  added: (count: number, name: string) => `${count} × ${name} is in your order.`,
  /** Said as well while nobody takes the dish: take it out once you pass `onAdd`. */
  sample: "This is a sample, so nobody will bake it.",
  failed: "That didn't work. Your choices are still here: please try again.",
  /** For a browser without scripts. */
  ring: "To order this, ring us:",
  close: "Close",
};
