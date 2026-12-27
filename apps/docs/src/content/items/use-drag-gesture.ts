import type { UseDragGestureOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseDragGestureOptions> = {
  onMove: {
    type: "(frame: DragGestureFrame) => void",
    description: "Called while it is dragged, at most once for each frame the screen draws.",
  },
  onEnd: {
    type: "(frame: DragGestureFrame) => void",
    description:
      "Called once for every onStart, with the last place and speed, and canceled: whether the drag was broken off.",
  },
  onStart: {
    type: "() => void",
    description: "Called when a press becomes a drag, before the first onMove.",
  },
  axis: {
    type: '"x" | "y" | "both"',
    default: '"x"',
    description: "The way it goes. A finger that goes across it scrolls the page.",
  },
  touch: {
    type: '"drag" | "scroll"',
    default: '"drag"',
    description:
      'What a finger or a pen does: `"drag"` as a mouse does, or `"scroll"` as if this weren\'t here, for an element that scrolls: a mouse keeps its scrollbar then, too.',
  },
  threshold: {
    type: "number",
    default: "6",
    description: "How far a press has to move to become a drag, in pixels. Less is a click.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description:
      "Leaves the element to clicks and to scrolling. A drag that is going on is broken off.",
  },
};

export default {
  kind: "hook",
  id: "use-drag-gesture",
  title: "useDragGesture",
  description: "Follows a drag by mouse, pen or finger without stealing the page's scrolling.",
  category: "hooks",
  keywords: ["swipe", "drag", "fling", "gesture", "velocity", "pan", "touch", "pointer events"],
  imports: ["Button", "useDragGesture"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Reminder({ onDone }: { onDone: () => void }) {
  const card = useRef<HTMLDivElement>(null);
  const moveTo = (translate: string) => {
    if (card.current) card.current.style.translate = translate;
  };

  useDragGesture(card, {
    onMove: ({ dx }) => moveTo(\`\${dx}px\`),
    onEnd: ({ dx, vx, canceled }) => {
      moveTo("");
      // Where it would come to rest: a short, quick flick counts too.
      if (!canceled && Math.abs(dx + vx / 5) > 120) onDone();
    },
  });

  return (
    <div ref={card} className="rounded-xl border border-border bg-card p-4">
      <p>Water the plants</p>
      <Button onClick={onDone}>Done</Button>
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-drag-gesture-basic", "use-drag-gesture-pull", "use-drag-gesture-throw"],
  exampleTitles: {
    "use-drag-gesture-basic": "Pages to swipe",
    "use-drag-gesture-pull": "A panel to pull open",
    "use-drag-gesture-throw": "Thrown into a corner",
  },
  notes: [
    {
      id: "another-way",
      title: "There has to be another way",
      text: "Not everybody can drag, so whatever a drag does has to work with a press as well (WCAG 2.5.7): a button for the next page, a button that dismisses. The hook adds no key and no role.",
    },
    {
      id: "frame",
      title: "What each call gets",
      text: "`dx` and `dy`: how far the pointer has gone, in pixels, to the right and down whatever the reading direction. `vx` and `vy`: how fast it goes, in pixels a second, over the last 80 milliseconds, which is 0 after a rest. Both ways are always given, also the one across the `axis`. The way up to the `threshold` isn't counted, so nothing jumps when the drag begins.",
    },
    {
      id: "canceled",
      title: "When a drag is broken off",
      text: "`canceled` is `true` when the browser takes the finger for itself, after Escape and when the hook is disabled. Put things back then. After unmounting, nothing is called any more.",
    },
    {
      id: "inside",
      title: "Links, buttons and fields inside",
      text: "They work: a press that hardly moves is a click, and after a drag the click is taken away, so letting go over a link doesn't open it. In a text field a press marks text as always. For a slider or something else inside that is dragged itself, call `preventDefault` in its `onPointerDown`; `usePointerDrag` and another `useDragGesture` need nothing.",
    },
    {
      id: "moving",
      title: "Moving things",
      text: "The hook renders nothing, so write the place into the element's style in `onMove`, as the examples do. While it is dragged the element has `data-dragging`: turn its transitions off with it, and they bring it back or onward afterwards.",
    },
    {
      id: "other-hook",
      title: "Sliders and areas",
      text: "To know where in an element the pointer is, as a slider or a colour field does, take `usePointerDrag`. It starts with the press.",
    },
  ],
  signature:
    "useDragGesture(ref: RefObject<HTMLElement | null>, options: UseDragGestureOptions): void",
  parameters: {
    ref: {
      type: "RefObject<HTMLElement | null>",
      description: "The element that is dragged. It gets a touch-action for the axis.",
    },
    "options.onMove": options.onMove,
    "options.onEnd": options.onEnd,
    "options.onStart": options.onStart,
    "options.axis": options.axis,
    "options.touch": options.touch,
    "options.threshold": options.threshold,
    "options.disabled": options.disabled,
  },
  returns: { type: "void", description: "Nothing. It never renders the component." },
  size: {
    limit: 1700,
    why: "One hook tells a drag from a click, from scrolling, from the scrollbar and from what is dragged inside it, measures the speed on a busy page too, and ends in every way a pointer can be lost. Each of these is a few lines that every swipe needs.",
  },
  accessibility:
    "This is only a pointer's way of doing something. Always give a button or a key that does the same, as the examples do. Two fingers still enlarge the page on the element, and Escape breaks a drag off without closing the dialog around it.",
} as const satisfies Item;
