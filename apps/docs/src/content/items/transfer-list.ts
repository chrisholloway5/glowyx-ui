import type { TransferListOwnProps, TransferListPanelOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<TransferListOwnProps> = {
  items: {
    type: "{ value, label, description?, disabled? }[]",
    description:
      "Required. Everything there is, on whichever side, in its usual order. A disabled one stays on its side.",
  },
  value: {
    type: "string[]",
    description: "The chosen values, when you control them. Use it with onValueChange.",
  },
  defaultValue: {
    type: "string[]",
    default: "[]",
    description: "What is chosen at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: string[], details) => void",
    description:
      "Runs when entries come, go or change their place. details has the reason (add, remove or sort), the values it was about, and the event.",
  },
  titles: {
    type: "[start: string, end: string]",
    default: '["Available", "Chosen"]',
    description: "The names of the two lists.",
  },
  actions: {
    type: '"buttons" | "instant"',
    default: '"buttons"',
    description: "Buttons move what is ticked. With instant one press moves an entry.",
  },
  searchable: {
    type: "boolean",
    default: "false",
    description: "Puts a search above each list. It looks in the label and the description.",
  },
  sortable: {
    type: "boolean",
    default: "false",
    description:
      "The order of the chosen ones counts: new ones go to the end, and with buttons people move them up and down. Without it they stand in the order of items.",
  },
  max: {
    type: "number",
    description: "The most that can be chosen. It is written below the list.",
  },
  onSearch: {
    type: "(query: string) => void",
    description:
      "Looks for entries on your server, once people stop typing. Put what is found into items.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "Shows that onSearch is at work.",
  },
  renderItem: {
    type: "(item) => ReactNode",
    description:
      "Draws what stands in a row in place of its label. Text and pictures, and nothing to press.",
  },
  height: {
    type: "number | string",
    default: '"16rem"',
    description: "How high the lists are, with their search.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The text and the rows, which have 32, 36 or 40 pixels.",
  },
  name: {
    type: "string",
    description:
      "The name in the form's data. Each chosen value is sent by itself, in the order of the list.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: { type: "boolean", default: "false", description: "Something has to be chosen." },
  disabled: { type: "boolean", default: "false", description: "Takes both lists out of use." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "It can be read and is sent, but not changed.",
  },
  labels: {
    type: "Partial<TransferListLabels>",
    description:
      "The words, for another language: search, results, all, count, move, up, down, moved, sorted, max, empty, noResults, loading and instant. Most are functions that get the numbers and the title of the list.",
  },
  children: {
    type: "ReactNode",
    description:
      "The parts, to put them in another order or something of yours between them. Default: a panel, the actions and a panel.",
  },
};

const panelRows: PropDocs<TransferListPanelOwnProps> = {
  side: {
    type: '"start" | "end"',
    description: "Required. Which list it shows: what is there, or what is chosen.",
  },
};

export default {
  kind: "component",
  id: "transfer-list",
  title: "Transfer List",
  description: "Moves entries between two lists: what is there and what is chosen.",
  category: "forms",
  keywords: ["dual list", "picklist", "shuttle", "move items", "permissions", "column chooser"],
  imports: ["TransferList"],
  usage:
    'export function Permissions() {\n  return (\n    <TransferList\n      aria-label="Rights"\n      name="rights"\n      items={[\n        { value: "read", label: "Read" },\n        { value: "write", label: "Write" },\n        { value: "publish", label: "Publish" },\n      ]}\n      defaultValue={["read"]}\n    />\n  );\n}',
  examples: [
    "transfer-list-basic",
    "transfer-list-search",
    "transfer-list-order",
    "transfer-list-instant",
    "transfer-list-form",
  ],
  exampleTitles: {
    "transfer-list-search": "With a search and a limit",
    "transfer-list-order": "In an order of their own",
    "transfer-list-instant": "One press moves",
    "transfer-list-form": "In a form",
  },
  size: {
    limit: 4800,
    why: "Two lists with their ticks, counts and searches, moving and sorting between them, a limit that explains itself, and a whole form control.",
  },
  notes: [
    {
      id: "when",
      title: "When to take something else",
      text: "Two lists earn their room when people compare what they have with what is left, or when the order counts. For a handful of choices a checkbox group is quicker, and for a few out of many in little room a combobox.",
    },
    {
      id: "hidden",
      title: "What the search hides",
      text: "An entry that was ticked stays ticked while a search hides it, but only those in sight move: the button says how many. The checkbox above a list ticks what the search shows.",
    },
    {
      id: "server",
      title: "Entries from a server",
      text: "With `onSearch` the first list shows `items` as they are, and what people choose is remembered, also when the next answer leaves it out. What is chosen from the start has to be in `items` too, or it is shown by its value. New ones go to the end then, since the answers have no order that lasts.",
      code: '<TransferList\n  aria-label="People in the team"\n  items={[...team, ...found]}\n  defaultValue={team.map(({ value }) => value)}\n  onSearch={setQuery}\n  loading={isLoading}\n/>',
    },
    {
      id: "narrow",
      title: "Narrow places",
      text: "It measures its own room, not the window's. Below 32rem the lists stand below each other, and the arrows point down and up.",
    },
    {
      id: "sort-instant",
      title: "Order and one press",
      text: "With `sortable` and `instant` together the chosen ones stand in the order in which they were pressed. There are no buttons for up and down, since nothing is ticked.",
    },
  ],
  props: [
    {
      component: "TransferList",
      rows,
      inherits: {
        text: "ref, className and every other attribute of a div go to the element around both lists. In a Field it takes the label and the name from there. See",
        label: "Field",
        href: "/docs/components/field/",
      },
    },
    {
      component: "TransferListPanel",
      rows: { ...panelRows, className: classNameRow },
      inherits: {
        text: "Also takes any div attribute. The rows are those of",
        label: "Listbox",
        href: "/docs/components/listbox/",
      },
    },
    {
      component: "TransferListActions",
      rows: { render: renderRow, className: classNameRow },
      inherits: renderNote("div"),
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      actions: ["buttons", "instant"],
      searchable: ["no", "yes"],
      order: ["original", "sortable"],
      state: ["default", "empty", "full", "invalid", "disabled"],
    },
    except: [
      {
        when: { actions: ["instant"], order: ["sortable"] },
        why: "Without ticks there are no buttons for up and down, so it looks the same.",
      },
      {
        when: { actions: ["instant"], state: ["full"] },
        why: "Only a button shows that nothing more can be added.",
      },
    ],
  },
  keyboard: [
    {
      keys: "Tab",
      action: "From the first list to the buttons and on to the second. Each list is one stop.",
    },
    { keys: "Arrow up, Arrow down", action: "In a list, to the entry before or after." },
    { keys: "Space", action: "Ticks the entry. With instant it moves it." },
    {
      keys: "Enter",
      action:
        "Moves this one entry to the other list, ticked or not. From the search too, which keeps the focus.",
    },
    {
      keys: "Shift with Arrow keys, Home, End or Space",
      action: "Ticks all from the last ticked one to here.",
    },
    { keys: "Ctrl or Command + A", action: "Ticks all that the search shows." },
    { keys: "A to Z", action: "To the next entry that begins with what is typed." },
  ],
  accessibility:
    'Two listboxes with names, in a group that has the name of the whole. The buttons say what they do: "Move 3 to Chosen". What has moved is read aloud with the new count. A button that has nothing left to move gives the focus to the list the entries came from, so it is never lost. Nothing depends on dragging.',
} as const satisfies Item;
