import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-element-size",
  title: "useElementSize",
  description: "The width and height of an element, as they change.",
  category: "hooks",
  keywords: [
    "measure",
    "element width",
    "element height",
    "useMeasure",
    "ResizeObserver",
    "dimensions",
    "responsive chart",
  ],
  imports: ["useElementSize"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Skyline() {
  const box = useRef<HTMLDivElement>(null);
  const size = useElementSize(box);

  return (
    <div ref={box} className="h-40">
      {size && <svg width={size.width} height={size.height}>…</svg>}
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-element-size-basic", "use-element-size-columns"],
  exampleTitles: {
    "use-element-size-basic": "A drawing that fills its box",
    "use-element-size-columns": "As many as fit",
  },
  notes: [
    {
      id: "container-query",
      title: "If only the look depends on it",
      text: "A container query needs no script, is right on a server and never renders. This hook is for what CSS can't do: numbers in a drawing, or how many items to render.",
      code: '<div className="@container">\n  <ul className="grid @md:grid-cols-2">…</ul>\n</div>',
    },
    {
      id: "own-height",
      title: "Give the box a height of its own",
      text: "What you draw from the size must not change the size. In the usage above the box is `h-40`, whatever stands in it. A box that grows with its content, which grows with the box, swings back and forth: the hook lets that rest after a few turns, but the layout is still wrong.",
    },
    {
      id: "undefined",
      title: "While there is no size",
      text: "The answer is `undefined` on a server and while there is no element. On the page the first size is there before anything is painted, for an SVG or another element that isn't HTML a moment later. A hidden element is 0 by 0.",
    },
    {
      id: "what-counts",
      title: "What counts",
      text: "Transforms don't, as in CSS: a card drawn at half its size keeps its numbers. Use `getBoundingClientRect` for the place on the screen. Inline text has no size of its own to follow: give a `span` the class `inline-block`.",
    },
    {
      id: "child",
      title: "An element that comes later",
      text: "It is measured when it comes, and anew when it comes back. The hook notices this when its own component renders, so if a child shows and hides the element by itself, call the hook in that child.",
    },
  ],
  signature:
    "useElementSize(ref: RefObject<Element | null>, options?: UseElementSizeOptions): ElementSize | undefined",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The element to measure." },
    "options.box": {
      type: '"border-box" | "content-box"',
      default: '"border-box"',
      description: "What to measure: with padding and border, or only the room inside.",
    },
    "options.round": {
      type: "boolean",
      default: "true",
      description:
        "Gives whole pixels, which spares renders while an edge is dragged. Turn it off where parts of a pixel count.",
    },
  },
  returns: {
    type: "ElementSize | undefined",
    description:
      "The same object until a number changes, so it can stand in a dependency list. `undefined` while there is nothing to measure.",
    rows: {
      width: { type: "number", description: "In CSS pixels." },
      height: { type: "number", description: "In CSS pixels." },
    },
  },
  accessibility:
    "Text at twice its size makes things taller. Let the height follow the content, and don't write the measured size back as a fixed one.",
  motion: "While an element is animated in its size, the component renders with every frame of it.",
} as const satisfies Item;
