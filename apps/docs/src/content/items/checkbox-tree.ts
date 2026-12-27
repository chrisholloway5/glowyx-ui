import type { CheckboxTreeLabels, CheckboxTreeOption, CheckboxTreeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const ownProps: PropDocs<CheckboxTreeOwnProps> = {
  options: {
    type: "readonly CheckboxTreeOption[]",
    description:
      "Required. The options, as { value, label, children?, description?, disabled?, levels? }. No two have the same value.",
  },
  value: {
    type: "readonly string[]",
    description:
      'What is ticked. Use with onValueChange to control it. A branch stands for all below it. With levels each entry is an option and a level, as "invoices:write".',
  },
  defaultValue: {
    type: "readonly string[]",
    default: "[]",
    description: "What is ticked at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Runs with all that is ticked now, in the order of the options. details.cancel() leaves everything as it was.",
  },
  returns: {
    type: '"leaves" | "top" | "all"',
    default: '"leaves"',
    description:
      "What onValueChange and the form get: the ends of the branches, a branch in place of all below it once all is ticked, or both.",
  },
  levels: {
    type: "readonly { value: string; label: string }[]",
    description:
      "Makes it a grid with a column of boxes for each of these, such as read and write.",
  },
  requires: {
    type: "Record<string, string | readonly string[]>",
    description:
      'What needs what: { write: "read" } ticks read with write, and unticks write with read. The names are those of levels, or of options in a tree without them.',
  },
  expandable: {
    type: "boolean",
    default: "true",
    description: "Lets people open and close the branches.",
  },
  expanded: {
    type: '"all" | readonly string[]',
    description: "The values of the open branches. Use with onExpandedChange to control them.",
  },
  defaultExpanded: {
    type: '"all" | readonly string[]',
    default: '"all"',
    description: "The branches that are open at the start.",
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description: "Runs with the values of all open branches.",
  },
  renderLabel: {
    type: "(option, { state, ticked, total }) => ReactNode",
    description:
      "Draws a label of your own. Leave out what can be pressed: the label ticks the box.",
  },
  showCounts: {
    type: "boolean",
    default: "true",
    description: "Shows at each branch how many below it are ticked. The grid never does.",
  },
  name: { type: "string", description: "The name in the form's data. A Field's name wins." },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until something is ticked.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes all of it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "Shows what is ticked, with full contrast. It is submitted, but can't be changed.",
  },
  size: { type: '"sm" | "md" | "lg"', default: '"md"', description: "Rows of 32, 36 or 44px." },
  labels: {
    type: "Partial<CheckboxTreeLabels>",
    description:
      "The words, for another language: count, toggle, box, column, tickedToo and untickedToo.",
  },
};

const option: PropDocs<CheckboxTreeOption> = {
  value: { type: "string", description: "Required. What the value and the form hold for it." },
  label: {
    type: "string",
    description: "Required. Its text. A renderLabel draws it otherwise, and the names keep this.",
  },
  children: {
    type: "readonly CheckboxTreeOption[]",
    description: "What is below it, which makes it a branch. An empty list has no box.",
  },
  description: { type: "ReactNode", description: "A line below the label." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Can't be ticked or unticked, and neither can anything below it.",
  },
  levels: {
    type: "readonly string[]",
    description:
      "With levels: the values of those it has a box for. Default all, or those of the option around it.",
  },
  hasChildren: { type: "boolean", description: "Not used here: all options are on the page." },
};

const words: PropDocs<CheckboxTreeLabels> = {
  count: {
    type: "(ticked, total) => string",
    default: '"3 of 8"',
    description: "At the end of a branch, and read with it.",
  },
  toggle: {
    type: "(option) => string",
    default: '"Parts of Invoices"',
    description: "The name of the arrow that opens and closes a branch.",
  },
  box: {
    type: "(option, level) => string",
    default: '"Invoices, Write"',
    description: "The name of a box in the grid.",
  },
  column: {
    type: "(level) => string",
    default: '"All, Write"',
    description: "The name of the box that ticks a whole column.",
  },
  tickedToo: {
    type: "(names) => string",
    default: '"Read was ticked too"',
    description: "Said when requires has ticked more than was pressed.",
  },
  untickedToo: {
    type: "(names) => string",
    default: '"Write was unticked too"',
    description: "Said when requires has unticked more than was pressed.",
  },
};

