import type { LabelProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const labelProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<LabelProps>>;

export default {
  kind: "component",
  id: "label",
  title: "Label",
  description: "A form label that dims when its control is disabled.",
  category: "forms",
  keywords: ["form label", "caption", "field name", "required"],
  imports: ["Input", "Label"],
  usage:
    'export function NameInput() {\n  return (\n    <div className="grid gap-1.5">\n      <Label htmlFor="name">Name</Label>\n      <Input id="name" />\n    </div>\n  );\n}',
  examples: ["label-basic"],
  props: [
    {
      component: "Label",
      rows: labelProps,
      inherits: renderNote("label"),
    },
  ],
  // Its look follows its control.
  variants: null,
  notes: [
    {
      id: "clickable-cards",
      title: "Clickable cards",
      text: "To make a whole card toggle its control, put `relative` on the card and `after:absolute after:inset-0` on the Label or FieldLabel. If the control has a `name`, also put `static` on the Label or Field that holds it. Otherwise only that part of the card takes the click.",
    },
  ],
  accessibility:
    "Use Label outside a Field. Inside a Field, use FieldLabel: it finds its control by itself. Put a sentence with links into one <span>: a label sets its parts side by side, so each link and each run of text would get a column of its own. If the sentence wraps, give the label items-start and the checkbox mt-px, so the box stays beside the first line.",
  variables: [
    { name: "--glowyx-label-text", default: "0.875rem", description: "The text." },
    {
      name: "--glowyx-label-weight",
      type: "number",
      default: "500",
      description: "How bold it is.",
    },
    {
      name: "--glowyx-label-gap",
      default: "var(--glowyx-gap-inline, 0.5rem)",
      description: "Between the words and the mark beside them.",
    },
  ],
} as const satisfies Item;
