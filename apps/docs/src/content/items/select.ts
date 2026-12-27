import type {
  SelectContentProps,
  SelectProps,
  SelectTriggerProps,
  SelectValueProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { everyPropOf } from "../shared/parts.ts";
import {
  alignRow,
  collisionPaddingRow,
  containerRow,
  sideOffsetRow,
  sideRow,
} from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const selectProps = {
  items: {
    type: "{ value, label }[]",
    description:
      "The options as data. The trigger shows the chosen option's label, and the list is not rendered until it opens.",
  },
  value: {
    type: "Value",
    description: "The chosen value. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "Value",
    description:
      "The starting value, when you do not control it. The Select goes back to it when its form resets.",
  },
  onValueChange: {
    type: "(value: Value | null, details) => void",
    description: "Called with the new value when the user chooses an option.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Lets the user choose several options. value, defaultValue and onValueChange then hold an array, the trigger lists the chosen labels, and each value is submitted under name.",
  },
  itemToStringLabel: {
    type: "(value: Value) => string",
    description:
      "The text the trigger shows for a value that is an object. Without it the trigger shows JSON, unless the object is { value, label }: then it shows the label.",
  },
  itemToStringValue: {
    type: "(value: Value) => string",
    description:
      "What a form submits for a value that is an object. Without it the form submits JSON, unless the object is { value, label }: then it submits the value.",
  },
  isItemEqualToValue: {
    type: "(item: Value, value: Value) => boolean",
    default: "Object.is",
    description:
      "Tells whether an option is the chosen one. Pass it when value or defaultValue is an object that equals an option but is not the same object, as after a second request to an API.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Stops the user opening the list.",
  },
} satisfies Partial<PropDocs<SelectProps>>;

const selectTriggerProps: PropDocs<Pick<SelectTriggerProps, "size" | "variant">> = {
  size: {
    type: '"sm" | "md" | "default" | "lg"',
    default: '"md"',
    description:
      'The height, the same as Button\'s: 32, 40 or 44 pixels. "default" is another name for "md", for code written for shadcn/ui. The options in the list stay the same size.',
  },
  variant: fieldVariantRow,
};

const selectContentProps = {
  alignItemWithTrigger: {
    type: "boolean",
    default: "true",
    description:
      "Lines the chosen option up with the trigger when opened with a mouse. Set false to open the list below the trigger.",
  },
  side: {
    ...sideRow("the list", "the trigger"),
    description:
      "Which side of the trigger the list opens on. Used when alignItemWithTrigger is false, or when the list can't line up with the trigger. A list opened by touch always uses it.",
  },
  sideOffset: sideOffsetRow("the list", "the trigger"),
  align: alignRow("the list", "the trigger", '"start"'),
  collisionPadding: collisionPaddingRow("the list"),
  container: containerRow("the list"),
} satisfies Partial<PropDocs<SelectContentProps>>;

const selectValueProps = {
  placeholder: {
    type: "ReactNode",
    description: "Shown while nothing is chosen.",
  },
} satisfies Partial<PropDocs<SelectValueProps>>;

export default {
  kind: "component",
  id: "select",
  title: "Select",
  description: "Pick one option, or several, from a list that opens from a button.",
  category: "forms",
  keywords: ["dropdown list", "listbox", "picker", "options", "multi select", "native select"],
  imports: [
    "Select",
    "SelectContent",
    "SelectFieldLabel",
    "SelectItem",
    "SelectTrigger",
    "SelectValue",
  ],
  usage:
    'const fruits = [\n  { value: "apple", label: "Apple" },\n  { value: "pear", label: "Pear" },\n];\n\nexport function FruitSelect() {\n  return (\n    <Select items={fruits}>\n      <SelectFieldLabel>Fruit</SelectFieldLabel>\n      <SelectTrigger>\n        <SelectValue placeholder="Pick a fruit" />\n      </SelectTrigger>\n      <SelectContent>\n        {fruits.map((fruit) => (\n          <SelectItem key={fruit.value} value={fruit.value}>\n            {fruit.label}\n          </SelectItem>\n        ))}\n      </SelectContent>\n    </Select>\n  );\n}',
  examples: ["select-basic", "select-groups", "select-multiple", "select-objects"],
  notes: [
    {
      id: "marks",
      title: "A mark beside a label",
      text: "An icon can stand in the option before its label. For another mark, such as a circle with initials, wrap the mark and the label in a span with the classes `flex items-center gap-2`, and give the mark `shrink-0` to keep its width when the label wraps; Avatar and Badge have it already.",
    },
  ],
  props: [
    {
      component: "Select",
      rows: selectProps,
      inherits: everyPropOf("select", "Base UI Select"),
    },
    { component: "SelectTrigger", rows: selectTriggerProps },
    { component: "SelectContent", rows: selectContentProps },
    { component: "SelectValue", rows: selectValueProps },
  ],
  // A list that lines up with its trigger has no side, so these three would do nothing with a mouse.
  panel: {
    controls: { SelectContent: { side: false, sideOffset: false, align: false } },
  },
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      value: ["empty", "chosen"],
      state: ["default", "invalid", "disabled"],
    },
  },
  keyboard: [
    { keys: "Enter, Space or Arrow Down", action: "Opens the list when the trigger has focus." },
    { keys: "Arrow keys", action: "Move between options." },
    {
      keys: "Typing",
      action:
        "Jumps to the option that starts with the letters typed. While the list is closed, chooses it, unless multiple is set.",
    },
    { keys: "Enter or Space", action: "Chooses the option." },
    { keys: "Escape", action: "Closes the list." },
  ],
  accessibility:
    "Name it with SelectFieldLabel, or with aria-label on SelectTrigger. The trigger is read as a combobox with its value. SelectGroupLabel names a group of options and must sit inside a SelectGroup; shadcn/ui calls that part SelectLabel.",
  motion:
    "The list fades and scales in over 150 ms; with reduced motion it appears at once. With a mouse, the open list lines the chosen option up with the trigger; set alignItemWithTrigger={false} to open it below.",
  variables: [
    {
      name: "--glowyx-select-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner of the field.",
      part: "select-trigger",
    },
    {
      name: "--glowyx-select-item-height",
      default: "revert-layer",
      description: "The least height of a row; by itself a row is as high as its text.",
      part: "select-item",
    },
    {
      name: "--glowyx-select-list-height",
      default: "100dvh",
      description: "The most height of the open list; it never gets higher than the room there is.",
      part: "select-content",
    },
  ],
} as const satisfies Item;
