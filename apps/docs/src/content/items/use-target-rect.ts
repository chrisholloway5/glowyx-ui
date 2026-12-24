import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-target-rect",
  title: "useTargetRect",
  description: "Follows where an element is on screen, also when it mounts late or moves.",
  category: "hooks",
  keywords: [
    "element position",
    "bounding rect",
    "spotlight",
    "product tour",
    "highlight",
    "wait for element",
  ],
  imports: ["useTargetRect"],
  usageImports: [{ from: "react-dom", names: ["createPortal"] }],
  usage: `export function SaveSpotlight() {
  const { rect } = useTargetRect('[data-tour="save"]', { padding: 8 });
  if (!rect) return null;
  return createPortal(
    <div
      aria-hidden="true"
      className="pointer-events-none fixed rounded-md outline-2 outline-primary"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height }}
    />,
    document.body,
  );
}`,
  clientUsage: true,
  examples: ["use-target-rect-basic", "use-target-rect-late", "use-target-rect-note"],
  exampleTitles: {
    "use-target-rect-late": "An element that comes later",
    "use-target-rect-note": "A note beside a button",
  },
  signature:
    "useTargetRect(target: string | RefObject<Element | null> | (() => Element | null) | null, options?: UseTargetRectOptions): TargetRect",
  parameters: {
    target: {
      type: "string | RefObject<Element | null> | (() => Element | null) | null",
      description:
        "The element: a CSS selector, a ref from `useRef`, or a function that finds it. `null` stops everything. Of several that match a selector, the first that can be seen is taken.",
    },
    "options.timeout": {
      type: "number",
      default: "3000",
      description:
        "How long to wait for the element before `status` is `missing`, in milliseconds. `Infinity` waits for ever.",
    },
    "options.padding": {
      type: "number",
      default: "0",
      description: "Room added on every side of `rect`, in pixels.",
    },
  },
  returns: {
    type: "TargetRect",
    description: "The same object until something changes.",
    rows: {
      status: {
        type: '"idle" | "waiting" | "found" | "missing"',
        description:
          "`idle` without a target, `waiting` until the element is there and can be seen, `missing` when that takes longer than `timeout`. An element that comes after that is still found.",
      },
      element: {
        type: "Element | null",
        description: "The element while `status` is `found`, else `null`.",
      },
      rect: {
        type: "DOMRect | null",
        description:
          "Where it is in the window, with the padding. Only the part that the scrolling boxes round it show, and `null` when they show none of it.",
      },
    },
  },
  notes: [
    {
      id: "naming-a-target",
      title: "Naming a target",
      text: "Mark the element with an attribute of its own, such as `data-tour`. Class names change with the design, and a tour that relied on them breaks without a word.",
      code: '<Button data-tour="save">Save changes</Button>',
    },
    {
      id: "drawing-over-it",
      title: "Drawing over it",
      text: "The numbers are for `position: fixed`. Render what you draw into `document.body`: inside an element with a transform or a filter, fixed means fixed to that element. The element may also lie outside the window, so call `element.scrollIntoView()` first if people have to see it.",
    },
    {
      id: "hidden-elements",
      title: "Hidden elements",
      text: "An element in a closed menu, or one without a size, counts as `waiting`. It is found when the menu opens and let go when it closes. An element with `display: contents` has no box of its own: point at what is in it.",
    },
    {
      id: "several-targets",
      title: "Several targets in a row",
      text: "Another selector or another ref starts the search and its `timeout` again. Another function doesn't, since one written inline is new at every render: give the component that calls the hook a `key` for each step.",
    },
  ],
  accessibility:
    "The hook shows nothing and says nothing. Hide a frame that is only drawn from screen readers with `aria-hidden`. If you show words about the element, link them to it with `aria-describedby` while `status` is `found`.",
  motion:
    "While the element moves on screen it is measured once a frame, and the component renders with it. As soon as it rests no frames are asked for. The hook animates nothing itself.",
  size: {
    limit: 2300,
    why: "It finds the element, cuts it to what the boxes round it show, and notices every kind of move. Leaving one out puts the frame in the wrong place.",
  },
} as const satisfies Item;
