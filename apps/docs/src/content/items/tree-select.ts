import type {
  TreeSelectContentOwnProps,
  TreeSelectLabels,
  TreeSelectOne,
  TreeSelectOwnProps,
  TreeSelectTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow } from "../shared/parts.ts";
import type { PropDocs, PropRow } from "../types.ts";

const rootRows: PropDocs<Omit<TreeSelectOwnProps, "children"> & TreeSelectOne> = {
  options: {
    type: "readonly OptionNode[]",
    required: true,
    description:
      "The options, as { value, label, children?, disabled?, hasChildren? }. No two have the same value. What is below a disabled one can't be chosen either.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Lets people choose several. The value is then a list.",
  },
  value: {
    type: "string | null, or readonly string[]",
    description:
      "What is chosen, when you keep it yourself. null is nothing. In a list a branch stands for all below it, unless linked is off.",
  },
  defaultValue: {
    type: "string | null, or readonly string[]",
    description: "What is chosen at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value) => void",
    description: "Runs with what is chosen now. A list is in the order of the options.",
  },
  selectable: {
    type: '"any" | "leaves"',
    default: '"any"',
    description:
      "Whether a branch can be chosen too, or only what has nothing below it. A press on a branch then opens it.",
  },
  linked: {
    type: "boolean",
    default: "true",
    description: "With multiple: a tick on a branch ticks all below it.",
  },
  returns: {
    type: '"leaves" | "top" | "all"',
    default: '"leaves"',
    description:
      "With multiple, what a branch gives when all below it is ticked: the ends of the branches, the branch in their place, or both.",
  },
  expanded: {
    type: "readonly string[]",
    description: "The values of the open branches. Use with onExpandedChange to control them.",
  },
  defaultExpanded: {
    type: 'number | "all" | readonly string[]',
    default: "0",
    description:
      "The branches that are open at first: how many levels of them, all, or their values. The way to what is chosen opens by itself.",
  },
  onExpandedChange: {
    type: "(expanded: string[]) => void",
    description:
      "Runs with the values of all open branches. A search opens branches of its own, and tells nobody.",
  },
  loadChildren: {
    type: "(option: OptionNode) => Promise<readonly OptionNode[] | undefined>",
    description:
      "Fetches what is below an option with hasChildren and no children, when it is first opened. Return them, or put them into options yourself.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The options are on their way. The popup says so.",
  },
  knownOptions: {
    type: "readonly OptionNode[]",
    description:
      "Options that may be chosen before their branch was loaded, so that the field can show their names.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The field is 32, 40 or 44px high, and a row 28, 32 or 40px.",
  },
  open: {
    type: "boolean",
    description: "Whether the popup is open. Use with onOpenChange to control it.",
  },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it starts open, when you don't control it.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when it opens or closes.",
  },
  name: {
    type: "string",
    description:
      "The name in the form's data. Several values are sent as one entry each. A Field's name wins.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Holds the form back until something is chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read, focused and submitted, but nothing opens.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong, whatever is chosen. In a Field, use the Field's invalid.",
  },
  labels: {
    type: "Partial<TreeSelectLabels>",
    description: "The words, for another language. They are listed below.",
  },
};

const triggerRows: PropDocs<TreeSelectTriggerOwnProps> & Record<"placeholder", PropRow> = {
  placeholder: { type: "ReactNode", description: "Shown while nothing is chosen." },
  display: {
    type: '"chips" | "count" | "path"',
    default: "the name, or chips",
    description:
      'How the choice shows. One: by its name, or with "path" by all names from the top down. Several: as "chips", where a whole branch is one, or as a "count".',
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "Shows a button that empties the field while something is chosen.",
  },
  moreLabel: {
    type: "(count: number) => string",
    default: '"+3"',
    description: "What stands for the chips that don't fit.",
  },
  children: {
    type: "ReactNode",
    description:
      "In place of what is chosen, such as a FieldTriggerValue that holds a name and a picture.",
  },
};

