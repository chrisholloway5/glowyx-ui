import type { KbdProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { classNameRow, renderNote, renderRow } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const kbdProps = {
  render: renderRow,
  className: classNameRow,
} satisfies Partial<PropDocs<KbdProps>>;

export default {
  kind: "component",
  id: "kbd",
  title: "Kbd",
  description: "A key or a shortcut, drawn as a small key.",
  category: "data-display",
  keywords: ["keyboard key", "shortcut", "hotkey", "key"],
  imports: ["Kbd"],
  usage: "export function CtrlKey() {\n  return <Kbd>Ctrl</Kbd>;\n}",
  examples: ["kbd-basic"],
  props: [{ component: "Kbd", rows: kbdProps, inherits: renderNote("kbd") }],
  // It has one look.
  variants: null,
  notes: [
    {
      id: "right-to-left",
      title: "In a right-to-left page",
      text: "The keys of a shortcut such as ⌘1 keep their order. Put text beside an icon, or in a fragment, in a span of its own: Firefox turns it round otherwise.",
    },
  ],
  accessibility:
    "Kbd renders a kbd element. Write keys as people say them, such as Ctrl or Shift; screen readers read symbols such as ⌘ unpredictably.",
  variables: [
    {
      name: "--glowyx-kbd-radius",
      type: "radius",
      default: "var(--glowyx-radius-mark, min(calc(var(--radius) / 3), 0.375rem))",
      description: "The corner.",
    },
    { name: "--glowyx-kbd-text", default: "0.75rem", description: "The text." },
    {
      name: "--glowyx-kbd-line",
      default: "var(--glowyx-line, 1px)",
      description: "The line around it.",
    },
    {
      name: "--glowyx-kbd-shadow",
      type: "shadow",
      default: "revert-layer",
      description: "A shadow, to make it look like a key; by itself it has none.",
    },
  ],
} as const satisfies Item;
