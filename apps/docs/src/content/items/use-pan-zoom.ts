import type { UsePanZoomOptions, UsePanZoomReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UsePanZoomOptions> = {
  content: {
    type: "{ width: number; height: number }",
    description:
      "The content's own size in px, such as a picture's. It gives the content its shape.",
  },
  view: {
    type: "PanZoomView",
    description: "The view, when you keep it yourself. Use it with `onViewChange`.",
  },
  defaultView: {
    type: "PanZoomView",
    default: "{ x: 0.5, y: 0.5, zoom: 1 }",
    description: "The first view, when the hook keeps it.",
  },
  onViewChange: {
    type: "(view: PanZoomView) => void",
    description: "Called with every new view, at most once a frame.",
  },
  onViewCommitted: {
    type: "(view: PanZoomView) => void",
    description:
      "Called with the view that a drag, a pinch, a turn of the wheel, a key or a call ends with: the one to store.",
  },
  minZoom: { type: "number", default: "1", description: "The smallest zoom." },
  maxZoom: { type: "number", default: "8", description: "The largest zoom." },
  actualSize: {
    type: "boolean",
    default: "false",
    description:
      "What a zoom of 1 is: the whole content fitted into the frame, or with this its own size in px.",
  },
  bounds: {
    type: '"cover" | "contain" | "none"',
    default: '"cover"',
    description:
      "How far it can be moved. `cover` leaves no empty room beside content that is larger than the frame, and keeps smaller content in the middle. With `contain` an edge goes no further than the frame's middle. With `none` it goes anywhere.",
  },
  wheel: {
    type: '"with-ctrl" | "always" | "off"',
    default: '"with-ctrl"',
    description:
      "When the wheel zooms: with Ctrl or Command held, which is also what a pinch on a trackpad sends, always, or never.",
  },
  disabled: {
    type: "boolean",
    default: "false",
    description: "Ignores the pointer, the wheel and the keys. The functions go on working.",
  },
};

const rows: PropDocs<UsePanZoomReturn> = {
  view: {
    type: "PanZoomView",
    description:
      "`x` and `y` say which place of the content is in the frame's middle, as parts of its width and height from the top left corner. `zoom` is how large it is.",
  },
  dragging: {
    type: "boolean",
    description: "Whether it is being dragged by a mouse or one finger.",
  },
  frameRef: { type: "RefCallback<HTMLElement>", description: "For the frame." },
  frameProps: {
    type: "object",
    description:
      "For the frame too: its handlers, `tabIndex` and `style`. If you set a style of your own, spread `frameProps.style` into it.",
  },
  contentRef: {
    type: "RefCallback<HTMLElement | SVGElement>",
    description: "For the content: one element, straight in the frame.",
  },
  contentProps: {
    type: "object",
    description: "For the content too: its place, size and transform, as `style`.",
  },
  zoomBy: {
    type: "(factor: number, at?: { x: number; y: number }) => void",
    description:
      "Multiplies the zoom. The place `at` of the content, by default the frame's middle, stays where it is.",
  },
  zoomTo: {
    type: "(zoom: number, at?: { x: number; y: number }) => void",
    description: "Goes to a zoom, in the same way.",
  },
  panBy: {
    type: "(x: number, y: number) => void",
    description:
      "Moves the view by so many px: `panBy(100, 0)` shows more of what is on the right.",
  },
  fit: { type: "() => void", description: "Shows the whole content." },
  fill: { type: "() => void", description: "Fills the frame with it, to the edges." },
  showArea: {
    type: "(area: { x: number; y: number; width: number; height: number }) => void",
    description:
      "Shows a part of it as large as it fits. All four are parts of the content's size, from 0 to 1.",
  },
};

export default {
  kind: "hook",
  id: "use-pan-zoom",
  title: "usePanZoom",
  description: "Moves and enlarges what is in a frame by pointer, wheel, pinch and keys.",
  category: "hooks",
  keywords: ["zoom", "pan", "pinch to zoom", "drag to move", "map", "floor plan", "canvas"],
  imports: ["Button", "usePanZoom"],
  usage:
    'export function Plan() {\n  const { frameRef, frameProps, contentRef, contentProps, zoomBy, fit } = usePanZoom({\n    content: { width: 1600, height: 1000 },\n  });\n\n  return (\n    <>\n      <div ref={frameRef} {...frameProps} role="group" aria-label="Plan" className="aspect-8/5">\n        <img ref={contentRef} {...contentProps} src="/plan.png" alt="Plan of the ground floor" />\n      </div>\n      <Button onClick={() => zoomBy(1.5)}>Zoom in</Button>\n      <Button onClick={() => zoomBy(1 / 1.5)}>Zoom out</Button>\n      <Button onClick={fit}>Show all of it</Button>\n    </>\n  );\n}',
  clientUsage: true,
  examples: ["use-pan-zoom-basic", "use-pan-zoom-to-a-part", "use-pan-zoom-actual-size"],
  exampleTitles: {
    "use-pan-zoom-to-a-part": "Buttons that lead to a part",
    "use-pan-zoom-actual-size": "Text and controls at their own size",
  },
  notes: [
    {
      id: "frame",
      title: "The frame",
      text: "It needs a size of its own, by a class such as `aspect-video` or `h-80`, since the content is fitted to it and can't stretch it. That is also why the first view is right in the page a server sends, before anything is measured. Leave out padding: put the room in the content.",
    },
    {
      id: "scrolling",
      title: "It lets the page scroll",
      text: "A plain wheel scrolls the page, and one finger scrolls past content that isn't enlarged. Two fingers always zoom. With `wheel=\"always\"` a page can't be scrolled with the pointer over the frame, so keep that for a frame that fills the window.",
    },
    {
      id: "actual-size",
      title: "Pictures and drawings with text",
      text: "A picture is measured by its frame: 1 is the whole of it. For a diagram with text, links and buttons set `actualSize`, and 1 is the size they are written in. Set `minZoom` below 1 as well, or `fit()` can't make a large one small enough.",
    },
    {
      id: "over-it",
      title: "Pins and labels that don't grow",
      text: "Place them over the frame by `view`. A place of the content is this far from the frame's middle, where `width` is the content's width in the frame at a zoom of 1:",
      code: "const x = (place.x - view.x) * width * view.zoom;",
    },
    {
      id: "many-elements",
      title: "With very much in it",
      text: "While it moves, the component that calls the hook renders once a frame. Put the content in a component of its own in `React.memo`, and only the transform changes.",
    },
    {
      id: "inside",
      title: "Links, buttons and fields inside",
      text: "They work as always. A drag that begins on a link moves the content and doesn't follow the link, one in a field marks its text with a mouse, and the keys are taken only while the frame itself has the focus. For something inside that is dragged by itself, stop its `pointerdown` with `event.stopPropagation()`.",
    },
  ],
  signature: "usePanZoom(options: UsePanZoomOptions): UsePanZoomReturn",
  parameters: {
    "options.content": options.content,
    "options.view": options.view,
    "options.defaultView": options.defaultView,
    "options.onViewChange": options.onViewChange,
    "options.onViewCommitted": options.onViewCommitted,
    "options.minZoom": options.minZoom,
    "options.maxZoom": options.maxZoom,
    "options.actualSize": options.actualSize,
    "options.bounds": options.bounds,
    "options.wheel": options.wheel,
    "options.disabled": options.disabled,
  },
  returns: {
    type: "UsePanZoomReturn",
    description:
      "What the frame and the content need, the view, and functions for buttons, which stay the same on every render.",
    rows,
  },
  accessibility:
    'The frame takes the focus: arrow keys move, plus and minus zoom, 0 shows everything. Give it `role="group"` and a name. When nothing can move, the arrow keys scroll the page. A link or a button inside that Tab reaches out of view is moved into it. Not everybody can pinch or drag, so put buttons beside it that do the same, as the examples do.',
  motion:
    "A zoom by a key, a button or a double press takes 200 ms, and none with reduced motion. What a hand moves follows it at once. Only the transform changes, so the browser lays nothing out.",
  size: {
    limit: 4200,
    why: "One frame has to take a mouse, one and two fingers, a wheel, a trackpad in each browser and the keys, keep the content within its bounds, bring what Tab reaches into view, and let go cleanly whatever ends a gesture.",
  },
} as const satisfies Item;
