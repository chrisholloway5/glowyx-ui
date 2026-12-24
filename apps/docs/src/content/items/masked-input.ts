import type { MaskedInputOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<MaskedInputOwnProps> = {
  mask: {
    type: "Mask",
    required: true,
    description:
      'The shape. In a pattern, 0 takes a digit, a a letter and * either; square brackets hold an end that may be missing: "aa00 0000[ 0000]". A function gets what was typed so far and returns the pattern for it. { pattern, allow } also asks each character to match an expression. masks has iban, isbn, macAddress, creditCardSpacing and hexColor.',
  },
  value: {
    type: "string",
    description: "The letters and digits, when you control them. Separators in it are taken out.",
  },
  defaultValue: {
    type: "string",
    default: '""',
    description: "The value at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string, details: { text, complete }) => void",
    description:
      "Runs at each change with the letters and digits alone. text is what the field shows; complete says that nothing is missing.",
  },
  guide: {
    type: '"none" | "rest" | "full"',
    default: '"none"',
    description:
      "Draws a faint line for each character that is missing: once people have begun, or with full in an empty field too, in place of the placeholder. It isn't in the value, and screen readers don't meet it.",
  },
  submit: {
    type: '"raw" | "text"',
    default: '"raw"',
    description: "What a form gets: the letters and digits alone, or the text with its separators.",
  },
  uppercase: {
    type: "boolean",
    default: "false",
    description: "Makes capitals of what is typed, in the value too.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px, as Button's.",
  },
  variant: fieldVariantRow,
  incompleteLabel: {
    type: "string",
    default: '"This isn\'t complete yet."',
    description: "The message when something is missing, which a FieldError shows.",
  },
  refusedLabel: {
    type: '(expected: "digit" | "letter" | "other" | "nothing") => string',
    description:
      'Read to screen readers once three characters in a row didn\'t fit. Default: "Only a digit fits here", and the like.',
  },
  children: {
    type: "ReactNode",
    description: "An InputGroupAddon before or after the text, such as an icon.",
  },
  className: { type: "string", description: "Styles the frame around the input." },
};

export default {
  kind: "component",
  id: "masked-input",
  title: "Masked Input",
  description:
    "Shapes a number with a fixed pattern while it is typed: IBAN, tax or licence number.",
  category: "forms",
  keywords: [
    "input mask",
    "pattern",
    "format while typing",
    "iban",
    "vat number",
    "licence plate",
    "serial number",
  ],
  imports: ["Field", "FieldDescription", "FieldLabel", "MaskedInput"],
  usage:
    'export function SerialField() {\n  return (\n    <Field name="serial">\n      <FieldLabel>Serial number</FieldLabel>\n      <MaskedInput mask="aaa-0000" uppercase />\n      <FieldDescription>Three letters and four digits, such as GLX-2041.</FieldDescription>\n    </Field>\n  );\n}',
  examples: [
    "masked-input-iban",
    "masked-input-plate",
    "masked-input-follows",
    "masked-input-sent",
  ],
  exampleTitles: {
    "masked-input-iban": "IBAN",
    "masked-input-plate": "Letters and digits in capitals",
    "masked-input-follows": "A shape that follows the beginning",
    "masked-input-sent": "What the form gets",
  },
  notes: [
    {
      id: "when-not",
      title: "When not to use it",
      text: "Only for what everybody writes in one way. Phone numbers and dates look different from country to country, and a mask fights with whoever writes them another way: take `PhoneInput` and `DateField`. A one-time code is an `OTPField`, and a number that is counted a `NumberField`.",
    },
    {
      id: "correct",
      title: "Complete isn't correct",
      text: "A mask knows the shape, not whether the number exists. Check the digits of an IBAN on your server, and show its answer with the `errors` of the Form.",
    },
    {
      id: "own-characters",
      title: "Letters and digits of the mask",
      text: "A letter or digit that always stands there needs a backslash if it is one of 0, a and *. In `+49 000 000` the 4 and the 9 are the mask's: they aren't in the value, and a paste may have them or not.",
      code: '<MaskedInput aria-label="Room" mask="\\0\\0-000" />',
    },
  ],
  props: [
    {
      component: "MaskedInput",
      rows: ownProps,
      inherits: {
        text: "Every other prop of an input, and ref, go to the input. The frame is an",
        label: "Input Group",
        href: "/docs/components/input-group/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      guide: ["none", "rest", "full"],
      state: ["default", "filled", "complete", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { guide: ["rest", "full"], state: ["complete", "read-only"] },
        why: "Nothing is missing, or nothing can be added.",
      },
      {
        when: { guide: ["rest"], state: ["default"] },
        why: "This guide begins with the first character.",
      },
      {
        when: { guide: ["full"], state: ["filled", "invalid", "disabled"] },
        why: "Once something is there, both guides are the same.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Backspace or Delete",
      action: "Takes out the character before or after the caret, also beyond a separator.",
    },
  ],
  accessibility:
    'It is a plain text input without a role of its own, and a screen reader reads what is in it and nothing else. Write the shape and an example in a FieldDescription: the guide is for the eye only. A character that doesn\'t fit is left out; after three in a row a screen reader hears what fits. Something missing is an error when the form is sent, or on leaving the field if its Field has validationMode="onBlur".',
  motion: "The frame's border and ring change over 150 ms; at once with reduced motion.",
} as const satisfies Item;
