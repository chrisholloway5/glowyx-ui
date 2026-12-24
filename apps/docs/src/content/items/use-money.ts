import type { MoneySettings, UseMoneyReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const settings: PropDocs<MoneySettings> = {
  currency: {
    type: "string",
    description:
      'An ISO 4217 code such as "EUR": the currency the amounts are in. Nothing is converted.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language prices are written in. Without it, en-US until the page is hydrated and the visitor's own after that.",
  },
  tax: {
    type: '"included" | "excluded" | null',
    description:
      "Whether tax is in the prices, for the pieces that say so. null takes back what an outer provider says.",
  },
  trimZeros: {
    type: "boolean",
    default: "false",
    description: "Writes €20 for 20.00, and still €19.50.",
  },
};

const rows: PropDocs<UseMoneyReturn> = {
  format: {
    type: "(amount: number | string, options?: Partial<FormatMoneyOptions>) => string",
    description: "Writes an amount, or an empty text when it isn't one.",
  },
  formatRange: {
    type: "(low: number | string, high: number | string, options?: Partial<FormatMoneyOptions>) => string",
    description:
      "Writes a range such as €20.00 – €35.00, or one price when both ends look the same.",
  },
  currency: { type: "string | undefined", description: "The currency, when one is known." },
  locale: { type: "Intl.LocalesArgument", description: "What to hand to Intl yourself." },
  tax: { type: '"included" | "excluded" | null', description: "What the prices say about tax." },
};

export default {
  kind: "hook",
  id: "use-money",
  title: "useMoney",
  description: "Sets currency, locale and tax wording once for every price below it.",
  category: "hooks",
  keywords: ["currency", "price format", "MoneyProvider", "locale", "VAT", "shop", "Intl"],
  imports: ["MoneyProvider", "useMoney"],
  usage:
    'function Total({ amount }: { amount: string }) {\n  const { format } = useMoney();\n  return <strong>{format(amount)}</strong>;\n}\n\nexport function Basket() {\n  return (\n    <MoneyProvider currency="EUR" locale="de-DE">\n      <Total amount="119.00" />\n    </MoneyProvider>\n  );\n}',
  clientUsage: true,
  examples: ["use-money-one-currency", "use-money-two-currencies"],
  exampleTitles: {
    "use-money-one-currency": "One currency for a page",
    "use-money-two-currencies": "A seller with a currency of their own",
  },
  notes: [
    {
      id: "provider",
      title: "The provider",
      text: "Put `MoneyProvider` around your app, a page or a card. It takes `currency`, `locale`, `tax` and `trimZeros`, and draws no element. One inside another changes only what it names, and what you pass to `useMoney` comes before both.",
      code: 'const { format } = useMoney({ currency: "USD" });',
    },
    {
      id: "locale",
      title: "Pass the locale",
      text: "Without `locale`, the server and the first paint write American English, and the visitor's own language follows. A price that changes its commas looks like a price that has changed, so a shop should pass the language of its page.",
    },
    {
      id: "currency",
      title: "No currency is guessed",
      text: "A visitor from Zurich may well pay in euros, so the language says nothing about the currency. When none is known, `format` throws an error in development and writes the bare number in production. It converts nothing either: an amount is in the currency you name.",
    },
    {
      id: "ranges",
      title: "Ranges from right to left",
      text: "Put what `formatRange` gives in a `<bdi>`. On an Arabic or Hebrew page that writes its prices in English, the browser would otherwise show the higher end first.",
      code: "<bdi>{formatRange(18, 42)}</bdi>",
    },
    {
      id: "sums",
      title: "Sums without a lost cent",
      text: "Add up with `sumMoney`, `multiplyMoney`, `splitMoney`, `percentOff` and `taxIn`, since 1.1 * 3 is 3.3000000000000003. `fromMinor` reads the whole cents of a payment provider. All of them work on a server too, as does `formatMoney`.",
      code: 'sumMoney(["19.90", "4.90"], "EUR"); // "24.80"\nsplitMoney("100.00", 3, "EUR"); // ["33.34", "33.33", "33.33"]\nfromMinor(1999, "EUR"); // "19.99"',
    },
  ],
  signature: "useMoney(overrides?: MoneySettings, component?: string): UseMoneyReturn",
  parameters: {
    "overrides.currency": settings.currency,
    "overrides.locale": settings.locale,
    "overrides.tax": settings.tax,
    "overrides.trimZeros": settings.trimZeros,
    component: {
      type: "string",
      default: '"useMoney"',
      description: "The name of your component, for the message when no currency is known.",
    },
  },
  returns: {
    type: "UseMoneyReturn",
    description: "The settings that hold here, and functions that write prices by them.",
    rows,
  },
} as const satisfies Item;