const contentRows: PropDocs<TreeSelectContentOwnProps> & Record<"className", PropRow> = {
  searchable: {
    type: "boolean",
    default: "true",
    description: "Has a search above the tree, which looks through all options that are here.",
  },
  renderLabel: {
    type: "(option: OptionNode, { open: boolean }) => ReactNode",
    description:
      "Draws the label of an option, such as with an icon. Leave out what can be pressed.",
  },
  className: classNameRow,
};

const wordRows: PropDocs<TreeSelectLabels> = {
  search: {
    type: "string",
    default: '"Search"',
    description: "The name and the placeholder of the search.",
  },
  found: {
    type: "(count) => string",
    default: '"12 found"',
    description: "Said once typing in the search rests.",
  },
  more: {
    type: "(shown, total) => string",
    default: '"100 of 1,240 shown. Type more to find the others."',
    description: "Below a search that finds more than it shows.",
  },
  noMatch: {
    type: "string",
    default: '"Nothing found"',
    description: "Nothing has what was typed.",
  },
  empty: {
    type: "string",
    default: '"Nothing to choose from"',
    description: "There are no options.",
  },
  loading: {
    type: "string",
    default: '"Loading"',
    description: "While the options are on their way.",
  },
  retry: {
    type: "string",
    default: '"Not loaded. Try again"',
    description: "In a branch that couldn't be loaded.",
  },
  loadFailed: {
    type: "(option) => string",
    default: '"Norway couldn\'t be loaded"',
    description: "Said when a branch couldn't be loaded.",
  },
  count: {
    type: "(count) => string",
    default: '"3 chosen"',
    description: 'What the field shows with display="count": how many ends of branches.',
  },
  clear: {
    type: "string",
    default: '"Clear"',
    description: "The button that empties the field, read before the field's name.",
  },
};

