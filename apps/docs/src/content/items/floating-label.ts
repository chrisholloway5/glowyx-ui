import type { FloatingFieldOwnProps, FloatingFieldProps, FloatingLabelOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const labelProps: PropDocs<FloatingLabelOwnProps> = {
  label: { type: "ReactNode", description: "The label." },
  variant: {
    type: '"inside" | "border"',
    default: '"inside"',
    description: "The label stands in the frame, above the text, or in its top line.",
  },
  size: {
    type: '"md" | "lg"',
    default: '"md"',
    description: "56 or 64 pixels high, with a label of 12 or 13 pixels once it is up.",
  },
  fill: {
    type: '"outline" | "soft"',
    default: '"outline"',
    description:
      'A border or a soft fill, which is for "inside" only. A FieldVariantProvider sets it for every field inside, and so does a fields-… class of the page.',
  },
  labelAlways: {
    type: "boolean",
    default: "false",
    description: "Keeps the label small and up from the start, for a form that comes filled in.",
  },
  children: {
    type: "ReactNode",
    description:
      "One control: Input, Textarea, NativeSelect, a Select with its trigger, PasswordField or PhoneInput.",
  },
};

const fieldProps: PropDocs<Omit<FloatingFieldOwnProps, keyof FloatingLabelOwnProps>> &
  Partial<PropDocs<FloatingFieldProps>> = {
  description: { type: "ReactNode", description: "A hint under the frame, read after the label." },
  error: {
    type: "ReactNode",
    description:
      "What is wrong. It marks the field as wrong. Without it, the message of the browser, of validate or of the Form's errors shows when there is one.",
  },
  name: {
    type: "string",
    description: "The name the control's value is submitted under in a form.",
  },
};

export default {
  kind: "component",
  id: "floating-label",
  title: "Floating Label",
  description: "A field with its label inside the frame, that moves up and stays readable.",
  category: "forms",
  keywords: ["outlined input", "notched label", "label in border", "inset label", "text field"],
  imports: ["FloatingField", "Input"],
  usage:
    'export function EmailField() {\n  return (\n    <FloatingField name="email" label="Email">\n      <Input type="email" required />\n    </FloatingField>\n  );\n}',
  examples: [
    "floating-label-basic",
    "floating-label-border",
    "floating-label-select",
    "floating-label-always",
    "floating-label-long",
  ],
  exampleTitles: {
    "floating-label-basic": "Sign in",
    "floating-label-border": "The label in the line",
    "floating-label-select": "With a select and a text area",
    "floating-label-always": "Small from the start",
    "floating-label-long": "Long labels, and an error",
  },
  notes: [
    {
      id: "when",
      title: "When to take it",
      text: "For a short form with short labels: signing in, a payment, a search with three fields. In a long form a label above the field is still easier: it can be read at a glance, and no field looks answered. That is `Field` with `FieldLabel`.",
    },
    {
      id: "placeholder",
      title: "Placeholders",
      text: 'A placeholder shows once the label is up, so while the field has the focus. An input without one gets a space, because CSS knows only by it that the input is empty. An input inside parts of your own, such as an `InputGroup`, needs `placeholder=" "` from you. A `NativeSelect` without a `placeholder` has a value from the start, so its label is always up.',
    },
    {
      id: "own-field",
      title: "A Field of your own",
      text: "`FloatingLabel` is the frame with the label alone. Put it into a `Field` beside whatever else belongs there.",
      code: '<Field name="handle">\n  <FloatingLabel label="Handle">\n    <Input />\n  </FloatingLabel>\n  <FieldError match="valueMissing">Choose a handle.</FieldError>\n</Field>',
    },
  ],
  props: [
    {
      component: "FloatingField",
      rows: { ...labelProps, ...fieldProps },
      inherits: everyPropOf("field", "Base UI Field"),
    },
    { component: "FloatingLabel", rows: labelProps },
  ],
  variants: {
    axes: {
      variant: ["inside", "border"],
      size: ["md", "lg"],
      fill: ["outline", "soft"],
      control: ["input", "textarea", "select"],
      state: ["empty", "filled", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { variant: ["border"], fill: ["soft"] },
        why: "The gap for the label needs a line.",
      },
      {
        when: { control: ["select"], state: ["read-only"] },
        why: "HTML has no select that is read-only.",
      },
    ],
  },
  accessibility:
    "A real label that is always there to see, tied to its control. Nothing depends on the placeholder. At rest it is darker than a placeholder, so it doesn't pass for an answer, and it is never smaller than 12 pixels. A long label ends in dots only at rest; up, it takes the lines it needs and the frame grows. The same happens with 200% text.",
  motion:
    "The label rises within 120 milliseconds, by a transform alone, and changes place at once with reduced motion. It needs no script: a server draws a filled field with its label up, and a field that the browser fills in lifts its label too.",
} as const satisfies Item;
