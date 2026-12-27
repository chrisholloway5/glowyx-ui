import type {
  PromptCommandsEmptyOwnProps,
  PromptCommandsItemOwnProps,
  PromptCommandsOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const commandsProps: PropDocs<PromptCommandsOwnProps<unknown>> = {
  trigger: {
    type: "string",
    description: 'Required. The sign that opens the list, such as "/", "@" or "#".',
  },
  at: {
    type: '"start" | "word"',
    default: '"start" for a slash, else "word"',
    description: "Whether the sign counts only as the first letter, or wherever a word begins.",
  },
  items: {
    type: "readonly Item[] | readonly { label?: string; items: readonly Item[] }[]",
    description:
      "Required. The items, or groups of them with a heading. An item may have an id, a label, a description, an icon, a shortcut, keywords and disabled.",
  },
  onItemClick: {
    type: "(item: Item) => void",
    description: "Called with the item that was chosen, after the text has changed.",
  },
  insert: {
    type: "(item: Item) => string | null",
    default: "the sign and the name",
    description:
      "The text that takes the place of what was typed. null only takes that out, for a command that acts.",
  },
  onQueryChange: {
    type: "(query: string) => void",
    description: "Called with what stands behind the sign, when the list opens and as people type.",
  },
  filter: {
    type: '"rank" | null | ((item: Item, query: string) => boolean)',
    default: '"rank"',
    description:
      "rank finds items by name and keywords and puts the best first. A function answers for each item and keeps the order. null shows all, for a server that searches.",
  },
  limit: { type: "number", default: "50", description: "The most items to draw." },
  loading: {
    type: "boolean",
    default: "false",
    description:
      "Whether results are on their way. Until they are here, Enter takes only what somebody has gone to with the arrow keys or the pointer.",
  },
  itemToStringLabel: {
    type: "(item: Item) => string",
    default: "a text itself, or the item's label",
    description: "The name of an item, which is searched and shown.",
  },
  itemToKeywords: {
    type: "(item: Item) => readonly string[] | undefined",
    default: "the item's keywords",
    description: "Other words that find an item.",
  },
  isItemDisabled: {
    type: "(item: Item) => boolean",
    default: "the item's disabled",
    description: "Whether an item can't be used now. It is dimmed, and the arrow keys pass it.",
  },
  children: {
    type: "(item: Item) => ReactNode",
    description: "Draws one item, as a PromptCommandsItem. It needs no key.",
  },
  renderGroup: {
    type: "(group, rows: ReactNode) => ReactNode",
    description: "Draws a group your own way. Put rows in a PromptCommandsGroup.",
  },
  empty: {
    type: "ReactNode",
    default: "<PromptCommandsEmpty />",
    description: "What stands there when nothing fits. null closes the list then.",
  },
  label: { type: "string", default: '"Suggestions"', description: "The name of the list." },
  size: {
    type: '"sm" | "md" | "lg"',
    default: "that of the PromptInput",
    description: "The size of the rows: 32, 36 or 40px at least. Under a finger they are 44px.",
  },
  labels: {
    type: "Partial<PromptCommandsLabels>",
    description:
      "The words it says itself: opened and results, functions of how many there are, and loading.",
  },
};

const itemProps: PropDocs<PromptCommandsItemOwnProps> = {
  icon: {
    type: "ReactNode",
    default: "the item's icon",
    description: "The picture before the name, in a tile. null leaves it out.",
  },
  description: {
    type: "ReactNode",
    default: "the item's description",
    description: "A line in smaller type below the name. null leaves it out.",
  },
  shortcut: {
    type: "string | null",
    default: "the item's shortcut",
    description: 'Keys that do the same, such as "mod+k". They are only shown.',
  },
  children: { type: "ReactNode", description: "What stands at the end instead of the keys." },
};

const emptyProps: PropDocs<PromptCommandsEmptyOwnProps> = {
  children: {
    type: "ReactNode | ((query: string) => ReactNode)",
    default: '"No results"',
    description: "What to say.",
  },
};

export default {
  kind: "component",
  id: "prompt-commands",
  title: "Prompt Commands",
  description: "A list that opens as you type / or @ in a prompt, for commands, people and files.",
  category: "ai",
  keywords: ["slash commands", "mentions", "at mention", "autocomplete", "suggestions", "tagging"],
  imports: [
    "PromptCommands",
    "PromptInput",
    "PromptInputSubmit",
    "PromptInputTextarea",
    "PromptInputToolbar",
  ],
  usage:
    'const commands = [\n  { label: "summarise", description: "Shorten a text to what matters" },\n  { label: "translate", description: "Into another language" },\n];\n\nexport function Ask() {\n  return (\n    <PromptInput onSubmit={({ text }) => console.log(text)}>\n      <PromptCommands trigger="/" items={commands} label="Commands" />\n      <PromptInputTextarea placeholder="Ask anything, or type / for a command" />\n      <PromptInputToolbar>\n        <PromptInputSubmit />\n      </PromptInputToolbar>\n    </PromptInput>\n  );\n}',
  clientUsage: true,
  examples: [
    "prompt-commands-slash",
    "prompt-commands-mention",
    "prompt-commands-server-search",
    "prompt-commands-command-that-acts",
  ],
  picture: { type: "/" },
  exampleTitles: {
    "prompt-commands-slash": "Commands behind a slash",
    "prompt-commands-mention": "People and files behind an @",
    "prompt-commands-server-search": "Results from a server",
    "prompt-commands-command-that-acts": "A command that acts",
  },
  notes: [
    {
      id: "signs",
      title: "When it opens",
      text: "What counts is the word before the caret. So an address such as user@example.org opens nothing, and nor does and/or. A slash counts only at the start of the text, unless you set `at` to `word`. For several signs put several PromptCommands in one PromptInput. After Escape the list stays closed for that word.",
    },
    {
      id: "mentions",
      title: "A mention that keeps its id",
      text: "The text only has the name. If you need to know which person or file was meant, let `insert` give `null`, keep the item from `onItemClick`, and show it in a PromptInputHeader, where people can take it out again.",
      code: '<PromptCommands\n  trigger="@"\n  items={files}\n  insert={() => null}\n  onItemClick={(file) => setAttached((all) => [...all, file])}\n/>',
    },
    {
      id: "server",
      title: "Search on a server",
      text: "Set `filter` to `null`, so that the server's choice is shown as it comes, and set `loading` while an answer is on its way. `useAsyncOptions` waits for a pause in the typing and drops answers to an older query.",
    },
    {
      id: "button",
      title: "A button for the list",
      text: "Not everybody knows the sign. `usePromptCommands()` works in any component inside the PromptInput, and `openList` types the sign at the caret for them.",
      code: 'function MentionButton() {\n  const { openList } = usePromptCommands();\n  return (\n    <IconButton label="Mention a person" onClick={() => openList("@")}>\n      <AtSign />\n    </IconButton>\n  );\n}',
    },
  ],
  props: [
    {
      component: "PromptCommands",
      rows: commandsProps,
      inherits: {
        text: "Also takes side, align, sideOffset and the other props of PreviewCardContent. More in",
        label: "Preview Card",
        href: "/docs/components/preview-card/",
      },
    },
    { component: "PromptCommandsItem", rows: itemProps, inherits: partsNote },
    { component: "PromptCommandsEmpty", rows: emptyProps },
  ],
  // Closed, nothing of it shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    { keys: "ArrowDown, ArrowUp", action: "Go through the list, and round at its ends." },
    { keys: "Home, End", action: "Go to the first and the last item." },
    {
      keys: "Enter or Tab",
      action: "Chooses the item. With nothing that fits, Enter sends and Tab goes on.",
    },
    { keys: "Ctrl or Cmd + Enter", action: "Sends, also while the list is open." },
    { keys: "Escape", action: "Closes the list and leaves the text." },
    { keys: "Ctrl or Cmd + Z", action: "Takes out what was put in." },
  ],
  accessibility:
    "The focus stays in the text box, which keeps its role: some screen readers take a combobox for a single line. While the list is open the text box names the list and the item that is meant. That it opened, and how many items fit, is read out. Groups are named by their headings. While a word is being composed in Japanese, Chinese or Korean, the list neither opens nor takes Enter.",
  motion:
    "The list fades in and grows a little over 150 ms. With reduced motion it is there at once.",
  size: {
    limit: 4900,
    why: "Reading the word, the keys, the list and what a screen reader hears depend on each other.",
  },
} as const satisfies Item;
