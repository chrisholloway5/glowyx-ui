import type { CountrySelectProps, CurrencySelectOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs, PropRow } from "../types.ts";

const sharedRows = {
  value: {
    type: "string | null",
    description: "The chosen code, when you control it. With multiple, a list of codes.",
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string | null, details: { reason, event }) => void",
    description:
      "Runs when somebody chooses or clears, or the browser fills it in. With multiple it gets a list.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Several can be chosen. The search is in the popup then.",
  },
  first: {
    type: "string[]",
    description:
      "The likely ones, in a group on top of the list. They stand in their place below too.",
  },
  exclude: { type: "string[]", description: "Codes to leave out." },
  display: {
    type: '"name" | "code"',
    default: '"name"',
    description: "What shows once one is chosen. The list always has the names.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the names and of their order.",
  },
  names: {
    type: "Record<string, string>",
    description: "Names in place of the browser's, by code.",
  },
  native: {
    type: '"auto" | boolean',
    default: '"auto"',
    description:
      "Whether it is the browser's own select. auto takes that on touch screens, unless multiple or readOnly is set.",
  },
  renderMark: {
    type: "(code: string) => ReactNode",
    description:
      "Draws a mark of yours before each name in the list, in place of the code. Screen readers skip it.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  placeholder: {
    type: "string",
    default: '"Choose a country"',
    description: "What shows while nothing is chosen.",
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the choice.",
  },
  labels: {
    type: "{ suggested, empty, open, clear, search, results }",
    description:
      'The words, for another language. Defaults: "Suggested", "No country found", "Show countries", "Clear selection", "Find a country", (count) => count + " results".',
  },
  name: { type: "string", description: "Its name in the form's data, which holds the code." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether one has to be chosen before its form is sent.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read and submitted, but not changed.",
  },
  autoComplete: {
    type: "string",
    default: '"country-name"',
    description: "What the browser may fill in.",
  },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject | null",
    description: "Where the list goes in the page. Default: the end of the body.",
  },
  className: { type: "string", description: "Styles the frame." },
} satisfies Record<string, PropRow>;

const countryRows = {
  countries: {
    type: "CountryCode[]",
    default: "all",
    description: "The countries to choose from, as two-letter codes.",
  },
  ...sharedRows,
} satisfies Partial<PropDocs<CountrySelectProps>>;

const currencyRows: Partial<PropDocs<CurrencySelectOwnProps>> = {
  currencies: {
    type: "CurrencyCode[]",
    default: "all that people pay with",
    description: "The currencies to choose from, as three-letter codes.",
  },
  placeholder: { ...sharedRows.placeholder, default: '"Choose a currency"' },
  autoComplete: { ...sharedRows.autoComplete, default: '"transaction-currency"' },
};

export default {
  kind: "component",
  id: "country-select",
  title: "Country Select",
  description: "Picks a country by name in any language, by code or by an older name.",
  category: "forms",
  keywords: [
    "country picker",
    "currency select",
    "currency picker",
    "nationality",
    "region",
    "iso 3166",
    "address",
  ],
  imports: ["CountrySelect", "Field", "FieldLabel"],
  usage:
    'export function CountryField() {\n  return (\n    <Field name="country">\n      <FieldLabel>Country</FieldLabel>\n      <CountrySelect required />\n    </Field>\n  );\n}',
  examples: [
    "country-select-basic",
    "country-select-first",
    "country-select-currency",
    "country-select-language",
    "country-select-multiple",
    "country-select-form",
  ],
  picture: { press: "Country of residence" },
  exampleTitles: {
    "country-select-first": "Likely countries on top",
    "country-select-currency": "Currencies",
    "country-select-language": "In three languages",
    "country-select-multiple": "Several countries",
    "country-select-form": "Filled in by the browser",
  },
  notes: [
    {
      id: "find",
      title: "What people can type",
      text: 'The name in the page\'s language, in English, in the country\'s own language or in one that the browser is set to; the two-letter code; the calling code, such as "+49"; and names in common use, such as "UK", "Holland" or "Burma". A currency is found by name, code, sign or by a country that pays with it.',
    },
    {
      id: "touch",
      title: "On a phone",
      text: "There it is the system's own select, which opens a list that people know and can be typed in by its first letter. `native={false}` keeps the search on every screen, and `native` takes the system's everywhere. In the system's select, `display=\"code\"` shows the code before the name.",
    },
    {
      id: "language",
      title: "Language and names",
      text: "The browser knows the names, so there is no list of translations to load. Without `locale` a server draws English and the visitor's own language follows once the page has woken up; pass the language of the page to have it right from the start. Some names are disputed: put your own in `names`.",
      code: '<CountrySelect locale="de" names={{ MK: "Nordmazedonien" }} />',
    },
    {
      id: "flags",
      title: "Why there are no flags",
      text: "Flags stand for more and for less than a language or a place, some are disputed, and Windows shows the flag emoji as two letters. If your page needs them, `renderMark` puts your own pictures in the list.",
    },
    {
      id: "countries",
      title: "Which countries",
      text: "All countries and territories with a code in ISO 3166, and Kosovo. For an address that is right. A shop that sends to a few passes those as `countries`.",
    },
  ],
  props: [
    {
      component: "CountrySelect",
      rows: countryRows,
      inherits: {
        text: "Every other attribute goes to the control that takes the focus, and so does ref. The list is",
        label: "Combobox",
        href: "/docs/components/combobox/",
      },
    },
    {
      component: "CurrencySelect",
      rows: currencyRows,
      inherits: {
        text: "It also takes every prop of CountrySelect but countries, with currency codes. The codes are those of",
        label: "ISO 4217",
        href: "https://www.iso.org/iso-4217-currency-codes.html",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      display: ["name", "code"],
      state: ["default", "filled", "invalid", "disabled"],
    },
    except: [
      {
        when: { display: ["code"], size: ["lg"] },
        why: "The code alone is for tight places, which take a small field.",
      },
      {
        when: { display: ["code"], state: ["default"] },
        why: "With nothing chosen there is no code to show.",
      },
    ],
  },
  keyboard: [
    { keys: "Letters", action: "Open the list and find a country. The best match is marked." },
    { keys: "Down Arrow or Up Arrow", action: "Opens the list and moves between countries." },
    { keys: "Enter", action: "Chooses the marked country." },
    {
      keys: "Tab",
      action:
        "Leaves the field. A whole name or code that was typed is chosen, and any other text is cleared.",
    },
    { keys: "Escape", action: "Closes the list. In a closed one it clears the choice." },
  ],
  accessibility:
    'It is a combobox, or a select on touch screens, named by its FieldLabel or `aria-label`. Countries are read by name; the code beside it is hidden from screen readers unless `display="code"` shows it. The group on top is named "Suggested". The browser can fill the field in by name or by code.',
  motion: "The list fades and scales in over 150 ms; with reduced motion it appears at once.",
} as const satisfies Item;
