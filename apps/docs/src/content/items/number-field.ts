import type { NumberFieldOwnProps, NumberFieldProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const numberFieldOwnProps: PropDocs<NumberFieldOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px, as Button's. The step buttons grow with it.",
  },
  variant: fieldVariantRow,
  decrementLabel: {
    type: "string",
    default: '"Decrease"',
    description: "Accessible name of the minus button.",
  },
  incrementLabel: {
    type: "string",
    default: '"Increase"',
    description: "Accessible name of the plus button.",
  },
  placeholder: {
    type: "string",
    description: "Shown while the input is empty. Show the form of an answer, not the label.",
  },
  autoComplete: {
    type: "string",
    default: '"off"',
    description: "What the browser may fill in: HTML's autocomplete.",
  },
  maxLength: {
    type: "number",
    description:
      "The most characters a person can type or paste. Signs and separators count, so leave room for them: 1,234 takes five. To limit the number, use max.",
  },
};

const numberFieldProps = {
  value: {
    type: "number | null",
    description: "The number. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "number",
    description: "The starting number, when you do not control it.",
  },
  onValueChange: {
    type: "(value: number | null, details) => void",
    description: "Called with the new number, or null when the input is empty.",
  },
  min: {
    type: "number",
    description: "The smallest number. The minus button is disabled there.",
  },
  max: {
    type: "number",
    description: "The largest number. The plus button is disabled there.",
  },
  step: {
    type: 'number | "any"',
    default: "1",
    description: "Amount added or subtracted by the buttons and the arrow keys.",
  },
  largeStep: {
    type: "number",
    default: "10",
    description: "How far Shift with an arrow key moves the value.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: 'How the number is written, for example { style: "currency", currency: "USD" }.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The locale the number is formatted and read in. Defaults to the browser's.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
  autoFocus: {
    type: "boolean",
    description: "Puts the focus in the input when the field appears.",
  },
  inputMode: {
    type: '"numeric" | "decimal" | "text"',
    default: '"numeric"',
    description:
      'Which keyboard a phone shows. On iOS the default is "decimal", or "text" when the number may be negative.',
  },
  inputRef: {
    type: "Ref<HTMLInputElement>",
    description:
      "The ref that focuses the field from code: give a form library this one. ref is the root's, which can't take the focus.",
  },
} satisfies Partial<PropDocs<NumberFieldProps>>;

export default {
  kind: "component",
  id: "number-field",
  title: "Number Field",
  description: "A number input with minus and plus buttons, limits and formatting.",
  category: "forms",
  keywords: ["number input", "stepper", "quantity", "spinbutton", "currency input", "counter"],
  imports: ["Field", "FieldLabel", "NumberField"],
  usage:
    'export function GuestsField() {\n  return (\n    <Field>\n      <FieldLabel>Guests</FieldLabel>\n      <NumberField name="guests" defaultValue={2} min={1} max={10} />\n    </Field>\n  );\n}',
  examples: ["number-field-basic", "number-field-currency"],
  props: [
    {
      component: "NumberField",
      rows: { ...numberFieldOwnProps, ...numberFieldProps },
      inherits: {
        text: "aria-label, aria-labelledby, aria-describedby, aria-invalid, aria-required, aria-errormessage, placeholder, autoFocus, autoComplete, inputMode, enterKeyHint, maxLength and tabIndex go to the input; every other prop goes to the root. More in",
        label: "Base UI Number Field",
        href: baseUi("number-field"),
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      state: ["default", "invalid", "disabled"],
    },
  },
  keyboard: [
    { keys: "Arrow Up or Arrow Down", action: "Adds or subtracts one step." },
    {
      keys: "Shift + Arrow Up or Arrow Down",
      action: "Adds or subtracts largeStep, 10 by default.",
    },
    {
      keys: "Alt + Arrow Up or Arrow Down",
      action: "Adds or subtracts smallStep, 0.1 by default.",
    },
    { keys: "Home or End", action: "The minimum or maximum, when set." },
  ],
  accessibility:
    "Label it with FieldLabel, or with a Label whose htmlFor matches the id you pass. Don't put a Label around it: the input's name would hold the names of its buttons too. Tab skips the minus and plus buttons; the arrow keys do the same job. Pass locale when the page renders on the server, so the server and the browser format the number the same way.",
  motion:
    "The frame's ring and the buttons' colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-number-field-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner.",
    },
    {
      name: "--glowyx-number-field-step-width",
      default: "revert-layer",
      description: "The width of the plus and the minus; by itself they are square.",
      part: ["number-field-decrement", "number-field-increment"],
    },
  ],
} as const satisfies Item;
