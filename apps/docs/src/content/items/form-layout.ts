import type {
  FieldMarkOwnProps,
  FormActionsOwnProps,
  FormGridItemOwnProps,
  FormGridOwnProps,
  FormSectionOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const sectionProps: PropDocs<FormSectionOwnProps> = {
  layout: {
    type: '"stacked" | "aside" | "card"',
    default: '"stacked"',
    description:
      "Where the title stands: above the fields, beside them, or above them on a card. aside is as stacked while the section is narrower than 40rem.",
  },
};

const gridProps: PropDocs<FormGridOwnProps> = {
  columns: { type: "1 | 2 | 3 | 4 | 6", default: "2", description: "The most columns there are." },
  minField: {
    type: "string",
    default: '"11rem"',
    description:
      "The least width of a field, as a CSS length. Where it doesn't fit, a row holds fewer fields.",
  },
  gap: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The space between the fields.",
  },
};

const itemProps: PropDocs<FormGridItemOwnProps> = {
  span: {
    type: 'number | "full"',
    default: "1",
    description: "How many columns it takes. More than there are is the whole row.",
  },
};

const actionsProps: PropDocs<FormActionsOwnProps> = {
  align: {
    type: '"start" | "end" | "between"',
    default: '"start"',
    description:
      "Where the buttons stand. between puts the first at the start and the others at the end, where one on its own stands as well.",
  },
  sticky: {
    type: "boolean",
    default: "false",
    description:
      "Keeps the buttons in view at the bottom while the form is longer than the screen.",
  },
  stackOnPhone: {
    type: "boolean",
    default: "true, or false with sticky",
    description:
      "On a screen under 640px, puts the buttons below each other at full width, in the same order.",
  },
};

const markProps: PropDocs<FieldMarkOwnProps> = {
  kind: {
    type: '"required" | "optional"',
    default: '"optional"',
    description: "What the field is.",
  },
  label: {
    type: "string",
    default: '"(optional)" or "required"',
    description:
      "The words. For optional they are shown; for required, a star is shown and a screen reader reads the words.",
  },
};

export default {
  kind: "component",
  id: "form-layout",
  title: "Form Layout",
  description: "Sections, columns and action rows that keep long forms easy to read.",
  category: "forms",
  keywords: [
    "form section",
    "form grid",
    "columns",
    "form actions",
    "sticky buttons",
    "required mark",
    "optional",
  ],
  imports: [
    "Button",
    "Field",
    "FieldLabel",
    "FormActions",
    "FormGrid",
    "FormSection",
    "FormSectionContent",
    "FormSectionHeader",
    "FormSectionTitle",
    "Input",
  ],
  usage:
    'export function NameSection() {\n  return (\n    <FormSection>\n      <FormSectionHeader>\n        <FormSectionTitle render={<h2 />}>Your name</FormSectionTitle>\n      </FormSectionHeader>\n      <FormSectionContent>\n        <FormGrid>\n          <Field name="first">\n            <FieldLabel>First name</FieldLabel>\n            <Input />\n          </Field>\n          <Field name="last">\n            <FieldLabel>Last name</FieldLabel>\n            <Input />\n          </Field>\n        </FormGrid>\n      </FormSectionContent>\n      <FormActions>\n        <Button type="submit">Save</Button>\n      </FormActions>\n    </FormSection>\n  );\n}',
  examples: [
    "form-layout-aside",
    "form-layout-grid",
    "form-layout-card",
    "form-layout-sticky",
    "form-layout-marks",
  ],
  exampleTitles: {
    "form-layout-aside": "Titles beside the fields",
    "form-layout-grid": "Fields of different widths",
    "form-layout-card": "On a card",
    "form-layout-sticky": "Buttons that stay in view",
    "form-layout-marks": "Marks for optional fields",
  },
  notes: [
    {
      id: "columns",
      title: "How many columns",
      text: "A `FormGrid` goes by its own width and not by the window's, so the same form has two columns on a page and one in a drawer. No field gets narrower than `minField`: a row then holds fewer. For fields of different widths, set `columns={6}` and give each `FormGridItem` a `span`: 2 beside 4, or 3 beside 3. Keep the fields in the order people read them, because that is also the order of Tab.",
    },
    {
      id: "lines",
      title: "Controls on one line",
      text: "The controls of a row line up even when one label takes two lines or one field has a description above its control, and a message stays right under its own control. This works for a `Field` that is a child of `FormGrid` or of a `FormGridItem`. Put a button that belongs beside a control in a `FormGridItem` as well.",
      code: '<FormGrid>\n  <Field name="postcode">\n    <FieldLabel>Postcode</FieldLabel>\n    <Input />\n  </Field>\n  <FormGridItem>\n    <Button variant="outline">Find address</Button>\n  </FormGridItem>\n</FormGrid>',
    },
    {
      id: "sticky",
      title: "Buttons that stick",
      text: "`sticky` buttons stay at the bottom of whatever scrolls, for as long as their parent is in view. So put them straight into the Form, after the sections, and not into a section. A parent with `overflow: hidden` in between stops them. A field that gets the focus is scrolled out from under them. Their fill is the page's background: on another surface, set `--glowyx-form-actions-fill`, for example with the class `[--glowyx-form-actions-fill:var(--card)]`.",
    },
    {
      id: "marks",
      title: "Required or optional",
      text: "Mark only the rarer kind, or people read a mark at every field. In most forms that is `optional`. If you use the star, say above the form what it means. `FieldMark` only draws the mark: the control still needs `required`, or `aria-required` where your own code checks it.",
    },
  ],
  props: [
    { component: "FormSection", rows: sectionProps, inherits: partsNote },
    { component: "FormGrid", rows: gridProps },
    { component: "FormGridItem", rows: itemProps },
    { component: "FormActions", rows: actionsProps },
    { component: "FieldMark", rows: markProps },
  ],
  variants: {
    axes: {
      layout: ["stacked", "aside", "card"],
      columns: [1, 2, 3, 4],
      gap: ["sm", "md", "lg"],
      actions: ["start", "end", "between", "sticky"],
    },
    except: [
      {
        when: { layout: ["aside"], columns: [3, 4] },
        why: "Beside the title there is room for two columns.",
      },
      {
        when: { actions: ["sticky"], columns: [2, 3, 4] },
        why: "Actions stick the same way under any number of columns.",
      },
      {
        when: { actions: ["sticky"], gap: ["sm", "lg"] },
        why: "Actions stick the same way with any gap.",
      },
    ],
  },
  accessibility:
    "A section is a region named by its title, so screen reader users can jump to it. Where the fields answer one question together, such as a delivery address, pass render={<fieldset />}: it is then a group, and its name is read with the first field. Don't do that for every section, or the title is read again and again. Render FormSectionTitle as a heading at the level that fits your page. Columns and stacked buttons never change the order of Tab.",
  variables: [
    {
      name: "--glowyx-form-layout-gap",
      default: "1.5rem",
      description: "The space between the fields of a section.",
      part: "form-section-content",
    },
  ],
} as const satisfies Item;
