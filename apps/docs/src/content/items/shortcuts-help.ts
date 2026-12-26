import type {
  ShortcutKeysOwnProps,
  ShortcutsHelpContentOwnProps,
  ShortcutsHelpProps,
  ShortcutsHelpTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ShortcutsHelpProps> = {
  open: { type: "boolean", description: "Whether it is open, when you hold that yourself." },
  defaultOpen: {
    type: "boolean",
    default: "false",
    description: "Whether it is open at first.",
  },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description:
      'Called when it is about to open or close. details has the reason, such as "hotkey", "trigger-press" or "escape-key", the event, and cancel(), which leaves it as it is.',
  },
  hotkey: {
    type: "string | readonly string[] | null",
    default: '"?"',
    description:
      "The keys that open it from anywhere but a text field, and close it again. null for none.",
  },
  children: { type: "ReactNode", description: "The trigger, if there is one, and the content." },
};

const triggerProps: PropDocs<ShortcutsHelpTriggerOwnProps> = {
  showOnTouch: {
    type: "boolean",
    default: "false",
    description: "Shows it also where there is only a finger, and most likely no keyboard.",
  },
};

const contentProps: PropDocs<ShortcutsHelpContentOwnProps> = {
  groups: {
    type: "readonly { title: string; items: readonly { keys, label, description? }[] }[]",
    description:
      "Required. The shortcuts, in groups with a title. keys is what ShortcutKeys takes, label says what they do, and description stands below it in smaller type.",
  },
  title: {
    type: "string",
    default: '"Keyboard shortcuts"',
    description: "The heading, and the name of the dialog.",
  },
  search: {
    type: '"auto" | boolean',
    default: '"auto"',
    description: "Whether there is a search field. auto shows one from 12 shortcuts on.",
  },
  columns: {
    type: "1 | 2",
    default: "2",
    description:
      "How many groups stand beside each other where there is room. A group is never broken in two.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "How close the rows stand." },
  footer: {
    type: "ReactNode",
    description: "What stands below the list, such as a switch that turns single letters off.",
  },
  labels: {
    type: "Partial<ShortcutsHelpLabels>",
    description:
      "The words it writes itself: search, results (a function of how many), empty (a function of the query), and or, then and names, as in ShortcutKeys. The close button has closeLabel.",
  },
};

const keysProps: PropDocs<ShortcutKeysOwnProps> = {
  keys: {
    type: "string | readonly string[]",
    description:
      'Required. The shortcut, written as for useHotkey: "mod+shift+p", "g then h", or several that do the same.',
  },
  system: {
    type: '"auto" | "apple" | "other"',
    default: '"auto"',
    description:
      "Whose keys it draws: those of the reader's system, or always those of a Mac, or of the others.",
  },
  labels: {
    type: "Partial<ShortcutKeysLabels>",
    description:
      'or and then, the words between keys, and names, what a screen reader says for a key: { control: "Steuerung" }.',
  },
};

export default {
  kind: "component",
  id: "shortcuts-help",
  title: "Shortcuts Help",
  description: "A dialog that lists an app's keyboard shortcuts, opened with the question mark.",
  category: "navigation",
  keywords: ["keyboard shortcuts", "hotkeys", "cheat sheet", "keys", "help", "key bindings"],
  imports: ["Button", "ShortcutsHelp", "ShortcutsHelpContent", "ShortcutsHelpTrigger"],
  usage:
    'const groups = [\n  {\n    title: "Everywhere",\n    items: [\n      { keys: "mod+k", label: "Find a page" },\n      { keys: "g then h", label: "Go to the start page" },\n    ],\n  },\n];\n\nexport function Help() {\n  return (\n    <ShortcutsHelp>\n      <ShortcutsHelpTrigger render={<Button variant="ghost" />}>Shortcuts</ShortcutsHelpTrigger>\n      <ShortcutsHelpContent groups={groups} />\n    </ShortcutsHelp>\n  );\n}',
  examples: [
    "shortcuts-help-basic",
    "shortcuts-help-search",
    "shortcuts-help-keys-alone",
    "shortcuts-help-switch-off",
  ],
  exampleTitles: {
    "shortcuts-help-search": "Many shortcuts",
    "shortcuts-help-keys-alone": "Keys in a text and in a list",
    "shortcuts-help-switch-off": "Single letters that can be turned off",
  },
  notes: [
    {
      id: "binding",
      title: "It lists, and binds nothing",
      text: "Only the question mark is bound. Your own shortcuts are bound by `useHotkey`, which reads the same words, so one array can feed both, as in the last example.",
    },
    {
      id: "single-letters",
      title: "Single letters need a switch",
      text: "People who speak to their computer set off shortcuts made of one letter by accident. If your app has some, let people turn them off or change them (WCAG 2.1.4). The place for that switch is `footer`. The question mark counts too: give `hotkey` one with a modifier while they are off.",
    },
    {
      id: "systems",
      title: "Mac and the others",
      text: "`mod` is ⌘ on Apple's systems and Ctrl elsewhere. A server can't know which, so it writes Ctrl, and a Mac shows its own keys once the page has woken up. In the dialog they are right from the first moment. A `ShortcutKeys` in a line of text gets a little narrower then. Where that must not be, or to show the keys of both, set `system`: your server can read it from the request's `User-Agent`.",
    },
    {
      id: "touch",
      title: "Without a keyboard",
      text: "Where there is only a finger the trigger is hidden, because a list of keys is of no use there. Set `showOnTouch` if yours has other help in it.",
    },
  ],
  props: [
    { component: "ShortcutsHelp", rows: props },
    {
      component: "ShortcutsHelpTrigger",
      rows: triggerProps,
      inherits: everyPropOf("dialog", "Base UI Dialog.Trigger"),
    },
    {
      component: "ShortcutsHelpContent",
      rows: contentProps,
      inherits: {
        text: "Also takes container, closeLabel and the other props of",
        label: "Dialog's content",
        href: "/docs/components/dialog/",
      },
    },
    { component: "ShortcutKeys", rows: keysProps, inherits: renderNote("span") },
  ],
  size: {
    limit: 4_000,
    why: "Four parts, with the search by name and by key, and the names of the keys for screen readers.",
  },
  // Closed, only its trigger shows, and how it looks open is in the examples.
  variants: null,
  keyboard: [
    {
      keys: "?",
      action:
        "Opens the list, but not while somebody writes in a field. Pressed again it closes the list, also from the empty search field.",
    },
    {
      keys: "Tab, Shift + Tab",
      action: "Move between the search, the list when it scrolls, and the buttons.",
    },
    { keys: "Up and Down arrows", action: "Scroll the list, once it has the focus." },
    {
      keys: "Escape",
      action: "Clears the search, then closes the dialog and gives the focus back.",
    },
  ],
  accessibility:
    'A dialog with a title. Each group is a heading with a description list, so that a meaning and its keys belong together. Keys are read as words, "Control, Shift, P" or "Question mark", and not as signs. How many shortcuts a search has found is said politely.',
  motion:
    "Fades and scales in over 150 ms. With reduced motion on, it appears and disappears at once.",
} as const satisfies Item;
