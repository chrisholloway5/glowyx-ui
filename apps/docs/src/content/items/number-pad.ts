import type { NumberPadKeyOwnProps, NumberPadOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<NumberPadOwnProps> = {
  value: {
    type: "string",
    description:
      'What has been entered: "12.50", or the digits of a code. An empty text is nothing. It has a point in every language, and is always a number that can be read.',
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The same at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description:
      "Called with each new value. details has the event and the reason: digit, decimal, delete, clear, preset, paste, or cancel when a finger went on to scroll the page.",
  },
  onValueComplete: {
    type: "(value: string, details) => void",
    description: "Called with a code once it has its length.",
  },
  mode: {
    type: '"amount" | "number" | "code"',
    default: '"amount"',
    description:
      "An amount of money, any number, or digits that are no number: a code keeps its zeros in front.",
  },
  entry: {
    type: '"decimal" | "cents"',
    default: '"decimal"',
    description:
      "With cents the digits come in from the end, as at a till: 1, 2 and 5 are 1.25. With decimal there is a key for the point.",
  },
  currency: {
    type: "string",
    description:
      'An ISO 4217 code such as "EUR". It says how many cents there are: none for yen, three digits for dinars. Default: the MoneyProvider\'s. An amount needs one.',
  },
  digits: {
    type: "number",
    description:
      "How many digits may stand after the point. Default: the currency's, and 0 for a number.",
  },
  length: { type: "number", default: "4", description: "How many digits a code has." },
  max: {
    type: "number | string",
    description: "The most. A digit that would go above it is refused, and the pad says why.",
  },
  maxLength: {
    type: "number",
    default: "12",
    description: "The most digits a number may have in all.",
  },
  order: {
    type: '"phone" | "till"',
    default: '"phone"',
    description: "1 2 3 on top, or 7 8 9 as on a till and a keyboard.",
  },
  extraKey: {
    type: "ReactNode",
    description:
      "A NumberPadKey for the lower left corner, such as 00 or a fingerprint. Where the decimal point is, there is no room for it.",
  },
  presets: {
    type: "readonly { value: number | string; label?: ReactNode }[]",
    description: "Values to take with one press, in a row above the keys.",
  },
  variant: {
    type: '"plain" | "outline" | "soft"',
    default: '"plain"',
    description: "No fill until a key is pressed, a line around each, or a soft fill.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Keys of 48, 60 or 72px." },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The digits on the keys, and how amounts are written. Default: the visitor's.",
  },
  labels: {
    type: "Partial<NumberPadLabels>",
    description:
      "The words: delete, decimal, empty and invalid are texts; pad takes the mode, entered the count and the length of a code, max, digits and maxLength the limit.",
  },
  name: { type: "string", description: "The name in the form's data." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: { type: "boolean", default: "false", description: "The form isn't sent without it." },
  disabled: { type: "boolean", default: "false", description: "Dims it and takes it out of use." },
  children: {
    type: "ReactNode",
    description: "Keys in a layout of your own, in three columns, in place of the twelve.",
  },
};

const keyProps: PropDocs<NumberPadKeyOwnProps> = {
  value: {
    type: '"decimal" | "delete" | string',
    description:
      'What the key types: one digit or several, such as "00". Without it the key does what your onClick says.',
  },
  children: {
    type: "ReactNode",
    description: "What stands on it. Default: the digits, the decimal sign or an arrow.",
  },
};

export default {
  kind: "component",
  id: "number-pad",
  title: "Number Pad",
  description: "Large number keys for an amount or a code, at a till, on a tablet or a phone.",
  category: "forms",
  keywords: ["keypad", "numeric keypad", "pin pad", "pin code", "calculator keys", "till", "pos"],
  imports: ["NumberPad", "Price"],
  size: {
    limit: 5000,
    why: "Money by the cent, numbers and codes, quick thumbs, the keyboard, pasting and the reason for each refused key are all in the one control.",
  },
  usage:
    'export function Amount() {\n  const [amount, setAmount] = useState("");\n  return (\n    <>\n      <Price value={amount || 0} currency="EUR" size="lg" free={false} />\n      <NumberPad currency="EUR" value={amount} onValueChange={setAmount} />\n    </>\n  );\n}',
  usageImports: [{ from: "react", names: ["useState"] }],
  clientUsage: true,
  examples: ["number-pad-basic", "number-pad-till", "number-pad-code", "number-pad-presets"],
  exampleTitles: {
    "number-pad-till": "At a till, cents first",
    "number-pad-code": "Four digits and done",
    "number-pad-presets": "Whole amounts above",
  },
  notes: [
    {
      id: "showing",
      title: "Showing the value",
      text: "The pad draws keys only. Show the value with `Price`, or as dots for a code, in a plain element: the pad tells screen readers the new amount itself, and an `output` or a live region would say it a second time.",
    },
    {
      id: "wrong-code",
      title: "After a wrong code",
      text: "Hold the value yourself and set it to an empty text. The pad is then ready for the next try, and `onValueComplete` runs again at the full length.",
      code: 'const [code, setCode] = useState("");\n\n<NumberPad\n  mode="code"\n  value={code}\n  onValueChange={setCode}\n  onValueComplete={async (entered) => {\n    if (!(await check(entered))) setCode("");\n  }}\n/>',
    },
    {
      id: "other-fields",
      title: "Or a field",
      text: "On a phone or a tablet that a person holds in their own hands, a Number Field opens the system's number keys, which they know, and an OTP Field takes a code out of a message. A pad on the page is for a shared screen, a till, or a screen that is about the number and nothing else.",
    },
  ],
  props: [
    {
      component: "NumberPad",
      rows: props,
      inherits: {
        text: "className, ref and any other attribute of a div go to the element around it, aria-label, aria-labelledby and aria-describedby to the group of keys. It is up to 288 px wide: a class such as max-w-none lets it grow. In a Field it takes the label and the name from there. See",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
    { component: "NumberPadKey", rows: keyProps, inherits: renderNote("button") },
  ],
  variants: {
    axes: {
      variant: ["plain", "outline", "soft"],
      size: ["sm", "md", "lg"],
      mode: ["amount", "number", "code"],
      order: ["phone", "till"],
      state: ["default", "disabled"],
    },
    except: [
      {
        when: { mode: ["code"], order: ["till"] },
        why: "Codes are entered as on a phone.",
      },
    ],
  },
  keyboard: [
    { keys: "0 to 9", action: "Type a digit, wherever the focus is in the pad." },
    { keys: "Point, Comma", action: "The decimal point, both in every language." },
    { keys: "Backspace, Delete", action: "Takes one digit off." },
    { keys: "Escape", action: "Clears all. With nothing to clear, a dialog around it hears it." },
    { keys: "Arrow keys", action: "To the key on that side." },
    { keys: "Enter, Space", action: "Presses the key that has the focus." },
  ],
  accessibility:
    "A group of real buttons, each a tab stop, named by a FieldLabel, your aria-label, or Amount, Number or Code. The new amount is said once the typing rests for half a second. Of a code only the count is said, 3 of 4, never the digits. A key that would make a wrong number does nothing, and the reason stands below the keys and is said. No key is lower than 48 px. The 1 stays at the left from right to left too, as on phones.",
  motion:
    "A pressed key is filled at once and fades over 150 ms. A refused one shakes for a quarter of a second. With reduced motion neither happens, and the reason in words stays.",
  variables: [
    {
      name: "--glowyx-number-pad-radius",
      type: "radius",
      default: "var(--glowyx-radius-control, calc(var(--radius) * 4))",
      description: "The corner of a key.",
      part: "number-pad-key",
    },
    {
      name: "--glowyx-number-pad-height",
      default: "3.75rem",
      description: "The least height of a key.",
      part: "number-pad-key",
    },
    {
      name: "--glowyx-number-pad-gap",
      default: "0.75rem",
      description: "The space between the keys.",
    },
    {
      name: "--glowyx-number-pad-width",
      default: "18rem",
      description: "The most width of the pad.",
    },
  ],
} as const satisfies Item;
