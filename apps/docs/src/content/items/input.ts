import type { InputOwnProps, InputProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { classNameRow, everyPropOf, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const inputOwnProps: PropDocs<InputOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height: 32, 40 or 44px, as Button's. It replaces HTML's size, which counts characters. Set a width with a class.",
  },
  variant: fieldVariantRow,
};

const inputProps = {
  "aria-invalid": {
    type: "boolean",
    description: "Marks the value as wrong: the border and focus ring turn red.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new value as the user types.",
  },
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<InputProps>>;

export default {
  kind: "component",
  id: "input",
  title: "Input",
  description: "A text field with a visible focus ring and an invalid state.",
  category: "forms",
  keywords: ["text field", "text box", "email", "password", "search box", "form"],
  imports: ["Field", "FieldLabel", "Input"],
  usage:
    'export function EmailField() {\n  return (\n    <Field>\n      <FieldLabel>Email</FieldLabel>\n      <Input type="email" autoComplete="email" />\n    </Field>\n  );\n}',
  picture: { example: "input-invalid" },
  examples: ["input-basic", "input-invalid"],
  props: [
    {
      component: "Input",
      rows: { ...inputOwnProps, ...inputProps },
      inherits: everyPropOf("input", "Base UI Input"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      state: ["default", "invalid", "disabled"],
    },
  },
  accessibility:
    "Give every input a visible label. Put it in a Field with a FieldLabel: the label names the input, and a FieldDescription or FieldError is read after it. See Field.",
  motion:
    "The border and focus ring change over 150 ms. With reduced motion on, they change at once.",
} as const satisfies Item;
