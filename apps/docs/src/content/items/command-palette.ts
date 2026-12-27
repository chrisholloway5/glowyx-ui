import type {
  CommandPaletteContentOwnProps,
  CommandPaletteListOwnProps,
  CommandPalettePageOwnProps,
  CommandPaletteProps,
  CommandPaletteTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import { containerRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<CommandPaletteProps> = {
  open: { type: "boolean", description: "Whether it is open, when you hold that yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      'Called when it is about to open or close. details has the reason, such as "hotkey", "item-press" or "escape-key", the event, and cancel(), which leaves it as it is.',
  },
  hotkey: {
    type: "string | readonly string[] | null",
    default: '"mod+k"',
    description:
      "The keys that open it from anywhere, a text field too, and close it again. mod is Command on Apple's systems and Ctrl elsewhere. null for none.",
  },
  page: {
    type: "string | null",
    description:
      "The value of the CommandPalettePage that shows, or null for the first list, when you hold it yourself.",
  },
  defaultPage: {
    type: "string | null",
    default: "null",
    description: "The page it begins with, at each opening.",
  },
  onPageChange: {
    type: "(page: string | null) => void",
    description: "Called when another page is about to show, also after closing.",
  },
  children: { type: "ReactNode", description: "The trigger, if there is one, and the content." },
};

const triggerProps: PropDocs<CommandPaletteTriggerOwnProps> = {
  variant: {
    type: '"field" | "button" | "icon"',
    default: '"field"',
    description:
      "field looks like a search field and shows the keys, button is an outlined button, and icon has only the magnifying glass.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height, as Button's: 32, 40 or 44px.",
  },
  label: {
    type: "string",
    default: '"Search"',
    description: "Its name, and the text in it unless it has children.",
  },
};

const listProps: PropDocs<CommandPaletteListOwnProps<unknown>> = {
  itemToPage: {
    type: "(item: Item) => string | null | undefined",
    description:
      "The page that an item leads to, by its value. The palette then goes there and stays open.",
  },
  keepOpen: {
    type: "boolean | ((item: Item) => boolean)",
    default: "false",
    description: "Whether it stays open after a choice: for all items, or a function of the item.",
  },
  placeholder: {
    type: "string",
    default: '"Type a command or search", on a page its title',
    description: "The hint in the field, when the parts are left to the palette.",
  },
  children: {
    type: "ReactNode",
    default: "a CommandInput, a CommandList and a CommandEmpty",
    description: "Command's parts, to draw the items your own way.",
  },
};

const contentProps: PropDocs<
  Omit<CommandPaletteContentOwnProps<unknown>, keyof CommandPaletteListOwnProps<unknown>>
> = {
  title: {
    type: "string",
    default: '"Search and commands"',
    description: "The hidden name of the dialog, and of its field and list.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description:
      "The width, 32, 40 or 48rem, and with it the height of the field and the rows, as Command's.",
  },
  pages: { type: "ReactNode", description: "The CommandPalettePages that its items lead to." },
  closeLabel: {
    type: "string",
    default: '"Close"',
    description: "The name of the button that closes it. It shows only when it has the focus.",
  },
  container: containerRow("the palette"),
  className: {
    type: "string",
    description: "Classes for the panel. The other props go to the Command in it.",
  },
};

const pageProps: PropDocs<
  Omit<CommandPalettePageOwnProps<unknown>, keyof CommandPaletteListOwnProps<unknown>>
> = {
  value: {
    type: "string",
    description: "Required. What itemToPage returns to come here, and what page is while it shows.",
  },
  title: {
    type: "string",
    description: "Required. What the page is about. Its field and its list are named so.",
  },
  backLabel: {
    type: "string",
    default: '"Back"',
    description: "The name of the button that goes back, when the parts are left to the palette.",
  },
};

const commandNote = {
  text: "Also takes items, onItemClick, filter, loading, error, query and the other props of",
  label: "Command",
  href: "/docs/components/command/",
};

export default {
  kind: "component",
  id: "command-palette",
  title: "Command Palette",
  description: "Opens over an app at a key press to find a page or run a command.",
  category: "navigation",
  keywords: ["command menu", "search", "quick open", "launcher", "spotlight", "jump to", "hotkey"],
  imports: ["CommandPalette", "CommandPaletteContent", "CommandPaletteTrigger"],
  clientUsage: true,
  usage:
    'const commands = [{ label: "New project" }, { label: "Invite somebody" }];\n\nexport function Commands({ run }: { run: (command: string) => void }) {\n  return (\n    <CommandPalette>\n      <CommandPaletteTrigger />\n      <CommandPaletteContent items={commands} onItemClick={(command) => run(command.label)} />\n    </CommandPalette>\n  );\n}',
  examples: [
    "command-palette-basic",
    "command-palette-field-trigger",
    "command-palette-pages",
    "command-palette-recent",
    "command-palette-server",
  ],
  exampleTitles: {
    "command-palette-basic": "Pages and commands",
    "command-palette-field-trigger": "In a header, with links",
    "command-palette-pages": "Pages behind a command",
    "command-palette-recent": "Used last comes first",
    "command-palette-server": "Results from a server",
  },
  notes: [
    {
      id: "items",
      title: "Items and their look",
      text: "The items are data, as in Command, and what is said there about `items`, `limit` and a server that searches holds here. Without children the palette draws a field, a list of names and what to say when nothing is found. To draw items with icons, shortcuts or as links, put `CommandInput`, `CommandList` and `CommandEmpty` in it yourself.",
    },
    {
      id: "pages-inside",
      title: "Pages inside",
      text: "An item can lead to a list of its own. Give the list a `CommandPalettePage` in `pages`, and let `itemToPage` say which item leads there. Backspace in the empty field and the back button go back one page. Escape always closes everything. If you draw a page's parts yourself, put a `CommandPaletteBack` in its field.",
      code: '<CommandPaletteContent\n  items={commands}\n  itemToPage={(command) => command.page}\n  pages={\n    <CommandPalettePage value="theme" title="Theme" items={themes}>\n      <CommandInput icon={<CommandPaletteBack />} placeholder="Theme" />\n      <CommandList />\n    </CommandPalettePage>\n  }\n/>',
    },
    {
      id: "choosing",
      title: "What happens after a choice",
      text: "The palette closes, and the focus goes back to where it was. If the command opens a dialog, the focus goes there. A link that is opened in a new tab leaves the palette open, and `keepOpen` does the same for the items you name.",
    },
    {
      id: "one-per-app",
      title: "One for the whole app",
      text: "Put it into the app's layout once. It listens for its keys all the time, but draws and loads nothing of the list before it is opened. While another modal dialog is open it doesn't answer. If you search on a server, wait for `open` before you ask, as the last example does.",
    },
  ],
  props: [
    { component: "CommandPalette", rows: props },
    {
      component: "CommandPaletteTrigger",
      rows: triggerProps,
      inherits: everyPropOf("dialog", "Base UI Dialog.Trigger"),
    },
    {
      component: "CommandPaletteContent",
      rows: { ...contentProps, ...listProps },
      inherits: commandNote,
    },
    {
      component: "CommandPalettePage",
      rows: { ...pageProps, ...listProps },
      inherits: commandNote,
    },
    {
      component: "CommandPaletteBack",
      rows: {
        children: {
          type: "ReactNode",
          default: "an arrow, named Back",
          description: "What stands in the button. An icon needs a name in aria-label.",
        },
      },
      inherits: {
        text: "Takes every prop of",
        label: "Button",
        href: "/docs/components/button/",
      },
    },
  ],
  variants: {
    axes: {
      variant: ["field", "button", "icon"],
      size: ["sm", "md", "lg"],
    },
  },
  keyboard: [
    {
      keys: "Ctrl + K, ⌘ + K on a Mac",
      action: "Opens it from anywhere, a text field too, and closes it again.",
    },
    { keys: "Up and Down arrows", action: "Move the highlight, and go round at the ends." },
    { keys: "Enter", action: "Chooses the highlighted item." },
    { keys: "Backspace", action: "In the empty field of a page, goes back one page." },
    { keys: "Tab", action: "Moves to the back button and to a button that closes the palette." },
    { keys: "Escape", action: "Closes it, from a page too, and gives the focus back." },
  ],
  accessibility:
    "A modal dialog with a hidden title. The focus is in the field from the start, and Command's combobox does the rest. A page has a field of its own, named after it, which takes the focus, so a screen reader says where one is. The trigger tells its keys by aria-keyshortcuts and has room for them before it is known which system it is on, so nothing moves.",
  motion:
    "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
  variables: [
    {
      name: "--glowyx-command-palette-width",
      default: "40rem",
      description: "How wide the window gets.",
      part: "command-palette-content",
    },
    {
      name: "--glowyx-command-palette-trigger-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of the button that looks like a search field.",
      part: "command-palette-trigger",
    },
  ],
} as const satisfies Item;
