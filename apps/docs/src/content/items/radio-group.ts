import type { RadioGroupItemProps, RadioGroupProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const radioGroupProps = {
  value: {
    type: "string",
    description:
      "The value of the checked option. Use with onValueChange to control the group. Both keep the type of your values, such as a union of strings.",
  },
  defaultValue: {
    type: "string",
    description:
      "The value checked at the start, when you do not control the group. A form reset goes back to it.",
  },
  onValueChange: {
    type: "(value: string, details) => void",
    description: "Called with the new value when another option is checked.",
  },
  name: {
    type: "string",
    description: "The name the checked value is submitted under in a form.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Stops every option from being checked. A disabled Fieldset around the group does so only when the group is in a Field, and a native disabled fieldset never does: pass disabled here or to its Field.",
  },
  inputRef: {
    type: "React.Ref<HTMLInputElement>",
    description:
      "Moves the focus from code: inputRef.current.focus() goes to the checked option, or to the first enabled one while none is checked. The group's own ref is a div, which can't take the focus.",
  },
} satisfies Partial<PropDocs<RadioGroupProps>>;

const radioGroupItemProps = {
  value: {
    type: "string",
    description: "The value the group holds when this option is checked.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops this option from being checked.",
  },
} satisfies Partial<PropDocs<RadioGroupItemProps>>;

export default {
  kind: "component",
  id: "radio-group",
  title: "Radio Group",
  description: "A set of options where only one can be chosen.",
  category: "forms",
  keywords: ["radio button", "option button", "single choice", "options"],
  imports: [
    "Field",
    "FieldItem",
    "FieldLabel",
    "Fieldset",
    "FieldsetLegend",
    "RadioGroup",
    "RadioGroupItem",
  ],
  usage:
    'export function PlanPicker() {\n  return (\n    <Field>\n      <Fieldset render={<RadioGroup name="plan" defaultValue="pro" />}>\n        <FieldsetLegend>Plan</FieldsetLegend>\n        <FieldItem>\n          <FieldLabel>\n            <RadioGroupItem value="starter" /> Starter\n          </FieldLabel>\n        </FieldItem>\n        <FieldItem>\n          <FieldLabel>\n            <RadioGroupItem value="pro" /> Pro\n          </FieldLabel>\n        </FieldItem>\n      </Fieldset>\n    </Field>\n  );\n}',
  examples: ["radio-group-basic", "radio-group-description"],
  props: [
    {
      component: "RadioGroup",
      rows: radioGroupProps,
      inherits: everyPropOf("radio-group", "Base UI Radio Group"),
    },
    {
      component: "RadioGroupItem",
      rows: radioGroupItemProps,
      inherits: everyPropOf("radio-group", "Base UI Radio"),
    },
  ],
  variants: { axes: { value: ["empty", "chosen"], state: ["default", "invalid", "disabled"] } },
  keyboard: [
    { keys: "Tab", action: "Moves into the group, to the checked option." },
    { keys: "Arrow keys", action: "Move to the next or previous option and check it." },
    { keys: "Space", action: "Checks the focused option." },
  ],
  accessibility:
    "Name the group with a Fieldset's FieldsetLegend, and each option with an enclosing FieldLabel or Label.",
  motion: "Colours change over 150 ms; at once with reduced motion.",
  variables: [
    {
      name: "--glowyx-radio-group-size",
      default: "1rem",
      description: "The circle of a choice; what can be pressed around it stays 24px.",
      part: "radio-group-item",
    },
    {
      name: "--glowyx-radio-group-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around the circle.",
      part: "radio-group-item",
    },
    {
      name: "--glowyx-radio-group-mark",
      default: "0.5rem",
      description: "The dot of the chosen one.",
      part: "radio-group-dot",
    },
    {
      name: "--glowyx-radio-group-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The circle and its edge once it is chosen. The dot stays `--primary-foreground`.",
      part: "radio-group-item",
    },
  ],
} as const satisfies Item;
