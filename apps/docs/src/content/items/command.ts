import type {
  CommandEmptyOwnProps,
  CommandInputOwnProps,
  CommandItemTextOwnProps,
  CommandListOwnProps,
  CommandOwnProps,
  CommandShortcutOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const commandProps: PropDocs<CommandOwnProps<unknown>> = {
  items: {
    type: "readonly Item[] | readonly { label?: string; items: readonly Item[] }[]",
    description: "Required. The items, or groups of them with a heading.",
  },
  label: {
    type: "string",
    default: '"Commands"',
    description: "What the search field and the list are called.",
  },
  itemToStringLabel: {
    type: "(item: Item) => string",
    default: "a text itself, or the item's label",
    description: "The name of an item, which is searched and which CommandItemText draws.",
  },
  itemToKeywords: {
    type: "(item: Item) => readonly string[] | undefined",
    description: "Other words that find an item. They count a little less than its name.",
  },
  isItemDisabled: {
    type: "(item: Item) => boolean",
    description: "Whether an item can't be used now. It is dimmed, and the arrow keys pass it.",
  },
  onItemClick: {
    type: "(item: Item, event: MouseEvent) => void",
    description:
      "Called when an item is clicked, or chosen with Enter. The query stays as it is. The event has the modifier keys that were held.",
  },
  query: { type: "string", description: "What is typed in the field, when you hold it yourself." },
  defaultQuery: { type: "string", default: '""', description: "What is in the field at first." },
  onQueryChange: {
    type: "(query: string) => void",
    description: "Called with every change of the query.",
  },
  filter: {
    type: '"rank" | null | ((item: Item, query: string) => boolean)',
    default: '"rank"',
    description:
      "rank finds items by name and keywords and puts the best first. A function answers for each item and keeps the order. null shows all, for a server that searches.",
  },
  limit: {
    type: "number",
    description:
      "The most items to draw, the best ones over all groups. Set it for lists of more than 200.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Whether results are on their way. The last ones stay until then, greyed, also when items is empty in the meantime. The line shows after 150 ms.",
  },
  error: {
    type: "ReactNode",
    description:
      "What went wrong, and perhaps a button to try again. It stands above the list and is read out.",
  },
  highlight: {
    type: '"first" | "none"',
    default: '"first"',
    description:
      "Whether the first item is highlighted by itself, so that Enter takes it. none leaves Enter alone until somebody has gone to an item.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The height of the field, 40, 48 or 56px, and of the rows, 36, 40 or 44px. Under a finger every row is 44px.",
  },
  variant: {
    type: '"plain" | "outline"',
    default: '"plain"',
    description:
      "outline gives it a border and a surface, for a place in a page. plain is for a popover, a dialog or a card.",
  },
  labels: {
    type: "Partial<CommandLabels>",
    description:
      "The words it writes itself: results, a function of how many are shown and how many matched, and loading.",
  },
};

const inputProps: PropDocs<CommandInputOwnProps> = {
  icon: {
    type: "ReactNode",
    default: "a magnifying glass",
    description: "The picture before the text. null for none.",
  },
};

const listProps: PropDocs<CommandListOwnProps<unknown>> = {
  children: {
    type: "(item: Item) => ReactNode",
    default: "a CommandItem with its name",
    description: "Draws one item, as a CommandItem. It needs no key.",
  },
  renderGroup: {
    type: "(group, rows: ReactNode) => ReactNode",
    description:
      "Draws a group your own way: put rows in a CommandGroup, after a CommandGroupLabel. Without it that is done for you.",
  },
};

const textProps: PropDocs<CommandItemTextOwnProps> = {
  children: {
    type: "string",
    default: "the item's name",
    description: "The text whose matching letters are set in heavier type.",
  },
};

const shortcutProps: PropDocs<CommandShortcutOwnProps> = {
  hotkey: {
    type: "string",
    description:
      'The shortcut, such as "mod+k": ⌘ K on Apple\'s systems, Ctrl K elsewhere. Or write the keys as children. It binds nothing.',
  },
};

const emptyProps: PropDocs<CommandEmptyOwnProps> = {
  children: {
    type: "ReactNode | ((query: string) => ReactNode)",
    default: '"No results"',
    description: "What to say when a search has ended and found nothing.",
  },
};

export default {
  kind: "component",
  id: "command",
  title: "Command",
  description: "A search field over a list of commands or pages, worked from the keyboard.",
  category: "navigation",
  keywords: [
    "command menu",
    "command palette",
    "cmdk",
    "search",
    "quick actions",
    "launcher",
    "filter",
    "listbox",
  ],
  imports: [
    "Command",
    "CommandEmpty",
    "CommandInput",
    "CommandItem",
    "CommandItemText",
    "CommandList",
  ],
  clientUsage: true,
  usage:
    'const pages = [\n  { label: "Documents", href: "/documents" },\n  { label: "Settings", href: "/settings" },\n];\n\nexport function PageSearch() {\n  return (\n    <Command variant="outline" label="Pages" items={pages}>\n      <CommandInput placeholder="Find a page" />\n      <CommandList<(typeof pages)[number]>>\n        {(page) => (\n          <CommandItem render={<a href={page.href} />}>\n            <CommandItemText />\n          </CommandItem>\n        )}\n      </CommandList>\n      <CommandEmpty>No page has that name.</CommandEmpty>\n    </Command>\n  );\n}',
  examples: [
    "command-basic",
    "command-pages",
    "command-server",
    "command-popover",
    "command-own-filter",
    "command-footer",
  ],
  exampleTitles: {
    "command-pages": "Links to pages",
    "command-server": "Results from a server",
    "command-popover": "In a popover",
    "command-own-filter": "A filter of your own",
    "command-footer": "A footer with hints",
  },
  notes: [
    {
      id: "items-as-data",
      title: "Items are data",
      text: "Pass the items to Command and draw one of them in `CommandList`. That is what lets the list be ranked, cut and counted. An item is known by its `id`, else by its `value`, else by its name, so give items an `id` when two of a group share a name. The same item may stand in two groups, such as Recent and All.",
    },
    {
      id: "server-search",
      title: "A server that searches",
      text: "Set `filter={null}`, ask your server in `onQueryChange` and pass `loading`. Results of the last query stay until the new ones are here, and the first new one is highlighted, unless somebody has gone to another that is still there. While `loading`, and after an `error`, Enter takes only an item that somebody has gone to, as the first one still belongs to the query before. Let an answer to an older query go: the example aborts its request.",
    },
    {
      id: "typed-items",
      title: "The type of an item",
      text: "`CommandList` can't see which items Command was given. Name their type, and the function's argument has it.",
      code: "<CommandList<Page>>\n  {(page) => <CommandItem>{page.title}</CommandItem>}\n</CommandList>",
    },
    {
      id: "values-in-forms",
      title: "Not a form control",
      text: "Command runs something or leads somewhere. To choose a value that a form sends, use Combobox.",
    },
  ],
  props: [
    { component: "Command", rows: commandProps, inherits: partsNote },
    { component: "CommandInput", rows: inputProps },
    { component: "CommandList", rows: listProps },
    { component: "CommandItemText", rows: textProps },
    { component: "CommandShortcut", rows: shortcutProps },
    { component: "CommandEmpty", rows: emptyProps },
  ],
  size: {
    limit: 6_000,
    why: "Eleven parts, with the search, the highlight that lasts over late results, and the announcements in them.",
  },
  variants: {
    axes: {
      variant: ["plain", "outline"],
      size: ["sm", "md", "lg"],
      state: ["default", "loading", "empty", "error"],
    },
  },
  keyboard: [
    { keys: "Up and Down arrows", action: "Move the highlight, and go round at the ends." },
    {
      keys: "Enter",
      action:
        "Clicks the highlighted item. With Ctrl or ⌘ a link opens in a new tab, as with the mouse.",
    },
    {
      keys: "Escape",
      action: "Clears the query. In a popover or a dialog it closes that instead.",
    },
    { keys: "Home, End, Left and Right arrows", action: "Move in the text, as in any field." },
  ],
  accessibility:
    'The field is a combobox and keeps the focus; the list is a listbox whose groups have names, and aria-activedescendant follows the highlight. The count, an error and "Loading…" are read out half a second after typing rests, also without a CommandStatus. A shortcut is part of an item\'s description and not of its name. Enter that ends a word in Japanese or Chinese chooses nothing.',
  motion: "A line runs under the field while loading. With reduced motion it stands still.",
} as const satisfies Item;
