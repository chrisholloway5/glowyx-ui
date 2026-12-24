import type { UseResizeHandleOptions, UseResizeHandleReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseResizeHandleOptions> = {
  size: { type: "number", description: "The size of the pane, in px. You keep it." },
  min: { type: "number", default: "0", description: "Its smallest size, in px." },
  max: { type: "number", description: "Its largest size, in px." },
  orientation: {
    type: '"horizontal" | "vertical"',
    default: '"vertical"',
    description: "How the line runs. A vertical one stands between two columns and moves sideways.",
  },
  side: {
    type: '"start" | "end"',
    default: '"start"',
    description:
      "Which side of the line the pane is on: start is before it, or above a horizontal line; end is after it, or below.",
  },
  controls: { type: "string", description: "The id of the pane." },
  onResizeEnd: {
    type: "(size: number) => void",
    description: "Called with the size that a drag ends with, and with that of every key.",
  },
  onResize: {
    type: "(size: number) => void",
    description:
      "Called with every new size, once a frame while dragging. Without it, the hook writes the size to the pane's style while dragging, and nothing renders.",
  },
  collapsible: {
    type: "boolean",
    default: "false",
    description: "Whether it folds: with Enter, and when dragged below half its smallest size.",
  },
  collapsedSize: { type: "number", default: "0", description: "Its size when folded, in px." },
  step: {
    type: "number",
    default: "10",
    description: "How far an arrow key moves the line, in px. With Shift it is five times that.",
  },
  onReset: { type: "() => void", description: "Called on a double click." },
  onPress: {
    type: "() => void",
    description:
      "Called on a click that moves nothing. With onReset too, it waits 250 ms for a second click.",
  },
  disabled: { type: "boolean", default: "false", description: "Holds the line where it is." },
};

const rows: PropDocs<UseResizeHandleReturn> = {
  handleProps: {
    type: "HTMLAttributes<HTMLElement>",
    description:
      "For the element that people drag: its role, values, keys and pointer handlers, a cursor, and data-dragging while it is dragged. If you set a style of your own, spread handleProps.style into it.",
  },
  dragging: {
    type: "boolean",
    description: "Whether it is being dragged, to turn off a transition of the pane's meanwhile.",
  },
};

export default {
  kind: "hook",
  id: "use-resize-handle",
  title: "useResizeHandle",
  description: "Makes a separator that people drag, or move with the keys, to change a size.",
  category: "hooks",
  keywords: [
    "resizable",
    "splitter",
    "split pane",
    "drag to resize",
    "resizable sidebar",
    "window splitter",
  ],
  imports: ["Separator", "useResizeHandle"],
  usageImports: [{ from: "react", names: ["useState"] }],
  usage:
    'export function Mail() {\n  const [width, setWidth] = useState(240);\n  const { handleProps } = useResizeHandle({\n    size: width,\n    min: 160,\n    max: 400,\n    controls: "folders",\n    onResizeEnd: setWidth,\n  });\n\n  return (\n    <div className="flex">\n      <nav id="folders" className="shrink-0" style={{ width }}>\n        Folders\n      </nav>\n      <Separator orientation="vertical" {...handleProps} aria-label="Width of the folders" />\n      <main className="min-w-0 flex-1">Messages</main>\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-resize-handle-basic", "use-resize-handle-folding", "use-resize-handle-below"],
  exampleTitles: {
    "use-resize-handle-folding": "A pane that folds",
    "use-resize-handle-below": "A pane below the line",
  },
  notes: [
    {
      id: "grip",
      title: "Room to grab it",
      text: "A thin line is hard to hit. Give it a `::after` that reaches over both edges, 24px in all, as the examples do. Keep it clear of a scrollbar beside it.",
      code: '<Separator\n  orientation="vertical"\n  {...handleProps}\n  aria-label="Width of the folders"\n  className="relative after:absolute after:inset-y-0 after:-inset-x-3"\n/>',
    },
    {
      id: "while-dragging",
      title: "While it is dragged",
      text: "Without `onResize`, the hook finds the pane by `controls` and writes its `width` or `height` directly, so that nothing renders until the end. When the size goes elsewhere, such as into a CSS variable or a grid, pass `onResize` and write it there.",
    },
  ],
  signature: "useResizeHandle(options: UseResizeHandleOptions): UseResizeHandleReturn",
  parameters: {
    "options.size": options.size,
    "options.min": options.min,
    "options.max": options.max,
    "options.orientation": options.orientation,
    "options.side": options.side,
    "options.controls": options.controls,
    "options.onResizeEnd": options.onResizeEnd,
    "options.onResize": options.onResize,
    "options.collapsible": options.collapsible,
    "options.collapsedSize": options.collapsedSize,
    "options.step": options.step,
    "options.onReset": options.onReset,
    "options.onPress": options.onPress,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UseResizeHandleReturn",
    description: "What the line needs, and whether it is being dragged.",
    rows,
  },
  accessibility:
    "It follows the window splitter pattern of WAI-ARIA: a separator that takes the focus and says the size of its pane. The arrow keys move the line the way they point, also from right to left; Shift makes it five steps, Home and End go to the smallest and the largest size, Enter folds and unfolds a pane that is `collapsible`, and Escape during a drag puts the old size back. Name it with an `aria-label`. Not everybody can drag: offer a button or `onPress` as well, for instance to fold the pane.",
  size: {
    limit: 1600,
    why: "One line has to take a mouse, a finger and the keys, in both directions, fold, and let go cleanly whatever happens in the middle of a drag.",
  },
} as const satisfies Item;
