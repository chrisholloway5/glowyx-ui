import type { UseDragScrollOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDragScrollOptions> = {
  axis: {
    type: '"x" | "y" | "both"',
    default: '"x"',
    description: "Which way it is dragged.",
  },
  glide: {
    type: "boolean",
    default: "true",
    description: "Whether it glides on when it is let go in the middle of a move.",
  },
  wheel: {
    type: "boolean",
    default: "false",
    description: "Whether an upright wheel moves it sideways too, until its end.",
  },
  enabled: { type: "boolean", default: "true", description: "`false` leaves the box alone." },
};

export default {
  kind: "hook",
  id: "use-drag-scroll",
  title: "useDragScroll",
  description: "Lets a mouse drag a row, a board or a wide table along, as a finger does.",
  category: "hooks",
  keywords: [
    "drag to scroll",
    "grab scroll",
    "horizontal scroll",
    "draggable scroll container",
    "kinetic scrolling",
    "wheel sideways",
    "pan",
  ],
  imports: ["useDragScroll"],
  usageImports: [{ from: "react", names: ["type ReactNode", "useRef"] }],
  usage: `export function Row({ children }: { children: ReactNode }) {
  const row = useRef<HTMLUListElement>(null);
  const dragging = useDragScroll(row);

  return (
    <ul
      ref={row}
      className={\`flex gap-3 overflow-x-auto \${dragging ? "cursor-grabbing" : "cursor-grab"}\`}
    >
      {children}
    </ul>
  );
}`,
  clientUsage: true,
  examples: ["use-drag-scroll-basic", "use-drag-scroll-wheel"],
  exampleTitles: {
    "use-drag-scroll-basic": "A row of cards with stops",
    "use-drag-scroll-wheel": "A board that the wheel moves too",
  },
  notes: [
    {
      id: "clicks",
      title: "Links and buttons inside",
      text: "They keep their click: only a press that moves by more than six pixels is a drag, and its own click is taken away. Text in a field can still be marked, but other text inside can't, so leave it out where people want to copy.",
    },
    {
      id: "stops",
      title: "Stops",
      text: "A box with `scroll-snap-type` follows the mouse freely, and glides to a stop once it is let go. The browser says which one, so your CSS is all there is to set. A throw goes as far as it would without stops, but not past one with `scroll-snap-stop: always`.",
    },
    {
      id: "wheel",
      title: "The wheel",
      text: "With `wheel` a page that is scrolled gets stuck at the box until its end. That suits a board that fills the window, and not a row in the middle of a page. A column inside that scrolls itself keeps the wheel. In a box with stops the wheel moves freely as well, and once it rests the box glides to the next stop that way.",
    },
  ],
  signature:
    "useDragScroll(ref: RefObject<HTMLElement | null>, options?: UseDragScrollOptions): boolean",
  parameters: {
    ref: { type: "RefObject<HTMLElement | null>", description: "The box that scrolls." },
    ...options,
  },
  returns: {
    type: "boolean",
    description: "Whether it is being dragged, such as for the cursor.",
  },
  accessibility:
    "A shortcut for the mouse alone. The keys have to be able to scroll the box as well: with links or buttons in it that take the focus, or with `tabIndex={0}` and a name on the box.",
  motion:
    "With reduced motion, and in a `MotionScope` that is paused, it doesn't glide: it stays where it is let go, or is at its stop at once.",
} as const satisfies Item;
