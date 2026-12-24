import type { CurrencyInputOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const currencyInputProps: PropDocs<CurrencyInputOwnProps> = {
  value: {
    type: "string | null",
    description:
      'The amount as "1234.50", with a point in every language, or null, when you control it. One with more digits than the currency has is shown and sent rounded.',
  },
  defaultValue: {
    type: "string | null",
    default: "null",
    description: "The amount at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string | null, details: { minor: bigint | null }) => void",
    description:
      "Runs when the amount changes, already rounded. minor is the same in whole cents, or in what the currency has instead: null without an amount, and for one that fractionDigits makes finer than a cent.",
  },
  currency: {
    type: "string",
    description:
      'An ISO 4217 code such as "EUR", when you control it or there is only one. Default: that of a MoneyProvider around it.',
  },
  defaultCurrency: {
    type: "string",
    description:
      "The currency at the start where people can choose one. Default: the first of currencies.",
  },
  onCurrencyChange: {
    type: "(currency: CurrencyCode) => void",
    description:
      "Runs when somebody chooses another currency. The amount stays, with that currency's digits.",
  },
  currencies: {
    type: "CurrencyCode[]",
    description:
      "The currencies to choose from. With two or more, a button with the code stands in place of the sign.",
  },
  first: { type: "CurrencyCode[]", description: "The likely ones, on top of the list." },
  currencyName: {
    type: "string",
    description: "The name of the currency in the form's data. Without it only the amount is sent.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language the amount is written and read in. Default: that of a MoneyProvider around it, or the visitor's.",
  },
  min: {
    type: "string",
    description:
      'The least that is right, such as "0.50". It is checked, and nobody is stopped while typing.',
  },
  max: { type: "string", description: "The most that is right." },
  allowNegative: {
    type: "boolean",
    default: "false",
    description: "Whether an amount below zero is right.",
  },
  fractionDigits: {
    type: "number",
    description:
      "How many digits stand after the point. Default: those of the currency, 2 for EUR and 0 for JPY.",
  },
  sign: {
    type: '"symbol" | "code" | "none"',
    default: '"symbol"',
    description:
      "How the currency is shown, on the side where the language puts it: €, EUR or not at all.",
  },
  align: {
    type: '"start" | "end"',
    default: '"start"',
    description: 'Where the amount stands. Use "end" for amounts below each other.',
  },
  names: {
    type: "Record<CurrencyCode, string>",
    description: "Names of currencies in place of the browser's, by code.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "{ currency, search, results, suggested, empty, rounded, problem }",
    description:
      'The words, for another language. currency gets the name and the code and gives "Currency, Euro EUR"; rounded gets the amount; problem gets "unreadable", "negative", "min" or "max" with the limit, or an example of an amount, and gives the message.',
  },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject | null",
    description: "Where the list of currencies goes in the page. Default: the end of the body.",
  },
  className: { type: "string", description: "Styles the frame around the input and the currency." },
};

export default {
  kind: "component",
  id: "currency-input",
  title: "Currency Input",
  description: "An amount of money, typed as people write it and kept exact.",
  category: "forms",
  keywords: ["money", "amount", "price", "currency field", "decimal", "payment", "cents"],
  imports: ["CurrencyInput", "Field", "FieldError", "FieldLabel"],
  usage:
    'export function Price() {\n  return (\n    <Field name="price">\n      <FieldLabel>Price</FieldLabel>\n      <CurrencyInput currency="EUR" />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: [
    "currency-input-basic",
    "currency-input-choose",
    "currency-input-locales",
    "currency-input-limits",
    "currency-input-table",
  ],
  exampleTitles: {
    "currency-input-choose": "Amount and currency",
    "currency-input-locales": "One amount in four languages",
    "currency-input-limits": "A least and a most",
    "currency-input-table": "In a table",
  },
  notes: [
    {
      id: "value",
      title: "What you get",
      text: 'The value and the form\'s data are a decimal with a point and the digits of the currency, such as "1234.50", in whatever language it was typed. It is never a float, so a very large amount stays exact. Payment providers take whole cents: that is `minor`. An empty field is `null` and not 0, and a form sends nothing for it.',
      code: '<CurrencyInput\n  currency="EUR"\n  onValueChange={(value, { minor }) => {\n    // "1234.50" and 123450n\n  }}\n/>',
    },
    {
      id: "typing",
      title: "What people can type",
      text: 'Both "1,234.50" and "1.234,50", with spaces, "€ 12", "12 EUR", and "(12.00)" from a spreadsheet for less than nothing. "1.234" can be read in two ways, and there the language decides. A sign or a code in the text doesn\'t change the currency. While people write, the thousands aren\'t grouped, and nothing moves under their fingers. Once they leave, the amount is written the way their language does. More digits than the currency has are rounded, and that is read aloud.',
    },
    {
      id: "errors",
      title: "When an amount is wrong",
      text: "A form isn't sent with an amount below `min`, above `max` or below zero, nor with a text that isn't one, which stays there to be mended. Its value is `null` then. `onValueChange` does get an amount outside the limits. To say so as soon as people leave the field, give the Field `validationMode=\"onBlur\"`. Leave FieldError empty and it says what is wrong, in the words of `labels.problem`.",
    },
    {
      id: "currency",
      title: "Another currency",
      text: "Nothing is converted. 12.50 euros become 13 yen, since yen have no cents, and 12.50 again when people go back.",
    },
    {
      id: "server",
      title: "On a server",
      text: "`parseDecimal` reads the same forms without the component, and `toMinor` gives the cents. Check the amount and its limits there too, since a request doesn't have to come from your form.",
      code: 'const amount = parseDecimal("1.234,50 €", "de"); // "1234.50"',
    },
  ],
  props: [
    {
      component: "CurrencyInput",
      rows: currencyInputProps,
      inherits: {
        text: "Every other attribute but type goes to the input, and so does ref. See",
        label: "the text input on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/text",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      sign: ["symbol", "code", "none", "select"],
      state: ["default", "filled", "negative", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { variant: ["soft"], state: ["negative"] },
        why: "The minus looks the same in all of them.",
      },
      {
        when: { sign: ["select"], state: ["read-only"] },
        why: "Its button looks as it does when disabled.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from the amount to the currency button, if there is one." },
    {
      keys: "Enter, Space, Down Arrow or a letter",
      action: "On the currency button, opens the list with its search.",
    },
    { keys: "Enter in the list", action: "Chooses the currency and goes back to the button." },
    { keys: "Escape in the list", action: "Closes it and goes back to the button." },
  ],
  accessibility:
    'A text input with `inputmode="decimal"`, so that phones show digits. With `allowNegative` they show all keys, because the digits of an iPhone have no minus. The arrow keys move the caret, and the wheel changes nothing. The currency is part of the description by its name, "Euro", as each screen reader reads "€" in another way. Nothing is read when people leave the field, unless the amount was rounded. Name the field with a FieldLabel, or an `aria-label` in a table.',
  motion: "The list fades and scales in over 150 ms; with reduced motion it appears at once.",
} as const satisfies Item;
