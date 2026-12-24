import type {
  ListboxItemOwnProps,
  ListboxMultiple,
  ListboxOwnProps,
  ListboxSearchOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<ListboxOwnProps<unknown, ListboxMultiple>> = {
  children: { type: "ReactNode", description: "The items, or groups of them." },
  value: {
    type: "Value | null | Value[]",
    description: "What is chosen: one value, or a list with multiple. Use it with onValueChange.",
  },
  defaultValue: {
    type: "Value | null | Value[]",
    default: "null, or []",
    description: "What is chosen at the start, and after a form's reset.",
  },
  onValueChange: {
    type: "(value, details) => void",
    description:
      "Called when people choose something else. details has the reason, item-press or keyboard, and the event.",
  },
  multiple: {
    type: 'boolean | "extended"',
    default: "false",
    description:
      "With true each press adds or takes away one. With extended a click chooses that one alone, Ctrl or Command adds, and Shift takes all in between.",
  },
  onItemAction: {
    type: "(value: Value, details) => void",
    description:
      "Called when somebody opens an item, with Enter or a double click. Without it Enter chooses.",
  },
  selectOnFocus: {
    type: "boolean",
    default: "false",
    description: "The arrow keys choose as they move, when only one can be chosen.",
  },
  clearable: {
    type: "boolean",
    default: "false",
    description: "A press on the only chosen one takes the choice back.",
  },
  isItemEqualToValue: {
    type: "(item: Value, value: Value) => boolean",
    default: "Object.is",
    description: "Says which item a value belongs to. Set it for objects.",
  },
  itemToStringValue: {
    type: "(value: Value) => string",
    description: "What the form gets for a value. Default: the text itself, or an object's value.",
  },
  orientation: {
    type: '"vertical" | "horizontal"',
    default: '"vertical"',
    description: "Whether the items stand below or beside each other.",
  },
  variant: {
    type: '"outline" | "plain"',
    default: '"outline"',
    description: "A box like that of an input, or none, for a side panel.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 32, 36 or 40px.",
  },
  mark: {
    type: '"tick" | "checkbox" | "fill"',
    description:
      "What shows that an item is chosen. Default a tick, with multiple a checkbox, with extended a fill. A horizontal list has no checkboxes.",
  },
  maxHeight: {
    type: "number | string",
    default: '"20rem"',
    description: "How high it gets before it scrolls. none leaves it to what is around it.",
  },
  search: { type: "ReactNode", description: "A ListboxSearch. It stands above the items." },
  query: {
    type: "string",
    description: "What is typed in the search. Use it with onQueryChange.",
  },
  defaultQuery: { type: "string", default: '""', description: "What stands there at the start." },
  onQueryChange: {
    type: "(query: string) => void",
    description: "Called when the text in the search changes.",
  },
  filter: {
    type: "((label: string, query: string) => boolean) | null",
    description:
      "Whether an item shows for what is typed. Default: when it has every word, in any case and without accents. null shows all, for a server that searches.",
  },
  empty: {
    type: "ReactNode",
    default: "<ListboxEmpty />",
    description: "What stands there without any item.",
  },
  name: {
    type: "string",
    description: "The name in the form's data. Each chosen value is sent by itself.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: { type: "boolean", default: "false", description: "Something has to be chosen." },
  disabled: { type: "boolean", default: "false", description: "Dims it and takes it out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read and is sent, but not changed.",
  },
  keysLabel: {
    type: "string",
    description:
      "What screen readers read about the keys of extended. Default: an English sentence.",
  },
  selectedLabel: {
    type: "(count: number) => string",
    description: 'What they hear after a range or all were chosen. Default "5 selected".',
  },
  className: { type: "string", description: "Classes for the box around the list. Yours win." },
};

const itemRows: PropDocs<ListboxItemOwnProps> = {
  value: { type: "Value", description: "What is chosen with it: a text, a number or an object." },
  label: {
    type: "string",
    description:
      "Its name in words, for typing and the search. Default: the text in it. Set it when a component of yours draws the text.",
  },
  icon: { type: "ReactNode", description: "A picture before the text. Screen readers pass it." },
  description: { type: "ReactNode", description: "A second line in smaller text." },
  disabled: {
    type: "boolean",
    default: "false",
    description: "The keys pass it, and it can't be chosen.",
  },
  indicator: {
    type: "ReactNode",
    default: "<ListboxItemIndicator />",
    description:
      "What shows that it is chosen. A ListboxItemIndicator with another icon in it takes the tick's place, null leaves none.",
  },
};

const searchRows: PropDocs<ListboxSearchOwnProps> = {
  resultsLabel: {
    type: "(count: number) => string",
    description: 'What screen readers hear once typing rests. Default "12 results".',
  },
};

const partRows = { render: renderRow, className: classNameRow };

export default {
  kind: "component",
  id: "listbox",
  title: "Listbox",
  description: "A list that is always open, to choose one or many with mouse or keys.",
  category: "forms",
  keywords: [
    "select list",
    "multi select",
    "options",
    "picker",
    "file list",
    "selectable list",
    "choose several",
  ],
  imports: ["Listbox", "ListboxItem"],
  size: {
    limit: 6500,
    why: "Three ways to choose, ranges, typing, a search, a focus that survives every change of the items, and all that a form control has.",
  },
  usage:
    'export function Mailboxes() {\n  return (\n    <Listbox aria-label="Mailbox" name="mailbox" defaultValue="inbox">\n      <ListboxItem value="inbox">Inbox</ListboxItem>\n      <ListboxItem value="drafts">Drafts</ListboxItem>\n      <ListboxItem value="sent">Sent</ListboxItem>\n    </Listbox>\n  );\n}',
  examples: [
    "listbox-basic",
    "listbox-several",
    "listbox-extended",
    "listbox-groups",
    "listbox-search",
    "listbox-horizontal",
  ],
  exampleTitles: {
    "listbox-extended": "Like files in a folder",
    "listbox-groups": "In groups",
    "listbox-search": "With a search",
  },
  notes: [
    {
      id: "text-only",
      title: "Text, and nothing to press",
      text: "Screen readers read an item as one text, and no key reaches a button or a link in it. For rows with a menu or a switch take a list of checkboxes or a table.",
    },
    {
      id: "finger",
      title: "Opening an item with a finger",
      text: "`onItemAction` needs a keyboard or a mouse. Where people come with a phone, put a button beside the list that opens what is chosen.",
    },
    {
      id: "objects",
      title: "Objects as values",
      text: "Two answers of a server hold different objects for the same thing. `isItemEqualToValue` says that they are the same. A value that the items no longer hold stays chosen until you take it out.",
      code: '<Listbox\n  aria-label="Assignee"\n  value={person}\n  onValueChange={setPerson}\n  isItemEqualToValue={(a, b) => a.id === b.id}\n>\n  {people.map((each) => (\n    <ListboxItem key={each.id} value={each}>\n      {each.name}\n    </ListboxItem>\n  ))}\n</Listbox>',
    },
    {
      id: "long",
      title: "Long lists",
      text: "It draws every item, which is fine for a few hundred. For one of many in little room take `Select` or `Combobox`.",
    },
  ],
  props: [
    {
      component: "Listbox",
      rows,
      inherits: {
        text: "style goes to the box around the list too, ref and every other attribute of a div to the list itself. In a Field it takes the label and the name from there. See",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
    { component: "ListboxItem", rows: itemRows, inherits: renderNote("div") },
    { component: "ListboxItemIndicator", rows: partRows, inherits: renderNote("span") },
    { component: "ListboxGroup", rows: partRows, inherits: renderNote("div") },
    { component: "ListboxGroupLabel", rows: partRows, inherits: renderNote("div") },
    { component: "ListboxEmpty", rows: partRows, inherits: renderNote("div") },
    {
      component: "ListboxSearch",
      rows: searchRows,
      inherits: {
        text: "Every prop of SearchField but the text and the look, which are the Listbox's. See",
        label: "Search Field",
        href: "/docs/components/search-field/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["outline", "plain"],
      size: ["sm", "md", "lg"],
      choice: ["one", "several", "extended"],
      mark: ["tick", "checkbox", "fill"],
      orientation: ["vertical", "horizontal"],
      state: ["default", "empty", "invalid", "disabled"],
    },
    except: [
      {
        when: { orientation: ["horizontal"], mark: ["checkbox"] },
        why: "Beside each other the items have no room for boxes.",
      },
      {
        when: { orientation: ["horizontal"], state: ["empty"] },
        why: "An empty list looks the same either way.",
      },
      {
        when: { choice: ["extended"], mark: ["tick", "checkbox"] },
        why: "A list like a file manager's has the fill.",
      },
      {
        when: { state: ["empty"], mark: ["checkbox", "fill"] },
        why: "Without items there is no mark.",
      },
      {
        when: { state: ["empty"], choice: ["several"] },
        why: "Without items there is no choice.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "To the chosen item, or the first one, and out again." },
    {
      keys: "Arrow up, Arrow down",
      action:
        "To the item before or after. In a horizontal list Arrow left and right. With extended they choose it too.",
    },
    { keys: "Home, End", action: "To the first and the last item." },
    { keys: "Page up, Page down", action: "One view of the list up or down." },
    {
      keys: "A to Z",
      action:
        "To the next item that begins with what is typed. The same letter again goes on to the next one with it.",
    },
    { keys: "Space", action: "Chooses the item. With multiple it adds it or takes it away." },
    { keys: "Enter", action: "Opens the item with onItemAction, and chooses it without." },
    {
      keys: "Shift with Arrow keys, Home, End or Space",
      action: "With multiple: chooses all from the last chosen one to here.",
    },
    {
      keys: "Ctrl or Command with Arrow keys",
      action: "With extended: moves and leaves the choice.",
    },
    { keys: "Ctrl or Command + A", action: "With multiple: chooses all that aren't disabled." },
  ],
  accessibility:
    "A listbox with options, and one tab stop. The focus stays on the list and names the item it is at, so it isn't lost when items go or change places. A tap and a screen reader's press add and take away with extended too, since they have no Ctrl. The number of chosen items is read out after a range. Only the list scrolls to an item, never the page. From the search the arrow keys move in the list, and the number of results is read out.",
} as const satisfies Item;
