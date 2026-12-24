import type { TextareaOwnProps, TextareaProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const textareaOwnProps: PropDocs<TextareaOwnProps> = {
  autoGrow: {
    type: "boolean",
    default: "false",
    description:
      "Grows with its content instead of scrolling, where the browser supports CSS field-sizing.",
  },
  variant: fieldVariantRow,
};

const textareaProps = {
  rows: {
    type: "number",
    description:
      "How many lines tall the field is. It is never under 5rem, about three lines, unless you pass a smaller min-h-* class. With autoGrow it has no effect: set a min-h-* class instead.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new value as the user types.",
  },
  "aria-invalid": {
    type: "boolean",
    description: "Marks the value as wrong: the border and focus ring turn red.",
  },
} satisfies Partial<PropDocs<TextareaProps>>;

export default {
  kind: "component",
  id: "textarea",
  title: "Textarea",
  description: "A multi-line text field that can grow with its content.",
  category: "forms",
  keywords: ["multiline", "text area", "comment box", "autosize", "message"],
  imports: ["Field", "FieldDescription", "FieldLabel", "Textarea"],
  usage:
    "export function MessageField() {\n  return (\n    <Field>\n      <FieldLabel>Message</FieldLabel>\n      <Textarea rows={4} />\n      <FieldDescription>We reply within one working day.</FieldDescription>\n    </Field>\n  );\n}",
  examples: ["textarea-basic", "textarea-auto-grow"],
  props: [
    {
      component: "Textarea",
      rows: { ...textareaOwnProps, ...textareaProps },
      inherits: everyPropOf("input", "Base UI Input"),
    },
  ],
  variants: { axes: { state: ["default", "invalid", "disabled"] } },
  accessibility:
    "Label it like Input. autoGrow uses CSS field-sizing; in browsers without it, the field keeps its height and scrolls. Give it a max height so it cannot push the page down without limit.",
  motion:
    "The border and focus ring change over 150 ms. With reduced motion on, they change at once.",
  variables: [
    {
      name: "--glowyx-textarea-radius",
      type: "radius",
      default: "var(--glowyx-radius-field, calc(var(--radius) * 0.875))",
      description: "The corner.",
    },
    { name: "--glowyx-textarea-min-height", default: "5rem", description: "The least height." },
    {
      name: "--glowyx-textarea-pad",
      default: "var(--glowyx-pad-field-md, 0.75rem)",
      description: "The space inside; 0.5rem above and below while it isn't set.",
    },
    {
      name: "--glowyx-textarea-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around it.",
    },
  ],
} as const satisfies Item;
