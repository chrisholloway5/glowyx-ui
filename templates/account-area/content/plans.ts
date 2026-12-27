import type { PlanPickerOption } from "glowyx-ui";
import { inside, site } from "./site";

type Plan = PlanPickerOption & {
  name: string;
  prices: { month: string; year: string };
  features: { text: string; value?: string; included?: boolean }[];
  /** How many people it is for at most. */
  most: number;
};

const { currency } = site;
const unit = "person";
const action = (name: string) => ({ label: `Choose ${name}`, href: inside.plan.href });

/**
 * What can be bought, the smallest first. The page shows these prices, and the server works out each sum with its
 * own: with a payment service they come from there, and stand here for reading alone.
 */
export const plans: readonly Plan[] = [
  {
    id: "cottage",
    name: "Cottage",
    description: "For a house or a small workshop that a few people share.",
    currency,
    unit,
    prices: { month: "0.00", year: "0.00" },
    features: [
      { text: "People", value: "up to 5" },
      { text: "Keys", value: "10" },
      { text: "Who had which key", value: "30 days back" },
      { text: "A word to whoever is late with a key", included: false },
    ],
    action: action("Cottage"),
    most: 5,
  },
  {
    id: "terrace",
    name: "Terrace",
    description: "For yards, halls and clubs where keys change hands every day.",
    currency,
    unit,
    prices: { month: "3.00", year: "30.00" },
    features: [
      { text: "Keys without a limit" },
      { text: "Who had which key", value: "a year back" },
      { text: "A word to whoever is late with a key" },
    ],
    action: action("Terrace"),
    most: 200,
  },
  {
    id: "estate",
    name: "Estate",
    description: "For whoever looks after many doors, and has to show who was where.",
    currency,
    unit,
    prices: { month: "5.50", year: "55.00" },
    features: [
      { text: "Keys without a limit" },
      { text: "Who had which key", value: "for good" },
      { text: "A word to whoever is late with a key" },
      { text: "Lists for your insurer" },
    ],
    action: action("Estate"),
    most: 200,
  },
];

export const planOf = (id: string) => plans.find((plan) => plan.id === id);

/** What somebody has once their plan has ended. */
export const freePlan = plans.find(({ prices }) => Number(prices.month) === 0);

/** More people than this need a talk. */
export const mostPeople = 200;

/** How the tax stands to all sums. */
export const tax = "20% VAT is in it.";