export default {
  kind: "component",
  id: "tree-select",
  title: "Tree Select",
  description: "Chooses one or several entries of a tree in a dropdown, with search.",
  category: "forms",
  keywords: [
    "hierarchical select",
    "nested select",
    "folder picker",
    "category picker",
    "department picker",
    "tree dropdown",
    "treeview",
  ],
  imports: ["TreeSelect", "TreeSelectContent", "TreeSelectTrigger"],
  usage:
    '<TreeSelect\n  name="folder"\n  options={[\n    {\n      value: "office",\n      label: "Office",\n      children: [\n        { value: "invoices", label: "Invoices" },\n        { value: "contracts", label: "Contracts" },\n      ],\n    },\n    { value: "archive", label: "Archive" },\n  ]}\n>\n  <TreeSelectTrigger aria-label="Move to" placeholder="Choose a folder" />\n  <TreeSelectContent />\n</TreeSelect>',
  examples: [
    "tree-select-basic",
    "tree-select-several",
    "tree-select-path",
    "tree-select-remote",
    "tree-select-returns",
  ],
  exampleTitles: {
    "tree-select-basic": "A folder to move to",
    "tree-select-several": "Departments with their teams",
    "tree-select-path": "Only the ends, with the way there",
    "tree-select-remote": "Branches that load when they are opened",
    "tree-select-returns": "What comes back",
  },
  notes: [
    {
      id: "ticks",
      title: "Whole and mixed branches",
      text: "The ticks are kept at the ends of the branches, whatever `returns` says. So a branch that gets another child while the page is open turns to mixed, and doesn't take the new one for granted. A stored value that names a branch means all that is below it by the time it is read. With `linked={false}` each entry is ticked by itself.",
    },
    {
      id: "search",
      title: "Searching",
      text: "Each word has to be in the label or in one above it, so “garden bulbs” finds the bulbs in the garden. What leads to a match is shown in grey, and all below it can be opened. After the search, the branches are open as before. It shows 100 matches at most, and looks only through branches that are loaded.",
    },
    {
      id: "loading",
      title: "Loading branches",
      text: "Give an option `hasChildren` and no `children`, and `loadChildren` is called when it is first opened. Each branch is fetched once. When that fails, the row says so, and opening it again tries again. Give `knownOptions` for a value whose branch isn't here yet, or the field shows the bare value.",
    },
    {
      id: "large",
      title: "Large trees",
      text: "Only open branches are in the page, and from 200 rows on only those in view. A tree of 10,000 options is fine, as long as `options` stays the same list from one render to the next.",
    },
    {
      id: "which",
      title: "This or something else",
      text: "For options in one level take Select, Searchable Select or Multi Select. For a dozen nested options that people should see at a glance, such as rights, take Checkbox Tree, which stands open on the page.",
    },
  ],
  props: [
    { component: "TreeSelect", rows: rootRows },
    {
      component: "TreeSelectTrigger",
      rows: triggerRows,
      inherits: {
        text: "Also takes the look of a field, such as variant and icon, and every other prop of",
        label: "Field Trigger",
        href: "/docs/components/field-trigger/",
      },
    },
    {
      component: "TreeSelectContent",
      rows: contentRows,
      inherits: {
        text: "Also takes the props of PopoverContent, such as side and align. See",
        label: "Popover",
        href: "/docs/components/popover/",
      },
    },
    { component: "labels", rows: wordRows },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      variant: ["outline", "soft", "plain"],
      display: ["name", "path", "chips", "count"],
      state: ["chosen", "empty", "invalid", "read-only", "disabled"],
    },
    except: [
      {
        when: { display: ["path", "chips", "count"], state: ["empty"] },
        why: "With nothing chosen they look the same.",
      },
      {
        when: { size: ["sm", "lg"], state: ["invalid", "read-only", "disabled"] },
        why: "Drawn in the middle size.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter, Space or Arrow Down", action: "On the field, opens the popup." },
    { keys: "Arrow Down or Enter", action: "In the search, goes to the first match." },
    {
      keys: "Arrow Up, Arrow Down, Home, End",
      action: "Move through the tree. Arrow Up on the first row goes back to the search.",
    },
    {
      keys: "Arrow Right",
      action: "Opens a branch, or goes into it. From right to left it is Arrow Left.",
    },
    { keys: "Arrow Left", action: "Closes a branch, or goes to the one above." },
    { keys: "*", action: "Opens all branches beside this one." },
    {
      keys: "Enter or Space",
      action: "Chooses the row, or ticks it. A single choice closes the popup.",
    },
    {
      keys: "Letters",
      action: "Go on with the search. Without one, they go to the next row that begins with them.",
    },
    { keys: "Escape", action: "Empties the search, and then closes the popup." },
  ],
  accessibility:
    'The field is a button with the role combobox that opens a dialog, and in it stand a search field and a tree. The focus really moves into the tree, so a screen reader says the level, the place and whether a branch is open. One choice is said as selected, several as ticked, and a branch with only some below it as mixed. With `selectable="leaves"` a branch says neither. How many were found, and a branch that couldn\'t be loaded, are spoken. Name it with a FieldLabel, or an `aria-label` on the trigger.',
  motion:
    "The popup opens as every popup does, and the arrow of a branch turns within 120 ms. With reduced motion both happen at once.",
  size: {
    limit: 6_500,
    why: "A field, a search and a tree in one: ticks, branches that load, and rows that are drawn only when in view.",
  },
  variables: [
    {
      name: "--glowyx-tree-select-list-height",
      default: "20rem",
      description: "The most height of the tree before it scrolls.",
      part: "tree-select-scroller",
    },
    {
      name: "--glowyx-tree-select-indent",
      default: "1rem",
      description: "How far each level stands in from the one above it.",
      part: "tree-select-item",
    },
  ],
} as const satisfies Item;
