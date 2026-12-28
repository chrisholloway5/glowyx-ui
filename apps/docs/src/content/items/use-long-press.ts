import type { UseLongPressOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseLongPressOptions> = {
  delay: {
    type: "number",
    default: "500",
    description: "How long to hold, in milliseconds.",
  },
  tolerance: {
    type: "number",
    default: "10",
    description: "How far the finger may move meanwhile, in px.",
  },
  enabled: { type: "boolean", default: "true", description: "false gives back no props at all." },
  onStart: {
    type: "(event: PointerEvent) => void",
    description: "Called when the press begins, to show that something is coming.",
  },
  onCancel: {
    type: "() => void",
    description:
      "Called when the press ends before its time, a short one too. After each onStart comes either this or onLongPress, unless the component is unmounted.",
  },
};

export default {
  kind: "hook",
  id: "use-long-press",
  title: "useLongPress",
  description: "Notices when somebody holds an element down, without a stray click after it.",
  category: "hooks",
  keywords: ["long press", "press and hold", "hold", "tap and hold", "touch", "select mode"],
  imports: ["Button", "useLongPress"],
  usage: `export function Photo({ onOpen, onChoose }: { onOpen: () => void; onChoose: () => void }) {
  const pressProps = useLongPress(onChoose);

  return (
    <>
      <button type="button" {...pressProps} onClick={onOpen}>
        The lake in March
      </button>
      <Button variant="ghost" onClick={onChoose}>
        Choose
      </Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-long-press-basic"],
  exampleTitles: {
    "use-long-press-basic": "Hold an email to choose it, or use its checkbox",
  },
  notes: [
    {
      id: "click",
      title: "The click after it",
      text: "Letting go sends a click. After a long press it is swallowed, so what was chosen isn't opened as well. A short press reaches your own `onClick` as always.",
    },
    {
      id: "called-off",
      title: "What calls it off",
      text: "Moving further than `tolerance`, scrolling, a second finger, Escape, and another window. Only the main button counts, without Ctrl, Shift, Alt or Command, so a link still opens in a new tab.",
    },
    {
      id: "phones",
      title: "What phones do by themselves",
      text: "They answer a long press with a menu or marked text. Both are off on the element, so its text can't be selected. The right mouse button keeps its menu.",
    },
    {
      id: "props",
      title: "Props of your own",
      text: "The hook returns `onPointerDown` and `style`. If you have one of these yourself, call both, or spread `pressProps.style` into yours.",
    },
    {
      id: "one-each",
      title: "In a list",
      text: "Give each row a component of its own that calls the hook. A text field, a select or an input inside the row keeps its own way of being held.",
    },
    {
      id: "other-pieces",
      title: "For a menu",
      text: "`ContextMenu` opens on a held row by itself, and from the keyboard too.",
    },
  ],
  signature:
    "useLongPress(onLongPress: (event: PointerEvent) => void, options?: UseLongPressOptions): UseLongPressReturn",
  parameters: {
    onLongPress: {
      type: "(event: PointerEvent) => void",
      description:
        "Called when the time is up, while the finger is still down, with the event that began the press.",
    },
    "options.delay": options.delay,
    "options.tolerance": options.tolerance,
    "options.enabled": options.enabled,
    "options.onStart": options.onStart,
    "options.onCancel": options.onCancel,
  },
  returns: {
    type: "UseLongPressReturn",
    description: "Props for the element: onPointerDown and a style.",
  },
  accessibility:
    "Holding can't be found by looking and is hard for many hands, so there has to be a plain way as well: a button, a checkbox or a menu. Holding Enter isn't a long press. Letting go early calls it off, as WCAG 2.5.2 asks, and what it does should be possible to undo.",
} as const satisfies Item;
