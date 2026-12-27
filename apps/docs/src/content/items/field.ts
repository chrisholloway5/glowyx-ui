import type { FieldErrorProps, FieldProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const fieldProps = {
  invalid: {
    type: "boolean",
    description: "Marks the field invalid: its control turns red and its FieldError shows.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Disables the control inside and dims its label.",
  },
  name: {
    type: "string",
    description:
      "The name the control's value is submitted under in a form. It goes before the control's own `name`.",
  },
  validationMode: {
    type: '"onSubmit" | "onBlur" | "onChange"',
    default: '"onSubmit"',
    description:
      "When the field first checks its constraints, such as required. onSubmit works only inside a Form. In onBlur an error can appear as a person presses the submit button and move it from under the click: leave room for it, or keep the default.",
  },
} satisfies Partial<PropDocs<FieldProps>>;

const fieldErrorProps = {
  match: {
    type: 'boolean | "valueMissing" | "typeMismatch" | \u2026',
    description:
      "Without match, the error shows whenever its Field is invalid, whether from the invalid prop or a failed constraint. Give match a constraint name to show it for that failure only.",
  },
} satisfies Partial<PropDocs<FieldErrorProps>>;

export default {
  kind: "component",
  id: "field",
  title: "Field",
  description:
    "Wires a control to its label, description and error message, and groups controls in a fieldset.",
  category: "forms",
  keywords: [
    "form field",
    "form control",
    "validation",
    "error message",
    "helper text",
    "fieldset",
  ],
  imports: ["Button", "Field", "FieldDescription", "FieldError", "FieldLabel", "Form", "Input"],
  clientUsage: true,
  usage:
    'export function Receipts() {\n  return (\n    <Form onFormSubmit={(values) => console.log(values.email)}>\n      <Field name="email">\n        <FieldLabel>Email</FieldLabel>\n        <Input type="email" required />\n        <FieldDescription>We send receipts here.</FieldDescription>\n        <FieldError>Enter your email address.</FieldError>\n      </Field>\n      <Button type="submit">Save</Button>\n    </Form>\n  );\n}',
  picture: { example: "field-error", press: "Send receipts here" },
  examples: ["field-basic", "field-error", "field-fieldset", "field-terms", "field-several"],
  notes: [
    {
      id: "when-errors-show",
      title: "When an error shows",
      text: 'Put your Fields in a Form. On submit it checks every constraint, such as `required` or `type="email"`, shows the FieldError of each wrong Field and focuses the first. Its button needs `type="submit"`, because a Button is `type="button"` unless you say so.',
    },
    {
      id: "plain-form",
      title: "In a plain form",
      text: 'Without Form, a submit never shows a FieldError: people get only the browser\'s own message, and with `noValidate` they get none. `validationMode="onBlur"` shows a wrong value when the person leaves the field, and `"onChange"` shows it while they type. In both, a required field nobody has typed in still shows nothing.',
    },
    {
      id: "own-checks",
      title: "Your own checks",
      text: "Set `invalid` to show the FieldError yourself. A screen reader doesn't announce an error that appears this way: it is read only when the person comes back to the control. For what a server says after a submit, use the `errors` of Form, which a screen reader does read. Its page says how.",
    },
    {
      id: "several-controls",
      title: "Several controls",
      text: "A Field has one name, one label and one check, so it is for one control. Give each a Field of its own, also each Checkbox and Switch. A Radio Group or Checkbox Group is one control: put each of its options in a FieldItem, with a FieldLabel around it. Two controls in one Field are sent under the same name, and only the last is checked. In development, the console says so.",
    },
    {
      id: "long-descriptions",
      title: "Lists in a description",
      text: "FieldDescription is a paragraph, and HTML allows no list or second paragraph inside one. Pass `render={<div />}` for those.",
    },
    {
      id: "disabled-fieldset",
      title: "A disabled Fieldset",
      text: "`<Fieldset disabled>` stops the controls in it. Checkbox, Radio Group, Switch and Slider each need a Field around them for that: without one they can still be changed, though the form doesn't send them. A native `<fieldset disabled>` doesn't stop those four, in a Field or not.",
    },
  ],
  props: [
    { component: "Field", rows: fieldProps, inherits: everyPropOf("field", "Base UI Field") },
    {
      component: "FieldError",
      rows: fieldErrorProps,
      inherits: everyPropOf("field", "Base UI Field"),
    },
  ],
  variants: { axes: { description: [true, false], state: ["default", "invalid", "disabled"] } },
  accessibility:
    "FieldLabel names the control. FieldDescription and FieldError are read after its name. Only a Switch in a FieldItem needs help with that: give the FieldDescription an id and pass it to the Switch as aria-describedby. In a label that holds links, put the whole sentence in one span: see Label.",
  variables: [
    {
      name: "--glowyx-field-gap",
      default: "0.375rem",
      description: "Between label, control and message.",
    },
  ],
} as const satisfies Item;
