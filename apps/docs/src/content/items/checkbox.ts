import type { CheckboxGroupProps, CheckboxProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const checkboxProps = {
  checked: {
    type: "boolean",
    description: "Whether the box is checked. Use with onCheckedChange to control it.",
  },
  defaultChecked: {
    type: "boolean",
    default: "false",
    description:
      "Whether the box starts checked, when you do not control it. A form reset goes back to it.",
  },
  onCheckedChange: {
    type: "(checked: boolean, details) => void",
    description: "Called when the user checks or unchecks the box.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops the box from being checked or unchecked. A disabled Fieldset around it does so only when the box is in a Field, and a native disabled fieldset never does: pass disabled here, to its group or to its Field.",
  },
  indeterminate: {
    type: "boolean",
    default: "false",
    description: "Shows a dash and is read as mixed. Use it for a box that stands for several.",
  },
  parent: {
    type: "boolean",
    default: "false",
    description:
      "Inside a CheckboxGroup with allValues: checks every option, and is mixed while only some are.",
  },
  name: {
    type: "string",
    description: "The name its value is submitted under in a form.",
  },
  value: {
    type: "string",
    description: "Its value in a CheckboxGroup, and the value submitted when checked.",
  },
} satisfies Partial<PropDocs<CheckboxProps>>;

const checkboxGroupProps = {
  value: {
    type: "string[]",
    description: "The values of the checked boxes. Use with onValueChange to control the group.",
  },
  defaultValue: {
    type: "string[]",
    description:
      "The values checked at the start, when you do not control the group. A form reset goes back to them.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description: "Called when the checked boxes change.",
  },
  allValues: {
    type: "string[]",
    description: "Every value in the group. A box with parent uses it to check them all.",
  },
} satisfies Partial<PropDocs<CheckboxGroupProps>>;

export default {
  kind: "component",
  id: "checkbox",
  title: "Checkbox",
  description:
    "A checkbox with an indeterminate state, and a group a parent checkbox can check all at once.",
  category: "forms",
  keywords: ["check box", "tick box", "checkbox group", "select all", "indeterminate", "terms"],
  imports: ["Checkbox", "Label"],
  usage:
    'export function EmailOptIn() {\n  return (\n    <Label>\n      <Checkbox name="updates" /> Email me about new components\n    </Label>\n  );\n}',
  examples: ["checkbox-basic", "checkbox-group", "checkbox-description", "checkbox-terms"],
  notes: [
    {
      id: "group-in-a-form",
      title: "A group in a form",
      text: "To send a group with a form, put a `name` on its Field: every checked value is sent under it.",
    },
  ],
  props: [
    {
      component: "Checkbox",
      rows: checkboxProps,
      inherits: everyPropOf("checkbox", "Base UI Checkbox"),
    },
    {
      component: "CheckboxGroup",
      rows: checkboxGroupProps,
      inherits: everyPropOf("checkbox-group", "Base UI Checkbox Group"),
    },
  ],
  variants: {
    axes: {
      checked: ["unchecked", "checked", "in part"],
      state: ["default", "invalid", "disabled"],
    },
  },
  keyboard: [{ keys: "Space", action: "Checks or unchecks the box." }],
  accessibility:
    "Name it with an enclosing Label or FieldLabel. When its text holds links, put the whole sentence in one span, or it breaks into columns. Indeterminate is read as mixed. Put a group in a Fieldset with a FieldsetLegend so the group has a name.",
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-checkbox-size",
      default: "1rem",
      description: "The box; what can be pressed around it stays 24px.",
    },
    {
      name: "--glowyx-checkbox-radius",
      type: "radius",
      default: "var(--glowyx-radius-mark, min(calc(var(--radius) / 3), 0.375rem))",
      description: "The corner.",
    },
    {
      name: "--glowyx-checkbox-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around the box.",
    },
    {
      name: "--glowyx-checkbox-mark",
      default: "0.875rem",
      description: "The tick.",
      part: "checkbox-indicator>svg",
    },
    {
      name: "--glowyx-checkbox-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The box and its edge once it is ticked or half ticked. The tick stays `--primary-foreground`.",
    },
  ],
} as const satisfies Item;
