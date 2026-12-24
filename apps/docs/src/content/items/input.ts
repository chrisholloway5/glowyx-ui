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
  variables: [
    {
      name: "--glowyx-input-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner.",
    },
    {
      name: "--glowyx-input-height-sm",
      default: "var(--glowyx-control-sm, 2rem)",
      description: "The height of a small one.",
    },
    {
      name: "--glowyx-input-height-md",
      default: "var(--glowyx-control-md, 2.5rem)",
      description: "The height of the middle one.",
    },
    {
      name: "--glowyx-input-height-lg",
      default: "var(--glowyx-control-lg, 2.75rem)",
      description: "The height of a large one.",
    },
    {
      name: "--glowyx-input-pad-sm",
      default: "var(--glowyx-fields-pad, var(--glowyx-pad-field-sm, 0.625rem))",
      description: "The space at the sides of a small one.",
    },
    {
      name: "--glowyx-input-pad-md",
      default: "var(--glowyx-fields-pad, var(--glowyx-pad-field-md, 0.75rem))",
      description: "The space at the sides of the middle one.",
    },
    {
      name: "--glowyx-input-pad-lg",
      default: "var(--glowyx-fields-pad, var(--glowyx-pad-field-lg, 1rem))",
      description: "The space at the sides of a large one.",
    },
    {
      name: "--glowyx-input-bg",
      type: "color",
      default: "var(--glowyx-fields-fill, var(--background))",
      description: "The fill.",
    },
    {
      name: "--glowyx-input-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around it.",
    },
    {
      name: "--glowyx-input-text",
      default: "var(--glowyx-control-text-md, 0.875rem)",
      description: "The text, at every size; a phone keeps 16px, or iOS would zoom in.",
    },
  ],
} as const satisfies Item;
