import type { UseFieldGroupOptions, UseFieldGroupReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseFieldGroupOptions> = {
  value: {
    type: "string | (string | null)[] | null",
    description: "The value, when you keep it yourself. null is empty.",
  },
  defaultValue: {
    type: "string | (string | null)[] | null",
    default: "empty",
    description: "What it starts with, and goes back to when the form resets.",
  },
  name: {
    type: "string | string[]",
    description:
      "The name in the form's data, or one for each value of a list. The name of a Field around it comes before a single one.",
  },
  required: {
    type: 'boolean | "any"',
    default: "false",
    description:
      'Refuses an empty value, and a list with a gap. "any" takes a list with one value.',
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Takes every part out of use and sends nothing.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description:
      "The parts can be read and focused but not changed. The value is sent, and isn't checked.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks the parts as wrong, whatever the Field says.",
  },
  message: {
    type: "string | ((value) => string | undefined)",
    description: "Why the value can't be sent, or a function that says so. FieldError shows it.",
  },
  form: { type: "string", description: "The id of a form that isn't around the group." },
  focusRef: {
    type: "RefObject<HTMLElement | null>",
    default: "the first part that is empty, else the first",
    description: "The part that takes the focus when the value is wrong or the label is clicked.",
  },
};

const rows: PropDocs<UseFieldGroupReturn> = {
  value: { type: "string | (string | null)[] | null", description: "The value now." },
  setValue: {
    type: "(value) => void",
    description: "Sets the value. It does nothing while you pass value yourself.",
  },
  resets: {
    type: "number",
    description:
      "Counts the resets of the form. Start again with whatever else you keep when it changes, such as half a date.",
  },
  disabled: {
    type: "boolean",
    description: "Whether the group is disabled, by itself, by its Field or by a fieldset.",
  },
  invalid: { type: "boolean", description: "Whether its parts are marked as wrong." },
  rootProps: {
    type: "FieldGroupRootProps",
    description:
      'For the frame: role="group", the label, the description, data-invalid, data-disabled, data-readonly and three handlers.',
  },
  partProps: {
    type: "FieldGroupPartProps",
    description: "For each part: aria-invalid, aria-required, form, disabled and readOnly.",
  },
  inputProps: {
    type: "FieldGroupInputProps",
    description: "For one FieldGroupInput inside the frame.",
  },
};

export default {
  kind: "hook",
  id: "use-field-group",
  title: "useFieldGroup",
  description: "Lets a control made of several inputs act as one inside Field and Form.",
  category: "hooks",
  keywords: [
    "custom input",
    "form control",
    "several inputs",
    "date parts",
    "range",
    "hidden input",
    "required",
    "validation",
  ],
  imports: ["Field", "FieldError", "FieldGroupInput", "FieldLabel", "useFieldGroup"],
  usage:
    'function Price() {\n  const { value, setValue, rootProps, partProps, inputProps } = useFieldGroup({\n    name: ["min", "max"],\n    required: true,\n  });\n  const [min, max] = value;\n\n  return (\n    <div {...rootProps} className="relative">\n      <input\n        {...partProps}\n        aria-label="Lowest"\n        value={min ?? ""}\n        onChange={(event) => setValue([event.target.value, max ?? null])}\n      />\n      <input\n        {...partProps}\n        aria-label="Highest"\n        value={max ?? ""}\n        onChange={(event) => setValue([min ?? null, event.target.value])}\n      />\n      <FieldGroupInput {...inputProps} />\n    </div>\n  );\n}\n\nexport function PriceField() {\n  return (\n    <Field name="price">\n      <FieldLabel>Price</FieldLabel>\n      <Price />\n      <FieldError />\n    </Field>\n  );\n}',
  clientUsage: true,
  examples: ["use-field-group-basic", "use-field-group-two-names", "use-field-group-any"],
  exampleTitles: { "use-field-group-any": "One of two is enough" },
  notes: [
    {
      id: "the-frame",
      title: "The frame and its parts",
      text: "Draw one `FieldGroupInput` in the frame, and give the frame `relative`: the input is one pixel large and would otherwise make a scrolling page longer. The parts are plain inputs or native selects. An `Input` or a `Select` of this library would take the Field for itself. HTML has no read-only select: with `readOnly`, show the value in a read-only input instead. If the frame needs an `onBlur`, `onFocus` or `onKeyDown` of its own, call the one in `rootProps` from it.",
    },
    {
      id: "half-filled",
      title: "When it is half filled",
      text: "Give `null` as the value until all parts are there, and say what is missing in `message`. The form isn't sent then, also when the group isn't required, and the focus goes to the first empty part.",
      code: 'useFieldGroup({\n  value: day && month ? [month, day].join("-") : null,\n  message: day && !month ? "Enter the month too." : undefined,\n});',
    },
    {
      id: "lists",
      title: "Several values under one label",
      text: "With a list of names each value is sent under its own, and an empty one isn't sent. `validate` and `onFormSubmit` get the list as one text with a slash between the values, `09:00/17:00`, under the name of the Field. A server's error goes to that name too.",
    },
  ],
  signature: "useFieldGroup(options?: UseFieldGroupOptions): UseFieldGroupReturn",
  parameters: {
    "options.value": options.value,
    "options.defaultValue": options.defaultValue,
    "options.name": options.name,
    "options.required": options.required,
    "options.disabled": options.disabled,
    "options.readOnly": options.readOnly,
    "options.invalid": options.invalid,
    "options.message": options.message,
    "options.form": options.form,
    "options.focusRef": options.focusRef,
  },
  returns: {
    type: "UseFieldGroupReturn",
    description: "The value, and the props for the frame, its parts and the input in it.",
    rows,
  },
  accessibility:
    "The frame is a group with the Field's label, description and error. Give each part a name of its own with `aria-label`: it is read after the group's. `aria-invalid` and `aria-required` stand on the parts, because a group supports neither; a part that is a button doesn't support `aria-required`, so take it out there. The focus may move between the parts without the Field being checked. Enter in a part sends the form once, also when the form has no submit button and nothing else to fill in.",
  size: {
    limit: 2500,
    why: "It holds a hook and the input that stands for the group: value, checks, focus, Enter, reset and fieldsets for every control of several parts, so that none of them brings its own.",
  },
} as const satisfies Item;