export default {
  kind: "component",
  id: "checkbox-tree",
  title: "Checkbox Tree",
  description: "Nested checkboxes on the page, for rights and scopes, where parents tick children.",
  category: "forms",
  keywords: [
    "permissions",
    "nested checkboxes",
    "scopes",
    "roles",
    "indeterminate",
    "permission matrix",
    "access control",
  ],
  imports: ["CheckboxTree"],
  usage:
    '<CheckboxTree\n  aria-label="What this key may do"\n  name="scopes"\n  options={[\n    {\n      value: "orders",\n      label: "Orders",\n      children: [\n        { value: "orders.read", label: "See orders" },\n        { value: "orders.write", label: "Change orders" },\n      ],\n    },\n    { value: "stock", label: "Stock levels" },\n  ]}\n/>',
  examples: [
    "checkbox-tree-basic",
    "checkbox-tree-grid",
    "checkbox-tree-tied",
    "checkbox-tree-locked",
    "checkbox-tree-returns",
  ],
  exampleTitles: {
    "checkbox-tree-basic": "What a key may do",
    "checkbox-tree-grid": "Read, write and delete",
    "checkbox-tree-tied": "One right needs another",
    "checkbox-tree-locked": "A role that can't be changed",
    "checkbox-tree-returns": "A branch in place of its parts",
  },
  notes: [
    {
      id: "value",
      title: "What you get",
      text: 'With `returns="leaves"` a branch is never in the value, only what is ticked below it. So an option that you add to a branch later isn\'t allowed to anybody by itself. With `"top"` it is: a stored `orders` means all of orders, whatever that is by then. Values that aren\'t in `options` are kept and sent, since their options may load later.',
    },
    {
      id: "requires",
      title: "Rights that need others",
      text: '`requires` follows a chain, so with `{ write: "read", delete: "write" }` one press on Delete gives all three. A right can\'t be ticked while one that it needs is disabled and not ticked. The rule holds for what people press. A `value` of yours that breaks it is shown as it is, so check it on the server too.',
    },
    {
      id: "grid",
      title: "The grid",
      text: "An option has a box for each level, unless its `levels` name fewer. The columns get narrower on a phone, and with too many of them the grid scrolls sideways while the names stay. As long as all of it fits, its head stays in view as the page scrolls, below a header that sets `--glowyx-inset-top`.",
    },
    {
      id: "form",
      title: "In a form",
      text: "Each entry of the value is sent under the name, also from a branch that is closed. A disabled option that is ticked is sent too, unlike a disabled checkbox in HTML: it belongs to the role. Only `disabled` on the whole tree sends nothing.",
    },
    {
      id: "which",
      title: "The tree or something else",
      text: "For one level of options take Checkbox List, and for settings with two sides that aren't nested Preference Matrix. For a tree of hundreds of entries take one that opens in a popup.",
    },
  ],
  props: [
    {
      component: "CheckboxTree",
      rows: ownProps,
      inherits: {
        text: "Also takes any div attribute. See",
        label: "HTML's global attributes",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Global_attributes",
      },
    },
    { component: "An option", rows: option },
    { component: "labels", rows: words },
  ],
  size: {
    limit: 4_600,
    why: "The list and the grid, the rules between rights, and the conversion of what is ticked into what is handed out.",
  },
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      layout: ["list", "grid"],
      counts: ["counts", "no counts"],
      state: ["empty", "partly ticked", "read-only", "disabled", "invalid"],
    },
    except: [
      { when: { layout: ["grid"], counts: ["counts"] }, why: "The grid has no counts." },
      {
        when: { size: ["sm", "lg"], state: ["read-only", "disabled", "invalid"] },
        why: "Drawn in the middle size.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the next box, or the arrow of a branch." },
    {
      keys: "Space",
      action: "Ticks the box, or takes the tick off. A mixed branch is ticked whole.",
    },
    { keys: "Enter, Space", action: "On the arrow of a branch: opens or closes it." },
  ],
  accessibility:
    'Checkboxes in nested lists, each list named by its branch, so people read and Tab through it as text. Name the whole with FieldLabel, or with `aria-label`. A branch says that it is mixed, and its count is read with it. In the grid each box has a whole name, "Invoices, Write". What a rule has changed beyond the box that was pressed is spoken: "Read was ticked too".',
  motion: "Branches open within 150 ms. With reduced motion they open at once.",
  variables: [
    {
      name: "--glowyx-checkbox-tree-indent",
      default: "1.5rem",
      description: "How far each level stands in from the one above it.",
      part: "checkbox-tree-name",
    },
  ],
} as const satisfies Item;
