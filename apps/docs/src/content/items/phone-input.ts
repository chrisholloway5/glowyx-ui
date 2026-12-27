import type { PhoneInputOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const phoneInputProps: PropDocs<PhoneInputOwnProps> = {
  value: {
    type: "string",
    description: 'The number as "+49301234567", or "", when you control it.',
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The number at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string, details: { country, national, isPossible }) => void",
    description:
      "Runs when the number or its country changes, also while it is empty or isn't whole yet: isPossible says when it has as many digits as numbers there have.",
  },
  defaultCountry: {
    type: "CountryCode",
    description:
      "Whose numbers people can write without a code. Without it they choose a country, or begin with a plus. It may come later, once you know where people are: it counts while the field is untouched. Default: the one in countries, if it is one.",
  },
  countries: {
    type: "CountryCode[]",
    default: "all",
    description:
      "The countries whose numbers are taken. With one, its code stands there without a list.",
  },
  first: { type: "CountryCode[]", description: "The likely ones, on top of the list." },
  countryDisplay: {
    type: '"full" | "code" | "none"',
    default: '"full"',
    description:
      "What the button before the number shows: the country and its calling code, or the calling code alone. none leaves the button out.",
  },
  validate: {
    type: "(value: string) => boolean",
    description:
      "Your own check of a number that has the right length, such as the one of a library.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description: "The language of the countries' names.",
  },
  names: {
    type: "Record<CountryCode, string>",
    description: "Names of countries in place of the browser's, by code.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  labels: {
    type: "{ country, search, results, suggested, empty, refused, problem }",
    description:
      'The words, for another language. country gets the name and the code and gives "Country, Germany +49"; problem gets "short", "long", "country", "unsupported" or "other" and gives the message.',
  },
  container: {
    type: "HTMLElement | ShadowRoot | RefObject | null",
    description: "Where the list of countries goes in the page. Default: the end of the body.",
  },
  className: { type: "string", description: "Styles the frame around the button and the input." },
};

export default {
  kind: "component",
  id: "phone-input",
  title: "Phone Input",
  description: "A phone number in any form people write it, stored as one international number.",
  category: "forms",
  keywords: [
    "phone number",
    "telephone",
    "tel",
    "mobile number",
    "calling code",
    "dial code",
    "e.164",
    "country",
  ],
  imports: ["Field", "FieldError", "FieldLabel", "PhoneInput"],
  usage:
    'export function MobileNumber() {\n  return (\n    <Field name="mobile" validationMode="onBlur">\n      <FieldLabel>Mobile number</FieldLabel>\n      <PhoneInput defaultCountry="GB" />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: ["phone-input-basic", "phone-input-plain", "phone-input-validated", "phone-input-form"],
  exampleTitles: {
    "phone-input-plain": "Without the country button",
    "phone-input-validated": "Mobile numbers only",
    "phone-input-form": "What the server receives",
  },
  notes: [
    {
      id: "value",
      title: "What you get",
      text: 'The value and the form\'s data are one text in the form of E.164: a plus, the calling code and the digits, such as "+49301234567". Store that, and write it for reading with `formatPhoneNumber`. While somebody types it holds what is there so far, so look at `isPossible` before you use it.',
      code: 'formatPhoneNumber("+49301234567"); // "+49 30 123 4567"',
    },
    {
      id: "forms",
      title: "What people can type",
      text: 'Spaces, dots, brackets, "0049", "(0)" and links that begin with tel: are all understood. A number that begins with a plus sets the country by itself. Nothing is moved about while people type: the number is grouped once they leave the field, in the way they wrote it. Of a pasted "Tel. 030 1234 ext. 5" the number is left, without the extension.',
    },
    {
      id: "errors",
      title: "When a number is wrong",
      text: 'A form isn\'t sent with half a number. To say so as soon as people leave the field, give the Field `validationMode="onBlur"`; without it, the message comes with the first try to send. It never comes while they type. Leave FieldError empty and it says what is wrong, in the words of `labels.problem`.',
    },
    {
      id: "libphonenumber",
      title: "A stricter check",
      text: "The field knows every calling code and how long numbers are, not which numbers are in use. Only a message to it proves that a number works. A library such as libphonenumber-js knows more ranges, at the price of its size: pass its check as `validate`.",
      code: 'import { isValidPhoneNumber } from "libphonenumber-js";\n\n<PhoneInput defaultCountry="FR" validate={(value) => isValidPhoneNumber(value)} />',
    },
    {
      id: "server",
      title: "On a server",
      text: "`parsePhone` reads the same forms without the component, and `isPossiblePhone` checks a value that came in. Check there too, since a request doesn't have to come from your form.",
      code: 'const phone = parsePhone("030 1234567", "DE");\n// { value: "+49301234567", country: "DE", national: "301234567", isPossible: true }',
    },
  ],
  props: [
    {
      component: "PhoneInput",
      rows: phoneInputProps,
      inherits: {
        text: "Every other attribute but type goes to the input, and so does ref. See",
        label: "the tel input on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/input/tel",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      countryDisplay: ["full", "code", "none"],
      state: ["default", "filled", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { countryDisplay: ["none"], state: ["disabled", "read-only"] },
        why: "Without the button it looks like an Input there.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves from the country button to the number." },
    {
      keys: "Enter, Space, Down Arrow or a letter",
      action: "On the country button, opens the list with its search.",
    },
    { keys: "Enter in the list", action: "Chooses the country and goes on to the number." },
    { keys: "Escape in the list", action: "Closes it and goes back to the button." },
  ],
  accessibility:
    'One input of type `tel` with `autocomplete="tel"`, so that browsers fill in the whole number. The button before it is named with its country, such as "Country, Germany +49", and a country that follows from the digits is read aloud. The number runs from left to right in every language. Letters are refused and that is said once. Say in a FieldDescription what the number is for.',
  motion: "The list fades and scales in over 150 ms; with reduced motion it appears at once.",
} as const satisfies Item;
