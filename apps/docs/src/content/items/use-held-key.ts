import type { UseHeldKeyOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseHeldKeyOptions> = {
  target: {
    type: "RefObject<Element | null>",
    default: "the page",
    description: "Counts only while the focus is in this element.",
  },
  inFields: {
    type: "boolean",
    default: "false",
    description:
      "Counts a key also while the focus is where people type. Shift, Alt, Ctrl and Command always count there.",
  },
  enabled: {
    type: "boolean",
    default: "true",
    description: "false listens to nothing and answers false.",
  },
  onChange: {
    type: "(held: boolean) => void",
    description:
      "Called at each change. Each true is followed by a false, also when the component goes.",
  },
};

export default {
  kind: "hook",
  id: "use-held-key",
  title: "useHeldKey",
  description: "Tells whether a key such as Shift or Alt is held down, and never gets stuck.",
  category: "hooks",
  keywords: [
    "key pressed",
    "modifier key",
    "shift held",
    "alt key",
    "space to pan",
    "keydown",
    "keyup",
  ],
  imports: ["Button", "useHeldKey"],
  usage: `export function MoveButton({ onMove }: { onMove: (copy: boolean) => void }) {
  const alt = useHeldKey("alt");

  return <Button onClick={() => onMove(alt)}>{alt ? "Duplicate" : "Move"}</Button>;
}`,
  clientUsage: true,
  examples: ["use-held-key-basic", "use-held-key-pan", "use-held-key-keys"],
  exampleTitles: {
    "use-held-key-basic": "A button that changes with Alt",
    "use-held-key-pan": "Move a board while Space is held",
    "use-held-key-keys": "Keys that show they are down",
  },
  notes: [
    {
      id: "which",
      title: "For what looks different meanwhile",
      text: "Use it when something on the page changes while the key is down. In a handler `event.shiftKey` already says it, and for one press there is `useHotkey`.",
    },
    {
      id: "keys",
      title: "How to write the key",
      text: "`shift`, `alt`, `ctrl`, `meta`, or `mod` for Command on a Mac and Ctrl elsewhere. Any other key is written as for `useHotkey`: `space`, `g`, `up`. It is one key, never a shortcut such as `mod+k`. Other keys may be down with it.",
    },
    {
      id: "stuck",
      title: "Why it doesn't get stuck",
      text: "Switching windows, a system dialog or the browser's menu can swallow the moment in which a key comes up, and so does Command on a Mac. The hook lets go when the window loses the focus or the tab is hidden, and each move of the pointer says which modifiers are really down.",
    },
    {
      id: "prevents-nothing",
      title: "The browser does its part too",
      text: "The hook prevents nothing. Space still scrolls the page and presses a focused button, so prevent that where you use it, as the board does. On Windows, letting go of Alt alone can move the focus to the browser's own menu.",
    },
    {
      id: "alt-gr",
      title: "AltGr isn't Alt",
      text: "On many keyboards AltGr writes signs such as @, and Windows reports it as Ctrl and Alt together. While AltGr is down, neither of the two counts.",
    },
  ],
  signature: "useHeldKey(key: string, options?: UseHeldKeyOptions): boolean",
  parameters: {
    key: { type: "string", description: 'One key, such as "alt", "mod" or "space".' },
    "options.target": options.target,
    "options.inFields": options.inFields,
    "options.enabled": options.enabled,
    "options.onChange": options.onChange,
  },
  returns: { type: "boolean", description: "true while the key is held. false on a server." },
  accessibility:
    "Some people can't hold a key and press something else, and a phone has no keys. So give the same thing a visible control, as the toggles in the examples do. The system's sticky keys work.",
} as const satisfies Item;
