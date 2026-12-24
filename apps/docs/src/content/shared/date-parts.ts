import type { PropRow } from "../types.ts";
import { fieldVariantRow } from "./field-variants.ts";

/** The props that Date Field and Time Field have in common. */
export const datePartsRows = {
  onValueChange: {
    type: "(value: string | null) => void",
    description:
      "Called with each whole value, and with null when the field is emptied or left without one of its parts. While it is half typed it is silent.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language whose order, digits and names the field has. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "A clock with AM and PM, or one to 23. Without it, the locale's.",
  },
  name: { type: "string", description: "The name the value is submitted under." },
  form: { type: "string", description: "The id of a form that isn't around the field." },
  required: { type: "boolean", default: "false", description: "Refuses an empty field." },
  disabled: { type: "boolean", default: "false", description: "Takes the field out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read, focused, copied and submitted but not changed.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description:
      "Marks the field as wrong, whatever is in it. In a Field, use the Field's invalid.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px, as Input's.",
  },
  variant: fieldVariantRow,
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field, while there is something in it.",
  },
  prefix: { type: "ReactNode", description: "Stands in front of the parts, such as an icon." },
  suffix: { type: "ReactNode", description: "Stands behind the parts, such as a button." },
  inputRef: {
    type: "Ref<HTMLInputElement>",
    description:
      "The first part, to focus the field from code. ref is the frame's, which can't take the focus.",
  },
  autoFocus: {
    type: "boolean",
    default: "false",
    description: "Puts the focus in the first part when the field appears.",
  },
} as const satisfies Record<string, PropRow>;

export const datePartsKeys = [
  { keys: "0 to 9", action: "Fills the part, and goes on when no further digit could fit." },
  { keys: "Arrow Up or Arrow Down", action: "Adds or subtracts one, round the part." },
  {
    keys: "Page Up or Page Down",
    action: "A larger step: 10 years, 3 months, 7 days, 3 hours, 15 minutes or seconds.",
  },
  { keys: "Home or End", action: "The smallest or the largest value of the part." },
  { keys: "Arrow Left or Arrow Right", action: "Goes to the part beside it." },
  { keys: "Backspace", action: "Empties the part. In an empty one, goes back." },
  { keys: "Delete", action: "Empties the part." },
] as const;

export const datePartsAccessibility =
  "The frame is a group with the name, hint and error of its Field. Without a Field, give it an `aria-label`. Each part is a spinbutton whose name comes in the language of `locale`, and an empty one is read as Empty. The hint and the error are read with the first part too. If the field has limits, say them in a FieldDescription, so that people know them before they type.";

export const datePartsMotion =
  "The frame's ring changes over 150 ms, and at once with reduced motion.";
