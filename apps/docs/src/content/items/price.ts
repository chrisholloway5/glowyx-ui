import type {
  PriceGroupOwnProps,
  PriceLowestOwnProps,
  PriceNoteOwnProps,
  PriceOwnProps,
  PriceSavingOwnProps,
  PriceUnitOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const settings = {
  currency: {
    type: "string",
    description:
      'An ISO 4217 code such as "EUR". Default: the MoneyProvider\'s. Without either it throws in development.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language prices are written in. Default: the MoneyProvider's, else the visitor's.",
  },
  trimZeros: {
    type: "boolean",
    default: "false",
    description: "Writes €20 for 20.00, and still €19.50. Default: the MoneyProvider's.",
  },
} satisfies Record<string, PropRow>;

const amount = "number | string | null";

const priceProps: PropDocs<PriceOwnProps> = {
  value: {
    type: amount,
    description:
      'The price, as a number or as text with a point: 19.99 or "19.99". null, undefined, NaN and text that is no number draw nothing.',
  },
  was: {
    type: amount,
    description: "The price before. It is shown only when it is higher than value.",
  },
  to: {
    type: amount,
    description: "The upper end of a range. When it equals value, one price is shown.",
  },
  from: {
    type: "boolean",
    default: "false",
    description:
      "Says that this is the lowest of several: From €20.00. Pass to as well, and it says nothing when all cost the same.",
  },
  period: {
    type: "string",
    description: 'What the price is for, in one word: "month" shows €12.00/month.',
  },
  free: {
    type: "string | false",
    default: '"Free"',
    description: "What is shown for 0, but not after From. false shows €0.00.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Text of 14, 16 or 28px.",
  },
  tone: {
    type: '"default" | "sale" | "muted"',
    default: '"default"',
    description: "The colour. A reduced price isn't coloured by itself: sale does it.",
  },
  ...settings,
  labels: {
    type: "Partial<PriceLabels>",
    description:
      "The words, as functions of the written price: now, was, from, and perShort (seen) and per (read) for the period.",
  },
};

const groupProps: PropDocs<PriceGroupOwnProps> = {
  layout: {
    type: '"inline" | "stacked"',
    default: '"inline"',
    description:
      "stacked puts the unit price, the lowest price and the notes on lines of their own below the price.",
  },
};

const savingProps: PropDocs<PriceSavingOwnProps> = {
  now: { type: amount, description: "The price now." },
  was: {
    type: amount,
    description: "What the saving is reckoned from. It draws nothing when this isn't higher.",
  },
  as: {
    type: '"percent" | "amount"',
    default: '"percent"',
    description: "Save 20% or Save €5.00. Per cents are rounded down.",
  },
  label: {
    type: "(saving: string) => string",
    default: '"Save 20%"',
    description: "The words around the saving.",
  },
  ...settings,
};

const unitProps: PropDocs<PriceUnitOwnProps> = {
  value: {
    type: amount,
    description: "What per units cost. It isn't worked out from another price.",
  },
  per: { type: "number", default: "1", description: "How many units value is for." },
  unit: {
    type: "string",
    description:
      'A unit by its name in Intl, such as "gram" or "liter". Another word is written as it is.',
  },
  labels: {
    type: "Partial<PriceUnitLabels>",
    description:
      "perShort is what is seen, €2.76/100 g, and per what is read, €2.76 per 100 grams.",
  },
  ...settings,
};

const lowestProps: PropDocs<PriceLowestOwnProps> = {
  value: { type: amount, description: "The lowest price of the days before the reduction." },
  days: { type: "number", default: "30", description: "How many days it is of." },
  label: {
    type: "(price: string, days: number) => string",
    default: '"Lowest price in the last 30 days: €18.00"',
    description: "The sentence.",
  },
  ...settings,
};

const noteProps: PropDocs<PriceNoteOwnProps> = {
  children: {
    type: "ReactNode",
    description:
      "Words such as plus delivery. Without any it says what the MoneyProvider says of the tax, or nothing.",
  },
  labels: {
    type: "Partial<PriceNoteLabels>",
    description: 'The words for the tax: included, "incl. tax", and excluded, "excl. tax".',
  },
};

export default {
  kind: "component",
  id: "price",
  title: "Price",
  description: "A price in any currency: on sale, from, a range, per month or per kilogram.",
  category: "commerce",
  keywords: [
    "sale price",
    "discount",
    "currency",
    "money",
    "unit price",
    "price range",
    "compare at price",
  ],
  imports: ["Price"],
  usage:
    'export function ProductPrice() {\n  return <Price value="39.00" was="52.00" currency="EUR" locale="en-IE" />;\n}',
  examples: [
    "price-basic",
    "price-sale",
    "price-range",
    "price-unit-price",
    "price-locales",
    "price-tax",
  ],
  exampleTitles: {
    "price-range": "Ranges and from",
    "price-unit-price": "Per 100 g and per litre",
    "price-locales": "Currencies and languages",
    "price-tax": "With and without tax",
  },
  notes: [
    {
      id: "provider",
      title: "Currency and language once",
      text: "Put a `MoneyProvider` around the shop, and no price needs `currency` or `locale` of its own. Pass a `locale` there: without one the first paint is in American English, and a price that then changes its commas looks like a new price. Nothing is converted.",
      code: '<MoneyProvider currency="EUR" locale="de-DE">\n  <Price value="1249.00" />\n</MoneyProvider>',
    },
    {
      id: "former-price",
      title: "A former price that isn't higher",
      text: "Shop systems often send a former price that is equal, lower or 0. It is left out then, so you can pass `was` as it comes. `PriceSaving` does the same.",
    },
    {
      id: "reduction",
      title: "Reductions in the EU",
      text: "Beside a reduction, shops in the EU have to name the lowest price of the last 30 days, and to reckon a percentage from it. Give `PriceLowest` that price, and `PriceSaving` the same one as `was`. The components can't know it: your shop keeps the history.",
      code: '<PriceSaving now="39.00" was="45.00" />\n<PriceLowest value="45.00" />',
    },
    {
      id: "one-price",
      title: "From, when there is only one price",
      text: "Pass the dearest variant as `to` beside `from`. Where all variants cost the same, the word From is left out.",
      code: "<Price value={cheapest} to={dearest} from />",
    },
  ],
  props: [
    { component: "Price", rows: priceProps, inherits: renderNote("span") },
    { component: "PriceGroup", rows: groupProps, inherits: renderNote("div") },
    { component: "PriceSaving", rows: savingProps, inherits: renderNote("span") },
    { component: "PriceUnit", rows: unitProps, inherits: renderNote("span") },
    { component: "PriceLowest", rows: lowestProps, inherits: renderNote("span") },
    { component: "PriceNote", rows: noteProps, inherits: renderNote("span") },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      tone: ["default", "sale", "muted"],
      layout: ["inline", "stacked"],
      state: ["regular", "reduced", "range", "from", "per month", "free"],
    },
    except: [
      {
        when: { tone: ["sale"], state: ["regular", "range", "from", "per month", "free"] },
        why: "The colour of a sale without a former price promises what isn't there.",
      },
    ],
  },
  accessibility:
    'Most screen readers don\'t say that text is struck through. So a reduced price is read as "Now €39.00", and the former one, an `s` element, as "Was €52.00". Without a reduction neither word is there. "/month" and "/100 g" are read as "per month" and "per 100 grams". A saving is words, not only a colour. Nothing is announced when a price changes: whoever changes it says so.',
} as const satisfies Item;
