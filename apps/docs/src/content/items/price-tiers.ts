import type { PriceTiersOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<PriceTiersOwnProps> = {
  tiers: {
    type: "readonly PriceTier[]",
    description:
      "The steps, in any order: { upTo, unitAmount, flatAmount?, label? }. upTo is the last quantity a step holds, null for the last one. A unitAmount of null says Ask us. flatAmount is charged once, and label is a few words more.",
  },
  quantity: {
    type: "number",
    description: "How many are wanted: marks the step, and shows the total.",
  },
  onQuantityChange: {
    type: "(quantity: number) => void",
    description:
      "Makes the steps pressable. Called with the lowest quantity of the one that is chosen.",
  },
  mode: {
    type: '"volume" | "graduated"',
    default: '"volume"',
    description:
      "With volume the price of the step that is reached holds for all, with graduated each step's price for those within it.",
  },
  min: {
    type: "number",
    default: "1",
    description:
      "The least that can be ordered. By volume the first step begins there. Graduated steps count from the first piece all the same.",
  },
  basePrice: {
    type: "number | string",
    description: "What a saving is reckoned from. Default: the price of the first step.",
  },
  showSaving: {
    type: '"percent" | "amount" | "none"',
    default: '"percent"',
    description: "What each step saves on one piece. Per cents are rounded down.",
  },
  hint: {
    type: "boolean",
    default: "true",
    description: "Says when a few more bring the next price, or cost less in all.",
  },
  unit: {
    type: "(quantity: number, written: string) => string",
    description:
      "Writes a quantity with its unit, such as 12 boxes. written is the number in the visitor's language.",
  },
  variant: {
    type: '"table" | "chips" | "cards"',
    default: '"table"',
    description: "A table, small frames in a row, or cards of one size.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "Rows of 32 or 40px, and the text." },
  currency: {
    type: "string",
    description: 'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s. One is needed.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of prices and numbers. Default: the visitor's.",
  },
  labels: {
    type: "Partial<PriceTiersLabels>",
    description:
      "The words: name, quantity, price, saving, ask, current, volume and graduated are texts; range, orMore, each, save, flat, total, below, hint and cheaper take the written numbers.",
  },
};

export default {
  kind: "component",
  id: "price-tiers",
  title: "Price Tiers",
  description: "Shows how the price falls with the number, and which step you are on.",
  category: "commerce",
  keywords: [
    "volume pricing",
    "bulk discount",
    "quantity breaks",
    "tiered pricing",
    "wholesale prices",
    "graduated pricing",
    "price table",
  ],
  imports: ["PriceTiers"],
  size: {
    limit: 4300,
    why: "Three looks, each to read and to press, with two ways to reckon the total and the hints that go with them.",
  },
  usage:
    'export function MugPrices() {\n  return (\n    <PriceTiers\n      currency="EUR"\n      tiers={[\n        { upTo: 9, unitAmount: 12 },\n        { upTo: 49, unitAmount: 10.5 },\n        { upTo: null, unitAmount: 9 },\n      ]}\n    />\n  );\n}',
  examples: [
    "price-tiers-basic",
    "price-tiers-with-a-stepper",
    "price-tiers-graduated",
    "price-tiers-tiny-prices",
  ],
  exampleTitles: {
    "price-tiers-with-a-stepper": "The step follows the number",
    "price-tiers-graduated": "Graduated, and how the total is made up",
    "price-tiers-tiny-prices": "Fractions of a cent",
  },
  notes: [
    {
      id: "modes",
      title: "Volume or graduated",
      text: "The same steps can mean two bills. With €10 up to 10 pieces and €9 above, 11 pieces are €99 by volume, and €109 graduated. A line under the prices says which one holds. Set `mode` to what your server charges.",
    },
    {
      id: "less-in-all",
      title: "When more costs less",
      text: "By volume, 50 at €8 are cheaper than 48 at €9. The component says so as soon as it is true, since people would like to know. `hint={false}` takes this line away, and the one on the next price too.",
    },
    {
      id: "pressing",
      title: "Pressing a step",
      text: "`onQuantityChange` gets the lowest number of the step. The step the quantity is in already does nothing when it is pressed, so nobody loses the 37 they typed. Give the same state to a `QuantityStepper`, and both follow each other.",
    },
  ],
  props: [
    {
      component: "PriceTiers",
      rows: props,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around it, aria-label and aria-labelledby to the prices. The quantity itself is chosen with a",
        label: "Quantity Stepper",
        href: "/docs/components/quantity-stepper/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["table", "chips", "cards"],
      size: ["sm", "md"],
      mode: ["volume", "graduated"],
      state: ["read only", "can be pressed", "below the first step"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "When steps can be pressed: to the one the quantity is in." },
    { keys: "Arrow keys", action: "Choose the next step, and set its lowest quantity." },
  ],
  accessibility:
    "A table with the heads Quantity, Price each and You save, or a list. The step a quantity is in ends with the hidden words applies to your quantity, and has a line at its start or a border besides the fill. Steps that can be pressed are a radio group, each read as 11 to 49, €9.00 each, Save 10%. The hint is said once the quantity has rested for a second.",
  motion: "The border and the fill of a step change over 150 ms, and at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-price-tiers-gap",
      default: "0.5rem",
      description: "The space between two steps.",
      part: "price-tiers-steps",
    },
  ],
} as const satisfies Item;
