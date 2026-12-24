import type { NativeSelectProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import type { PropDocs } from "../types.ts";

const nativeSelectProps = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Button's: 32, 40 or 44 pixels.",
  },
  variant: fieldVariantRow,
  placeholder: {
    type: "string",
    description:
      "Shown while nothing is chosen. It can't be chosen itself and is no answer for required. Not with multiple.",
  },
  value: {
    type: "string | null",
    description:
      "The chosen value, when you control it. null shows the placeholder. With multiple, a list of strings.",
  },
  defaultValue: {
    type: "string | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description:
      "Runs when somebody chooses. With multiple it gets a list of strings. A reset doesn't run it.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Draws a list in which several options can be chosen.",
  },
  rows: {
    type: "number",
    default: "4",
    description: "How many lines the list of multiple shows before it scrolls.",
  },
  className: { type: "string", description: "Styles the frame around the select." },
} satisfies Partial<PropDocs<NativeSelectProps>>;

export default {
  kind: "component",
  id: "native-select",
  title: "Native Select",
  description: "The browser's own select in our look: light, and at its best on phones.",
  category: "forms",
  keywords: [
    "select",
    "dropdown",
    "listbox",
    "option",
    "optgroup",
    "mobile select",
    "no javascript",
  ],
  imports: ["Field", "FieldLabel", "NativeSelect", "NativeSelectOption"],
  usage:
    'export function FruitSelect() {\n  return (\n    <Field name="fruit">\n      <FieldLabel>Fruit</FieldLabel>\n      <NativeSelect placeholder="Pick a fruit">\n        <NativeSelectOption value="apple">Apple</NativeSelectOption>\n        <NativeSelectOption value="pear">Pear</NativeSelectOption>\n      </NativeSelect>\n    </Field>\n  );\n}',
  examples: [
    "native-select-basic",
    "native-select-groups",
    "native-select-form",
    "native-select-multiple",
  ],
  exampleTitles: { "native-select-form": "Required in a form" },
  notes: [
    {
      id: "which",
      title: "Native Select or Select",
      text: "Take this one for long lists of plain words, for phones, where the system's own list opens, and for forms that must work before a script has loaded. Take Select when options have icons or descriptions, and Combobox when people should type to find one.",
    },
    {
      id: "read-only",
      title: "It can't be read-only",
      text: "HTML has no read-only select. Disable it, and send the value with a hidden input, since a form leaves out what is disabled.",
      code: '<input type="hidden" name="plan" value="yearly" />\n<NativeSelect aria-label="Plan" value="yearly" disabled>\n  <NativeSelectOption value="yearly">Yearly</NativeSelectOption>\n</NativeSelect>',
    },
    {
      id: "several",
      title: "Several values",
      text: "The browser's list asks for a held key to choose a second option, which many people don't know: say so in the description, as the example does, or take a Checkbox Group for a few options. Read the values with `FormData.getAll`. A Field's `validate` gets only the first.",
    },
  ],
  props: [
    {
      component: "NativeSelect",
      rows: nativeSelectProps,
      inherits: {
        text: "Every other prop goes to the select, and so does ref. See",
        label: "the select element on MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/select",
      },
    },
    {
      component: "NativeSelectGroup",
      rows: {
        label: { type: "string", description: "The name above its options." },
        disabled: {
          type: "boolean",
          default: "false",
          description: "Whether none of its options can be chosen.",
        },
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      kind: ["single", "multiple"],
      state: ["default", "placeholder", "invalid", "disabled"],
    },
    except: [
      {
        when: { kind: ["multiple"], state: ["placeholder"] },
        why: "A list shows its options, so there is no place for a placeholder.",
      },
      {
        when: { kind: ["multiple"], variant: ["plain"] },
        why: "Without an edge nobody would see that the list scrolls.",
      },
    ],
  },
  keyboard: [
    { keys: "Arrow Up or Arrow Down", action: "Chooses the option before or after." },
    { keys: "Letters", action: "Jump to the option that starts with them." },
    { keys: "Space", action: "Opens the list. On a Mac the arrow keys do too." },
    {
      keys: "Ctrl or Cmd + click",
      action: "With multiple, adds an option or takes it away.",
    },
  ],
  accessibility:
    "Everything is the browser's own: the role, the keys and what is read aloud. FieldLabel names it, or a Label's htmlFor. The arrow is hidden from screen readers. The text is 16px on a touch screen, so iOS doesn't zoom in.",
  motion: "The border changes colour over 150 ms; at once with reduced motion.",
} as const satisfies Item;
