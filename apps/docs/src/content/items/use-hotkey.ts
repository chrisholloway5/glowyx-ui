import type { UseHotkeyOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseHotkeyOptions> = {
  target: {
    type: "RefObject<Element | null>",
    default: "the page",
    description: "Answers only while the focus is in this element.",
  },
  enabled: { type: "boolean", default: "true", description: "false switches it off." },
  inFields: {
    type: '"auto" | boolean',
    default: '"auto"',
    description:
      "Whether it answers where people type. auto lets through what types nothing and edits nothing, true everything, false nothing.",
  },
  inDialogs: {
    type: "boolean",
    default: "false",
    description: "Answers also while a modal dialog is open that target isn't in.",
  },
  repeat: {
    type: "boolean",
    default: "false",
    description: "Runs again and again while the keys are held.",
  },
  preventDefault: {
    type: "boolean",
    default: "true",
    description: "Keeps the browser from doing what it does with these keys.",
  },
};

export default {
  kind: "hook",
  id: "use-hotkey",
  title: "useHotkey",
  description: "Runs something on a shortcut such as mod+k, on every keyboard layout.",
  category: "hooks",
  keywords: [
    "keyboard shortcut",
    "hotkeys",
    "key binding",
    "cmd k",
    "ctrl s",
    "key sequence",
    "accelerator",
  ],
  imports: ["Button", "useHotkey"],
  usage: `export function SaveButton({ onSave }: { onSave: () => void }) {
  useHotkey("mod+s", onSave);

  return <Button onClick={onSave}>Save</Button>;
}`,
  clientUsage: true,
  examples: ["use-hotkey-basic", "use-hotkey-sequence", "use-hotkey-scoped", "use-hotkey-help"],
  exampleTitles: {
    "use-hotkey-basic": "Opens a search",
    "use-hotkey-sequence": "One key after another",
    "use-hotkey-scoped": "A letter that works only in a list",
    "use-hotkey-help": "One list for the hook and for the help",
  },
  notes: [
    {
      id: "writing-keys",
      title: "How to write the keys",
      text: "`mod` is Command on a Mac and Ctrl elsewhere. Beside it there are `ctrl`, `meta`, `alt` and `shift`, and names such as `escape`, `enter`, `space`, `up` and `f2`. Signs are written as they are: `?`, not `shift+/`. Between the steps of a sequence stands `then`, and people have a second for each.",
      code: `useHotkey("mod+k", openSearch);
useHotkey(["?", "f1"], openHelp);
useHotkey("g then h", goHome);
useHotkey(shortcut, run); // null switches it off`,
    },
    {
      id: "where-people-type",
      title: "Where people type",
      text: "In a text field, `auto` lets Escape, the F keys and shortcuts with Ctrl or Command through, but not those with which people edit, such as `mod+b`, `mod+z` or `mod+left`. A menu or list that has the focus keeps letters, Enter and Space, unless it is the `target` itself. A button keeps Enter and Space. While a word is composed, as in Japanese, nothing fires.",
    },
    {
      id: "twice",
      title: "The same keys twice",
      text: "The component that mounted last answers, so the `mod+s` of a page wins over the one of the app around it. When the page is gone, the app's answers again. A shortcut that may not answer at the moment is passed over.",
    },
    {
      id: "dialogs",
      title: "While a dialog is open",
      text: "Shortcuts of the page behind a modal dialog are silent. For one that belongs to the dialog, pass a `target` inside it, or `inDialogs`.",
    },
    {
      id: "taken",
      title: "Keys that browsers keep",
      text: "A page in a tab never hears `mod+w`, `mod+t` and `mod+n`; in development the console says so. An event on which somebody already called `preventDefault` is left alone.",
    },
    {
      id: "showing-them",
      title: "Show them",
      text: "`hotkeyParts` gives the marks to draw, ⌘ or Ctrl, and `hotkeyAria` the value for `aria-keyshortcuts`. Both take one shortcut, not a sequence. A server doesn't know the keyboard, so ask `isApple` only once `useHydrated` is `true`, as the first example does.",
    },
  ],
  signature:
    "useHotkey(keys: string | readonly string[] | null, handler: (event: KeyboardEvent) => void, options?: UseHotkeyOptions): void",
  parameters: {
    keys: {
      type: "string | readonly string[] | null",
      description:
        'A shortcut such as "mod+k", a sequence such as "g then h", or several of them. null does nothing.',
    },
    handler: {
      type: "(event: KeyboardEvent) => void",
      description: "What to run. It may be a new function in every render.",
    },
    "options.target": options.target,
    "options.enabled": options.enabled,
    "options.inFields": options.inFields,
    "options.inDialogs": options.inDialogs,
    "options.repeat": options.repeat,
    "options.preventDefault": options.preventDefault,
  },
  returns: { type: "void", description: "Nothing. The shortcut goes with the component." },
  accessibility:
    "Every shortcut repeats what something visible does; put `aria-keyshortcuts` on that. Single letters clash with speech input and screen readers (WCAG 2.1.4): give them a `target`, or a setting with which people turn them off or change them.",
  size: {
    limit: 2000,
    why: "It knows what must not fire: text fields, menus that find by letters, focused buttons and modal dialogs, Base UI's among them. It also keeps the presses of a sequence and one listener for all.",
  },
} as const satisfies Item;
