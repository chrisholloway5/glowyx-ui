import type { UseDoublePressOptions, UseDoublePressReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDoublePressOptions> = {
  onPress: {
    type: "(event: DoublePressEvent) => void",
    description: "One press. Without wait it is called at once, also for the first of two.",
  },
  onDouble: {
    type: "(event: DoublePressEvent) => void",
    description: "Two presses, or Shift+Enter.",
  },
  wait: {
    type: "boolean",
    default: "false",
    description: "Holds onPress back until no second press can follow.",
  },
  within: {
    type: "number",
    default: "300",
    description: "The most time between two presses, in milliseconds.",
  },
  distance: {
    type: "number",
    default: "24",
    description: "The most room between two presses, in px.",
  },
  disabled: { type: "boolean", default: "false", description: "Hears no press." },
};

export default {
  kind: "hook",
  id: "use-double-press",
  title: "useDoublePress",
  description: "Tells one press from two, by mouse and by finger, and waits only if you ask it to.",
  category: "hooks",
  keywords: ["double click", "double tap", "dblclick", "open on double click", "two presses"],
  imports: ["Button", "useDoublePress"],
  usage: `export function File({ onSelect, onOpen }: { onSelect: () => void; onOpen: () => void }) {
  const press = useDoublePress({ onPress: onSelect, onDouble: onOpen });

  return (
    <>
      <button type="button" aria-describedby="open-keys" {...press}>
        Budget.xlsx
      </button>
      <span id="open-keys">Shift and Enter open it.</span>
      <Button variant="ghost" onClick={onOpen}>
        Open
      </Button>
    </>
  );
}`,
  clientUsage: true,
  examples: ["use-double-press-basic", "use-double-press-files"],
  exampleTitles: {
    "use-double-press-basic": "Like a photo with two presses, or with a button",
    "use-double-press-files": "Choose a file with one press and open it with two",
  },
  notes: [
    {
      id: "keys",
      title: "From the keyboard",
      text: "Enter is one press, and Shift+Enter is two.",
    },
    {
      id: "another-way",
      title: "Always a second way",
      text: "Nobody finds two presses by looking. Whatever they do must be in a button or a menu as well, and the element's description should name Shift+Enter.",
    },
    {
      id: "wait",
      title: "With and without `wait`",
      text: "Without it `onPress` comes at once, and two presses call it once and then `onDouble`: right where the first press only chooses. With it, one of the two is called, and a single press is late by `within`.",
    },
    {
      id: "style",
      title: "What the style does",
      text: "`touch-action: manipulation` keeps two taps from enlarging the page, and the text of the element can't be marked. Spread the whole result, or add `style` to your own.",
    },
    {
      id: "one-each",
      title: "In a list",
      text: "One call can serve several elements, as two presses count only on the same one. A press with Ctrl, Shift, Alt or Command is left to the browser, and so is a drag. A press on a button, a link, a field or a label inside the element is theirs alone, and one in a dialog that was opened from it doesn't count either.",
    },
  ],
  signature: "useDoublePress(options: UseDoublePressOptions): UseDoublePressReturn",
  parameters: {
    "options.onPress": options.onPress,
    "options.onDouble": options.onDouble,
    "options.wait": options.wait,
    "options.within": options.within,
    "options.distance": options.distance,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UseDoublePressReturn",
    description: "Props for the element, the same at every draw.",
    rows: {
      onClick: { type: "(event: MouseEvent) => void", description: "Counts the presses." },
      onKeyDown: { type: "(event: KeyboardEvent) => void", description: "Enter and Shift+Enter." },
      onPointerDown: {
        type: "(event: PointerEvent) => void",
        description: "Notes where the press began, to leave drags alone.",
      },
      style: {
        type: "CSSProperties",
        description: "No enlarging by two taps, and no marked text.",
      },
    } satisfies Record<keyof UseDoublePressReturn, unknown>,
  },
  accessibility:
    "A click from the keyboard or a screen reader is one press, however fast. Two need their own key, Shift+Enter, and a visible control, since a key alone isn't found either.",
} as const satisfies Item;
