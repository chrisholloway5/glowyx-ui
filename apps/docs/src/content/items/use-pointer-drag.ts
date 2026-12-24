import type { UsePointerDragOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePointerDragOptions> = {
  onMove: {
    type: "(point: PointerDragPoint) => void",
    description:
      "Called where the pointer goes down, so that a click counts too, and wherever it moves to.",
  },
  onStart: {
    type: "(point: PointerDragPoint) => void",
    description: "Called when the pointer goes down, before the first onMove.",
  },
  onEnd: {
    type: "(end: PointerDragEnd) => void",
    description:
      "Called once for every onStart, with the last point and canceled: whether the drag was broken off.",
  },
  axis: {
    type: '"x" | "y" | "both"',
    default: '"both"',
    description: "The way the control goes. x and y are always both given.",
  },
  touch: {
    type: '"claim" | "pan-other-axis"',
    default: '"pan-other-axis"',
    description:
      "What a finger does. pan-other-axis lets it scroll the page across the axis, claim keeps every move for the control. With both axes it is always a claim.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Ignores the pointer. A drag that is going on is broken off.",
  },
};

export default {
  kind: "hook",
  id: "use-pointer-drag",
  title: "usePointerDrag",
  description: "Follows a finger, pen or mouse over an area, as fractions of its size.",
  category: "hooks",
  keywords: ["drag", "pointer events", "slider", "color area", "touch", "pointer capture"],
  imports: ["usePointerDrag"],
  usageImports: [{ from: "react", names: ["useRef", "useState"] }],
  usage: `export function Volume() {
  const [volume, setVolume] = useState(50);
  const before = useRef(volume);
  const dragProps = usePointerDrag({
    axis: "x",
    onStart: () => {
      before.current = volume;
    },
    onMove: ({ x }) => setVolume(Math.round(x * 100)),
    onEnd: ({ canceled }) => {
      if (canceled) setVolume(before.current);
    },
  });

  return (
    <div {...dragProps} className="relative h-6 w-60 bg-muted has-focus-visible:ring-2">
      <div className="h-full bg-primary" style={{ width: \`\${volume}%\` }} />
      <input
        type="range"
        aria-label="Volume"
        className="sr-only"
        value={volume}
        onChange={(event) => setVolume(event.target.valueAsNumber)}
      />
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-pointer-drag-basic", "use-pointer-drag-compare", "use-pointer-drag-level"],
  exampleTitles: {
    "use-pointer-drag-basic": "A point in a picture",
    "use-pointer-drag-compare": "Two pictures, sideways only",
    "use-pointer-drag-level": "Upwards, and saved at the end",
  },
  notes: [
    {
      id: "point",
      title: "What each call gets",
      text: "`x` and `y` from 0 to 1, `pointerType`, `pressure` and the browser's `event`. `x` counts from where reading starts, so from right to left it is mirrored, like `inset-inline-start`. For a picture that isn't mirrored, set `dir=\"ltr\"` on the area. `y` is 0 at the top. Beyond the area both stay at its edge.",
    },
    {
      id: "canceled",
      title: "When a drag is broken off",
      text: "`canceled` is `true` after Escape, when the control is disabled or unmounted, and when the browser takes the finger to scroll the page. That last one happens each time somebody scrolls past with a finger on your control, so put the value from before the drag back, as the examples do.",
    },
    {
      id: "style",
      title: "Its style and its state",
      text: "`dragProps` has a `style` that keeps a finger from scrolling and text from being marked. If you set a style of your own, spread `dragProps.style` into it. The element has `data-dragging` while it is dragged, for instance to turn a transition off.",
    },
    {
      id: "nested",
      title: "Things inside the area",
      text: "Of two areas inside each other, the inner one gets the pointer. A button inside starts a drag like everything else: call `stopPropagation` in its `onPointerDown` if it shouldn't.",
    },
    {
      id: "other-pieces",
      title: "Pieces that do more",
      text: "For a value on a line take Slider, and for the line between two panes `useResizeHandle`. Both bring their keys.",
    },
  ],
  signature: "usePointerDrag(options: UsePointerDragOptions): UsePointerDragReturn",
  parameters: {
    "options.onMove": options.onMove,
    "options.onStart": options.onStart,
    "options.onEnd": options.onEnd,
    "options.axis": options.axis,
    "options.touch": options.touch,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UsePointerDragReturn",
    description:
      "Props for the element that is dragged over: onPointerDown, onMouseDown and a style. Empty when disabled.",
  },
  accessibility:
    "This is only a pointer's half of a control. Not everybody can drag, so a single click or tap has to do as well, which it does through `onMove`, and so do the keys: an `input` of type `range` that can't be seen, as in the examples, brings the role, the value and the arrow keys. Focus it in `onStart`, and people can go on with the keys; the hook sees to it that the click doesn't take the focus away again. Escape breaks a drag off, and doesn't close the dialog around it.",
} as const satisfies Item;
