import type { SchemaFormFieldsOwnProps, SchemaFormOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const fieldsRows: PropDocs<SchemaFormFieldsOwnProps> = {
  fields: {
    type: "(FormFieldSpec | FormSectionSpec)[]",
    description:
      "The fields in order, and sections as { title, description, fields }. Plain JSON, so it can come from a server.",
  },
  values: {
    type: "Record<string, unknown>",
    description: "The answers by name, when you keep them yourself.",
  },
  defaultValues: {
    type: "Record<string, unknown>",
    description: "What the fields begin with, and go back to when the form is reset.",
  },
  onValuesChange: {
    type: "(values, { name }) => void",
    description:
      "Runs at each change with all answers, also of hidden fields, and the name of the one that changed.",
  },
  controls: {
    type: "Record<string, ComponentType>",
    description:
      "Kinds of your own: any component that takes name, value and onValueChange. One with the name of a built-in kind takes its place. Keep the object outside of your component.",
  },
  columns: {
    type: "1 | 2",
    default: "1",
    description: "The most fields beside each other. Where they don't fit there is one.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height of the controls: 32, 40 or 44 pixels.",
  },
  sectionLayout: {
    type: '"stacked" | "aside" | "card"',
    default: '"stacked"',
    description: "Where a section's title stands: above its fields, beside them, or on a card.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    description:
      "Makes the sections' titles headings of this level. Default: plain text, which names the section.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes all fields out of use.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows the answers, and lets nobody change them. The button is gone.",
  },
  labels: {
    type: "{ required, optional, choose, none, more, atLeast, atMost, failed }",
    description:
      "The words the form writes itself, for another language. atLeast and atMost get a number and give the message; failed stands above the button when onSubmit fails without a reason.",
  },
};

const ownRows: Omit<PropDocs<SchemaFormOwnProps>, keyof SchemaFormFieldsOwnProps> = {
  onSubmit: {
    type: "(values, { signal }) => void | Promise<FormResult | void>",
    description:
      "Runs once every field is right, with the answers of the fields that show. The button loads until its promise settles. Give back { ok: false, errors } to show what a server said. Without it the browser sends the form itself.",
  },
  errors: {
    type: "Record<string, string>",
    description: "What is wrong with single fields, by name, when you send the form yourself.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows the button at work, when you send the form yourself.",
  },
  submitLabel: { type: "string", default: '"Save"', description: "The text of the button." },
  actions: { type: "ReactNode", description: "More buttons, after the one that sends the form." },
  children: {
    type: "ReactNode",
    description: "Stands between the fields and the buttons, such as a note on what comes next.",
  },
};

export default {
  kind: "component",
  id: "schema-form",
  title: "Schema Form",
  description: "Draws a whole form from a list of its fields, with your own controls where needed.",
  category: "forms",
  keywords: ["json form", "dynamic form", "form generator", "auto form", "custom fields"],
  imports: ["SchemaForm"],
  clientUsage: true,
  usage:
    'const fields = [\n  { name: "name", label: "Name", required: true },\n  { name: "email", label: "Email", kind: "email" },\n];\n\nexport function Contact() {\n  return <SchemaForm fields={fields} onSubmit={(values) => console.log(values)} />;\n}',
  examples: [
    "schema-form-basic",
    "schema-form-custom",
    "schema-form-conditions",
    "schema-form-sections",
    "schema-form-builder",
  ],
  exampleTitles: {
    "schema-form-custom": "Controls of your own",
    "schema-form-conditions": "Questions that appear",
    "schema-form-sections": "Sections in two columns",
    "schema-form-builder": "What a form builder hands over",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "It is for forms that nobody knows while the app is written: the fields a customer adds, a survey, what a form builder saved. If you know the fields, write them out with Form and Field. That is as short, the types check it, and every detail is yours.",
    },
    {
      id: "fields",
      title: "What a field can say",
      text: "Each has a `name` and a `label`. The kinds are `text`, `email`, `tel`, `url`, `textarea`, `number`, `select`, `radio`, `checkbox`, `switch` and `checkboxes`; `choice` takes radio buttons for up to four options and a select for more. `required`, `min`, `max`, `step`, `maxLength` and `pattern` with a `patternMessage` are checked, and `min` and `max` count the ticks of `checkboxes`. A kind that nobody knows shows as a text field, and the console says so while you develop.",
      code: '{\n  name: "plate",\n  label: "Number plate",\n  description: "Without spaces.",\n  pattern: "[A-Z0-9]{2,8}",\n  patternMessage: "Use capital letters and numbers.",\n  autoComplete: "off",\n  span: "full",\n}',
    },
    {
      id: "controls",
      title: "Your own controls",
      text: "Any component that takes `name`, `value` and `onValueChange` is a control: most of this library's are, and none of them is loaded unless you pass it. It also gets `required`, `disabled`, `readOnly`, `size`, `placeholder` and `aria-invalid`, and whatever stands in the field's `props`. Without an answer its value is `null`, or the field's `defaultValue`.",
      code: "const controls = { date: DatePicker, phone: PhoneInput };\n\n<SchemaForm fields={fields} controls={controls} />",
    },
    {
      id: "conditions",
      title: "Questions that depend on others",
      text: "`showIf` takes the conditions a Query Builder makes. A hidden field isn't checked and isn't in the values you get, and what was typed comes back with it. A question that asks for the answer of a hidden one counts it as empty. On a server, `shownFormFields` tells which fields you have to insist on.",
      code: 'for (const { name, required } of shownFormFields(fields, values)) {\n  if (required && !values[name]) errors[name] = "Fill in this field.";\n}',
    },
    {
      id: "errors",
      title: "Errors from a server",
      text: "Return them from `onSubmit` by the names of the fields. Each stands at its field, and the first one gets the focus. One for a name that no field has stands above the button, so none gets lost. A reset of the form takes them all away.",
      code: 'onSubmit={async (values) => {\n  const reply = await save(values);\n  return reply.taken ? { ok: false, errors: { email: "This address is taken." } } : { ok: true };\n}}',
    },
    {
      id: "own-form",
      title: "In a form of yours",
      text: "`SchemaFormFields` draws the fields alone, for a Form with other fields around them. The answers go with the form's data.",
      code: '<Form onFormSubmit={save}>\n  <Field name="title">…</Field>\n  <SchemaFormFields fields={customFields} />\n  <Button type="submit">Save</Button>\n</Form>',
    },
  ],
  props: [
    {
      component: "SchemaForm",
      rows: { ...fieldsRows, ...ownRows, className: classNameRow },
      inherits: {
        text: "ref and every other prop go to",
        label: "Form",
        href: "/docs/components/form/",
      },
    },
    { component: "SchemaFormFields", rows: { ...fieldsRows, className: classNameRow } },
  ],
  size: {
    limit: 3600,
    why: "It draws twelve kinds of fields with their checks, sections and conditions, and sends the form.",
  },
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      columns: [1, 2],
      sections: ["none", "stacked", "aside"],
      state: ["default", "invalid", "submitting", "disabled", "read-only"],
    },
    except: [
      { when: { sections: ["aside"], columns: [2] }, why: "Beside its title there is one column." },
    ],
  },
  accessibility:
    "Every field is a Field with its label, hint and error, and a group of radio buttons or checkboxes is a fieldset with a legend. A section is a region named by its title. After a try to send, the focus goes to the first field that is wrong. When a question appears, a short message says so and the focus stays. The rarer of required and optional is marked in text. Name the form with aria-label or aria-labelledby.",
  motion:
    "A question that appears opens over 150 ms with a light fade. With reduced motion it is there at once.",
} as const satisfies Item;
