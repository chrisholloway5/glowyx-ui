import type {
  FreeShippingMeterGoal,
  FreeShippingMeterLabels,
  FreeShippingMeterOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<FreeShippingMeterOwnProps> = {
  value: {
    type: "number | string | null",
    description:
      "What the cart comes to, or how many items count. Pass what your rule counts. null while it isn't known.",
  },
  goal: { type: "number | string", description: "The one goal, when it is free delivery." },
  goals: {
    type: "readonly FreeShippingMeterGoal[]",
    description: "Several goals, or one of another kind, in any order.",
  },
  unit: {
    type: '"money" | "items"',
    default: '"money"',
    description: "Whether the numbers are money or a count of goods.",
  },
  variant: {
    type: '"bar" | "steps" | "text"',
    default: '"bar"',
    description:
      "A bar below the sentence, a line with a mark for each goal, or the sentence alone with an icon.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Text of 13 or 14px, and a line of 4 or 8px.",
  },
  tone: {
    type: '"brand" | "success"',
    default: '"brand"',
    description:
      "The colour on the way. Once the last goal is reached it is always that of success.",
  },
  hideReached: {
    type: "boolean",
    default: "false",
    description: "Takes it off the page once every goal is reached. It still says so aloud.",
  },
  currency: {
    type: "string",
    description: "The currency of value and goals. Default: the MoneyProvider's.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers. Default: the MoneyProvider's, else the visitor's.",
  },
  trimZeros: {
    type: "boolean",
    default: "true",
    description: "Writes €50 for 50.00, and still €8.40.",
  },
  labels: {
    type: "Partial<FreeShippingMeterLabels>",
    description: "The words, for another language. They are listed below.",
  },
};

const goal: PropDocs<FreeShippingMeterGoal> = {
  at: {
    type: "number | string",
    description: "The worth of the cart, or the number of items, from which on it is reached.",
  },
  label: {
    type: "string",
    description:
      'What there is to get, as it stands in the middle of a sentence: "free delivery", "a gift".',
  },
  icon: {
    type: "ReactNode",
    description:
      "For steps and text. Default: a van for the first goal and a gift for the rest, or a tag for items. null leaves it out.",
  },
};

const labels: PropDocs<FreeShippingMeterLabels> = {
  goal: { type: "string", default: '"free delivery"', description: "What goal is called." },
  from: {
    type: "(goal, at) => string",
    description: 'For an empty cart. Default "Free delivery from €50".',
  },
  missing: {
    type: "(missing, goal) => string",
    description: 'Default "€8.40 to free delivery", and "2 more for 3 for 2" for items.',
  },
  reached: {
    type: "(goals) => string",
    description:
      'Default "You get free delivery". It gets a list of names, and is said aloud with those just reached.',
  },
  stepMissing: {
    type: "(goal, missing) => string",
    description: 'What a screen reader reads for a step. Default "Free delivery, €8.40 to go".',
  },
  stepReached: {
    type: "(goal) => string",
    description: 'The same for one that is reached. Default "Free delivery, reached".',
  },
};

export default {
  kind: "component",
  id: "free-shipping-meter",
  title: "Free Shipping Meter",
  description: "Shows how much is missing until free delivery, a gift or a lower price.",
  category: "commerce",
  keywords: [
    "free delivery bar",
    "free shipping bar",
    "cart progress",
    "spend threshold",
    "cart goal",
    "gift with purchase",
  ],
  imports: ["FreeShippingMeter"],
  usage:
    'export function CartTop({ subtotal }: { subtotal: string }) {\n  return <FreeShippingMeter value={subtotal} goal={50} currency="EUR" />;\n}',
  examples: [
    "free-shipping-meter-basic",
    "free-shipping-meter-several",
    "free-shipping-meter-by-number",
    "free-shipping-meter-in-a-cart",
  ],
  exampleTitles: {
    "free-shipping-meter-several": "Several goals",
    "free-shipping-meter-by-number": "Three for two",
    "free-shipping-meter-in-a-cart": "At the top of a cart",
  },
  notes: [
    {
      id: "what-counts",
      title: "What counts",
      text: "It measures the amount you pass and nothing else. Whether discounts, vouchers or heavy goods count is your rule. Work it out once, use the same number at the checkout, and say the rule where people can read it.",
    },
    {
      id: "one-of-another-kind",
      title: "A goal that isn't free delivery",
      text: "`goal` is short for free delivery. For anything else pass `goals` with a `label` that fits into the sentence: “€12 to a free gift”.",
      code: '<FreeShippingMeter value={63} goals={[{ at: 75, label: "a free gift" }]} currency="EUR" />',
    },
    {
      id: "another-country",
      title: "Another country",
      text: "Change `currency`, `goal` and `value` together. A goal that is passed because the rule has changed isn't celebrated or said aloud.",
    },
    {
      id: "close-together",
      title: "Goals close together",
      text: "With `steps` every mark stands at its true place. Names that would meet go above and below the line, and where even that is too narrow a goal has its mark only. In a container under 20rem wide only the next goal has its name. Screen readers always get all of them.",
    },
  ],
  props: [
    { component: "FreeShippingMeter", rows: props },
    { component: "FreeShippingMeterGoal", rows: goal },
    { component: "FreeShippingMeterLabels", rows: labels },
  ],
  variants: {
    axes: {
      variant: ["bar", "steps", "text"],
      size: ["sm", "md"],
      tone: ["brand", "success"],
      state: ["empty cart", "on the way", "reached"],
    },
    except: [
      {
        when: { variant: ["steps"], state: ["empty cart"] },
        why: "An empty cart has no line, so it is the same sentence as with a bar.",
      },
      {
        when: { variant: ["bar"], tone: ["success"], state: ["empty cart"] },
        why: "Without a bar there is nothing to colour.",
      },
      {
        when: { tone: ["success"], state: ["reached"] },
        why: "Once reached it always has the colour of success.",
      },
    ],
  },
  accessibility:
    "The sentence is plain text, and the bar is hidden from screen readers because it says the same. When a goal is reached that is said once, politely, and so is one that is lost again. Nothing is said at first load or for the amounts in between. The steps are a list, and each says “reached” or how much is to go. A check stands beside the words when it is done, so the colour is never the only sign.",
  motion:
    "The bar moves for 300 ms. When a goal is reached a light runs along it once. With reduced motion the bar is there at once, without the light.",
  variables: [
    {
      name: "--glowyx-free-shipping-meter-height",
      default: "0.5rem",
      description: "How thick the bar is.",
      part: "meter-track",
    },
  ],
} as const satisfies Item;
