import type { ComboboxContentProps, ComboboxInputProps, ComboboxProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { fieldVariantRow } from "../shared/field-variants.ts";
import { baseUi, everyPropOf } from "../shared/parts.ts";
import { collisionPaddingRow, containerRow, sideOffsetRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const comboboxProps = {
  items: {
    type: "Value[]",
    description:
      "The options as data. Typing filters them, and the list function child renders each one.",
  },
  value: {
    type: "Value | null",
    description:
      "The chosen value, or null for none. A list of values with multiple. Use with onValueChange to control it.",
  },
  defaultValue: {
    type: "Value | null",
    description:
      "The starting value, when you do not control it. When its form resets, it goes back to this.",
  },
  onValueChange: {
    type: "(value: Value | null, details) => void",
    description:
      "Called with the new value when the user chooses an option, and with null when the choice is cleared.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description:
      "Lets the user choose several options. The field doesn't show them: see Several values.",
  },
  itemToStringLabel: {
    type: "(value: Value) => string",
    description:
      "The text of an object: what the field shows and what typing is matched with. Not needed for { value, label }.",
  },
  itemToStringValue: {
    type: "(value: Value) => string",
    description: "What a form submits for an object. Not needed for { value, label }.",
  },
  isItemEqualToValue: {
    type: "(item: Value, value: Value) => boolean",
    description:
      "Whether an option is the chosen one. By default an object must be the very same one, so pass this when the value comes from elsewhere than items.",
  },
  limit: {
    type: "number",
    default: "-1",
    description:
      "The most options the list shows at once. Typing finds the others. -1 shows every match.",
  },
  autoHighlight: {
    type: "boolean",
    default: "true",
    description:
      "Highlights the first match while the user types, so that Enter takes it. With false, Enter takes nothing until the arrow keys or the mouse have highlighted an option.",
  },
  name: {
    type: "string",
    description: "The name the value is submitted under in a form.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Whether something must be chosen before a form is submitted.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Whether the choice is fixed. The list still opens, and a form submits the value.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Whether the whole control is unavailable, buttons included. A form leaves its value out.",
  },
} satisfies Partial<PropDocs<ComboboxProps>>;

const comboboxContentProps = {
  side: sideRow("the list", "the input"),
  sideOffset: { ...sideOffsetRow("the list", "the input"), default: "6" },
  collisionPadding: collisionPaddingRow("the list"),
  container: containerRow("the list"),
} satisfies Partial<PropDocs<ComboboxContentProps>>;

const comboboxInputProps: PropDocs<
  Pick<ComboboxInputProps, "size" | "variant" | "showClear" | "clearLabel" | "triggerLabel">
> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height, the same as Button's: 32, 40 or 44 pixels. The options in the list stay the same size.",
  },
  variant: fieldVariantRow,
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the choice. With multiple, it clears them all.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear selection"',
    description: "Accessible name of the clear button.",
  },
  triggerLabel: {
    type: "string",
    default: '"Show options"',
    description: "Accessible name of the button that opens the list.",
  },
};

export default {
  kind: "component",
  id: "combobox",
  title: "Combobox",
  description: "A select you can type in to filter the options.",
  category: "forms",
  keywords: [
    "autocomplete",
    "typeahead",
    "searchable select",
    "autosuggest",
    "filter",
    "multi select",
  ],
  imports: [
    "Combobox",
    "ComboboxContent",
    "ComboboxEmpty",
    "ComboboxInput",
    "ComboboxItem",
    "ComboboxList",
    "Field",
    "FieldLabel",
  ],
  clientUsage: true,
  usage:
    'const fruits = ["Apple", "Apricot", "Banana"];\n\nexport function FruitCombobox() {\n  return (\n    <Field>\n      <FieldLabel>Fruit</FieldLabel>\n      <Combobox items={fruits}>\n        <ComboboxInput placeholder="e.g. Apple" />\n        <ComboboxContent>\n          <ComboboxEmpty>No fruit found.</ComboboxEmpty>\n          <ComboboxList>\n            {(fruit: string) => (\n              <ComboboxItem key={fruit} value={fruit}>\n                {fruit}\n              </ComboboxItem>\n            )}\n          </ComboboxList>\n        </ComboboxContent>\n      </Combobox>\n    </Field>\n  );\n}',
  examples: ["combobox-basic", "combobox-field", "combobox-multiple", "combobox-objects"],
  notes: [
    {
      id: "several-values",
      title: "Several values",
      text: "With `multiple`, the user ticks as many options as they like, and a form submits them all under the one name. The field itself shows none of them once it is closed, so show the choices beside it. `showClear` adds a button that clears them all. The Multiple example lists them in the field's description and counts them in the placeholder.",
    },
    {
      id: "objects",
      title: "Objects as options",
      text: "Objects of the form `{ value, label }` work as they are: the label is shown and the value is submitted. For any other object, pass `itemToStringLabel`, `itemToStringValue` and `isItemEqualToValue`, or the field shows it as JSON. TypeScript doesn't take the type of the value from `items`, so name it: `<Combobox<Person> items={people}>`. The Objects example has all of it.",
    },
    {
      id: "marks",
      title: "A mark beside a label",
      text: "A mark of a set size that holds text or an icon, such as a circle with initials, needs the class `shrink-0` to keep its width beside a label that wraps; Avatar, Badge, Kbd and icons have it already.",
    },
    {
      id: "client-component",
      title: "Client component",
      text: 'ComboboxList takes a function, so the file that renders a Combobox must be a client component: in Next.js, start it with `"use client"`.',
    },
  ],
  props: [
    {
      component: "Combobox",
      rows: comboboxProps,
      inherits: everyPropOf("combobox", "Base UI Combobox"),
    },
    { component: "ComboboxContent", rows: comboboxContentProps },
    {
      component: "ComboboxInput",
      rows: comboboxInputProps,
      inherits: {
        text: "Every other prop goes to the input; className styles the frame. More on the input in",
        label: "Base UI Combobox",
        href: baseUi("combobox"),
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      value: ["empty", "chosen"],
      state: ["default", "invalid", "disabled"],
    },
  },
  keyboard: [
    {
      keys: "Typing",
      action: "Filters the options. One whose whole name was typed comes first.",
    },
    { keys: "Arrow Down or Arrow Up", action: "Opens the list and moves between options." },
    {
      keys: "Enter",
      action:
        "Chooses the highlighted option: while typing, the first match. If nothing matches, the text is cleared and the form is submitted with an empty value, or with the earlier choice.",
    },
    {
      keys: "Tab",
      action: "Leaves the field. Text that wasn't chosen from the list is cleared.",
    },
    { keys: "Escape", action: "Closes the list. Pressed again, clears the choice." },
  ],
  accessibility:
    "Label the input with FieldLabel or a Label's htmlFor. Put a ComboboxEmpty in the list so people hear when nothing matches. ComboboxGroupLabel names a group of options and must sit inside a ComboboxGroup.",
  motion:
    "The list fades and scales in over 150 ms; with reduced motion it appears at once. It draws every option that matches, so pass limit={50} above a few hundred: on a processor slowed down four times, a list of 10,000 took over three seconds to open without it, and half a second with it.",
  variables: [
    {
      name: "--glowyx-combobox-radius",
      type: "radius",
      default:
        "var(--glowyx-fields-corner, var(--glowyx-radius-field, calc(var(--radius) * 0.875)))",
      description: "The corner of the field.",
      part: "combobox-frame",
    },
    {
      name: "--glowyx-combobox-list-height",
      default: "19.5rem",
      description: "The most height of the open list.",
      part: "combobox-content",
    },
  ],
} as const satisfies Item;
