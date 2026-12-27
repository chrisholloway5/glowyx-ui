import type { FieldTriggerOwnProps, FieldTriggerProps, FieldTriggerValueOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<FieldTriggerOwnProps> = {
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, the same as Select's and Input's: 32, 40 or 44px.",
  },
  variant: {
    type: '"outline" | "soft" | "plain"',
    default: '"outline"',
    description:
      "A border, a soft fill, or neither until it has the focus. A FieldVariantProvider sets it for a whole form.",
  },
  placeholder: {
    type: "ReactNode",
    description:
      "Shows while FieldTriggerValue is empty. Screen readers read it as a hint, not as the value.",
  },
  icon: { type: "ReactNode", description: "An icon before the value. It isn't read." },
  align: {
    type: '"start" | "end"',
    default: '"start"',
    description: "Where the value stands. Take end for amounts.",
  },
  showClear: {
    type: "boolean",
    default: "false",
    description: "Shows a button that clears the value while there is one.",
  },
  onClear: {
    type: "() => void",
    description:
      "Runs when the clear button is pressed. Empty your value in it. The focus then goes to the trigger.",
  },
  clearLabel: {
    type: "string",
    default: '"Clear"',
    description: "The clear button's name, read together with the field's: \"Clear Seat\".",
  },
  popup: {
    type: '"dialog" | "listbox" | "tree" | "grid"',
    default: '"dialog"',
    description: "What opens, for screen readers.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Tells screen readers that a value is needed. FormValue is what checks it.",
  },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Opens nothing, but takes the focus and keeps its contrast.",
  },
  invalid: { type: "boolean", default: "false", description: "Marks the value as wrong." },
};

const buttonProps = {
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  className: {
    ...classNameRow,
    description: "Classes for the frame, added after its own. A width goes here.",
  },
} satisfies Partial<PropDocs<FieldTriggerProps>>;

const valueProps: PropDocs<FieldTriggerValueOwnProps> = {
  chips: {
    type: "readonly string[]",
    description:
      "Several values as small boxes in one row. Those without room are counted at its end.",
  },
  moreLabel: {
    type: "(count: number) => string",
    default: '(count) => "+" + count',
    description: "What stands for the chips without room.",
  },
};

export default {
  kind: "component",
  id: "field-trigger",
  title: "Field Trigger",
  description:
    "The closed look of a select for any popup: a table, a tree, a map or your own list.",
  category: "forms",
  keywords: ["custom select", "picker", "dropdown", "popover select", "tree select", "chips"],
  imports: ["FieldTrigger", "FieldTriggerValue", "Popover", "PopoverContent", "PopoverTrigger"],
  usage:
    'export function SeatPicker({ seat }: { seat: string | null }) {\n  return (\n    <Popover>\n      <PopoverTrigger\n        render={\n          <FieldTrigger aria-label="Seat" placeholder="Choose a seat">\n            <FieldTriggerValue>{seat}</FieldTriggerValue>\n          </FieldTrigger>\n        }\n      />\n      <PopoverContent>{/* Your seats */}</PopoverContent>\n    </Popover>\n  );\n}',
  examples: [
    "field-trigger-basic",
    "field-trigger-table",
    "field-trigger-drawer",
    "field-trigger-form",
  ],
  exampleTitles: {
    "field-trigger-table": "A row of a table",
    "field-trigger-drawer": "Several values from a drawer",
    "field-trigger-form": "Required in a form",
  },
  notes: [
    {
      id: "form",
      title: "In a form",
      text: "It keeps no value and sends nothing. Put `FormValue` around the popover, and spread what it gives you on the trigger: that brings the label, the description and the error of its Field, and `required` is checked. Pass the same ref to `focusRef` and to the PopoverTrigger, so that a wrong value takes the focus to it.",
      code: "<FormValue value={seat} required focusRef={trigger}>\n  {(field) => (\n    <Popover>\n      <PopoverTrigger ref={trigger} render={<FieldTrigger {...field} />} />\n      …\n    </Popover>\n  )}\n</FormValue>",
    },
    {
      id: "value",
      title: "What stands in it",
      text: "`FieldTriggerValue` takes text, `chips`, or anything that isn't a control. An icon that belongs to the field goes in `icon`. When one stands beside words in the value, put the words in a `<span>`, so that a long text ends in dots.",
      code: "<FieldTriggerValue>\n  <Flag country={country} />\n  <span>{country.name}</span>\n</FieldTriggerValue>",
    },
    {
      id: "width",
      title: "As wide as the field",
      text: "In the popover, `--anchor-width` is the width of the field, border included.",
      code: '<PopoverContent className="w-(--anchor-width)">',
    },
    {
      id: "which",
      title: "Which one to take",
      text: "For a plain list of options take Select, or Combobox when people should be able to search it: both bring the list, its keys and the form. Field Trigger is for a popup that isn't a list.",
    },
  ],
  props: [
    {
      component: "FieldTrigger",
      rows: { ...ownProps, ...buttonProps },
      inherits: {
        text: "Every other prop goes to the button. What a button takes is in",
        label: "MDN",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/button",
      },
    },
    { component: "FieldTriggerValue", rows: valueProps },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      content: ["text", "icon and text", "chips"],
      state: ["default", "placeholder", "open", "invalid", "disabled", "read-only"],
    },
    except: [
      {
        when: { content: ["chips"], state: ["placeholder"] },
        why: "Without a value there are none.",
      },
      {
        when: { state: ["open"], size: ["sm", "lg"] },
        why: "The ring of an open one is the same at every size.",
      },
      {
        when: { state: ["open"], content: ["icon and text", "chips"] },
        why: "The ring is the same whatever it holds.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space or Down Arrow", action: "Opens the popup." },
    { keys: "Escape", action: "Closes it. The focus comes back to the trigger." },
    { keys: "Tab", action: "Moves on to the clear button while there is a value." },
  ],
  accessibility:
    "The button has the role `combobox`, whose text is the value, so give it a name: `aria-label`, or a Field with FormValue. Give the popup a title, such as PopoverTitle. The clear button stands beside the trigger and not in it. Chips without room are read all the same.",
  variables: [
    {
      name: "--glowyx-field-trigger-chip-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.75)",
      description: "The corner of a chosen value.",
      part: "field-trigger-chip",
    },
  ],
} as const satisfies Item;
