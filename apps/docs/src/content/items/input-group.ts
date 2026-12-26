import type {
  InputGroupAddonOwnProps,
  InputGroupButtonOwnProps,
  InputGroupOwnProps,
  InputGroupTextareaProps,
  InputGroupTextOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const groupProps: PropDocs<InputGroupOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height, the same as Button's: 32, 40 or 44 pixels. The text and the buttons inside follow it.",
  },
  variant: fieldVariantRow,
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Takes the input, its buttons and its selects out of use. A disabled Field does the same.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description:
      "The input can be read and copied but not changed. Buttons are disabled, but for those with keepEnabled.",
  },
};

const addonProps: PropDocs<InputGroupAddonOwnProps> = {
  align: {
    type: '"start" | "end" | "top" | "bottom"',
    default: '"start"',
    description: "Before or after the input, or in a row of its own above or below it.",
  },
  divided: {
    type: "boolean",
    default: "false",
    description: "Draws a line between the addon and the input.",
  },
};

const textProps: PropDocs<InputGroupTextOwnProps> = {
  decorative: {
    type: "boolean",
    default: "false",
    description: "Hides the text from screen readers. Without it they read it with the input.",
  },
};

const buttonProps: PropDocs<InputGroupButtonOwnProps> = {
  variant: {
    type: '"default" | "secondary" | "outline" | "ghost" | "destructive" | "link"',
    default: '"ghost"',
    description: "How much the button stands out.",
  },
  iconOnly: {
    type: "boolean",
    default: "false",
    description: "Makes it a square for one icon. Give it an aria-label then.",
  },
  keepEnabled: {
    type: "boolean",
    default: "false",
    description: "Leaves it usable while the group is read-only, for a button that copies.",
  },
};

const controlProps: PropDocs<Pick<InputGroupTextareaProps, "onValueChange" | "autoGrow">> = {
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Runs at each change, with the text.",
  },
  autoGrow: {
    type: "boolean",
    default: "false",
    description: "Only InputGroupTextarea: it grows with its text.",
  },
};

export default {
  kind: "component",
  id: "input-group",
  title: "Input Group",
  description: "One frame around an input with icons, text, buttons or a select at its sides.",
  category: "forms",
  keywords: [
    "input with icon",
    "input addon",
    "prefix",
    "suffix",
    "adornment",
    "search field",
    "textarea toolbar",
  ],
  imports: ["Field", "FieldLabel", "InputGroup", "InputGroupAddon", "InputGroupInput"],
  usageImports: [{ from: "lucide-react", names: ["Search"] }],
  usage:
    'export function SearchField() {\n  return (\n    <Field>\n      <FieldLabel>Search</FieldLabel>\n      <InputGroup>\n        <InputGroupAddon>\n          <Search aria-hidden="true" />\n        </InputGroupAddon>\n        <InputGroupInput type="search" />\n      </InputGroup>\n    </Field>\n  );\n}',
  picture: { example: "input-group-text" },
  examples: [
    "input-group-basic",
    "input-group-text",
    "input-group-button",
    "input-group-select",
    "input-group-textarea",
    "input-group-loading",
  ],
  exampleTitles: {
    "input-group-text": "Text before and after",
    "input-group-loading": "While a name is checked",
  },
  notes: [
    {
      id: "order",
      title: "Place and order",
      text: "`align` decides where an addon stands, wherever you write it. The Tab key goes by the order in the code, so write the parts as they are read: what stands before the input first, what stands after it last.",
    },
    {
      id: "narrow",
      title: "Where it is narrow",
      text: "The input never gets less than 6rem or a third of the frame. When the parts beside it leave less, they move to a line of their own in the same frame.",
    },
    {
      id: "select",
      title: "A select inside",
      text: "A Select or a Native Select in an addon loses its border and takes the height of a button. It is a field of its own: give it its own `name` and `aria-label`. The Field's label, name and error stay with the input. A read-only group doesn't lock a Select: give it `readOnly` too.",
    },
    {
      id: "button-group",
      title: "Input Group or Button Group",
      text: "In an Input Group everything stands inside the input's frame. Button Group puts an input and full-size buttons side by side, each with a border of its own.",
    },
  ],
  props: [
    { component: "InputGroup", rows: groupProps, inherits: partsNote },
    { component: "InputGroupAddon", rows: addonProps },
    { component: "InputGroupText", rows: textProps },
    {
      component: "InputGroupButton",
      rows: buttonProps,
      inherits: {
        text: "Also takes every prop of Button but size, loading among them. See",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
    {
      component: "InputGroupInput and InputGroupTextarea",
      rows: controlProps,
      inherits: {
        text: "Also take every prop of Input and Textarea but size and variant, which are the group's. See",
        label: "Input",
        href: "/docs/components/input/",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      addon: [
        "none",
        "icon start",
        "icon end",
        "text start",
        "text end",
        "button end",
        "both sides",
        "top bar",
        "bottom bar",
      ],
      state: ["default", "filled", "invalid", "disabled", "read-only", "loading"],
    },
    except: [
      {
        when: {
          state: ["loading"],
          addon: [
            "none",
            "icon start",
            "text start",
            "text end",
            "button end",
            "top bar",
            "bottom bar",
          ],
        },
        why: "The spinner stands where an icon does, at the end.",
      },
      {
        when: { addon: ["top bar", "bottom bar"], state: ["filled", "read-only"] },
        why: "A bar changes nothing about these states of a textarea.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Moves through the input and the buttons in the order of the code." },
  ],
  accessibility:
    'The group has no role: the label names the input, as with a plain Input. An InputGroupText is added to the input\'s description, so "kg" is read with the question. A press on an icon or a text goes to the input. Give each button with only an icon an aria-label, and hide icons with aria-hidden.',
  motion: "Borders and fills change colour over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-input-group-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner.",
    },
    {
      name: "--glowyx-input-group-gap",
      default: "0.5rem",
      description: "The space between the field and what stands beside it.",
    },
  ],
} as const satisfies Item;
