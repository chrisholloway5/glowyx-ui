import type { Item } from "../item.ts";

export default {
  kind: "theme",
  id: "preset-field",
  title: "Field presets",
  description:
    "Four looks for everything people type and pick in: outline, filled, underline, plain.",
  category: "themes",
  keywords: ["input style", "filled input", "underline input", "borderless input", "form", "field"],
  shown: "fields-filled",
  usage:
    'export function GuestForm() {\n  return (\n    <Form className="fields-underline">\n      <Field name="guest">\n        <FieldLabel>Guest</FieldLabel>\n        <Input />\n      </Field>\n    </Form>\n  );\n}',
  notes: [
    {
      id: "values",
      title: "The four",
      text: "`fields-outline` has an edge all round and is the default. `fields-filled` has a quiet fill and a line below. `fields-underline` has the line alone, with no corners and no space at the sides, so the text stands right below its label. `fields-plain` has the line too, and its whole edge under the pointer: for cells of a table and for text that is edited where it stands.",
    },
    {
      id: "what-follows",
      title: "What follows",
      text: "Input, Textarea, Select, Combobox, Number Field and every other field that has a frame of its own. A Textarea keeps its whole edge in `fields-underline`, as with a line below alone nobody would see where it begins. The focus and an error look the same in all four.",
    },
    {
      id: "variant",
      title: "One field that differs",
      text: "The `variant` prop of a field wins over the class, and so does a `FieldVariantProvider` around it.",
      code: '<Input variant="outline" aria-label="Find a guest" />',
    },
    {
      id: "surfaces",
      title: "On a card or in the dark",
      text: "The fill and the line are mixed from the colour of the text over what is below the field. So a filled field shows on a muted card too, by day and by night, and in a dark part of a light page.",
    },
  ],
  examples: ["preset-field-switch", "preset-field-all", "preset-field-table"],
  exampleTitles: {
    "preset-field-switch": "One form in all four",
    "preset-field-all": "Side by side",
    "preset-field-table": "Plain fields in a table",
  },
  accessibility:
    "WCAG 1.4.11 asks for a contrast of 3:1 on what marks a field. The line below a filled, an underlined and a plain field has more than that, so it can be found without its fill. The ring of the focus and the red edge of an error are as strong in all four, and in forced colours every field has its whole edge.",
} as const satisfies Item;
