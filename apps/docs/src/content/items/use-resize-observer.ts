import type { Item } from "../item.ts";

export default {
  kind: "hook",
  id: "use-resize-observer",
  title: "useResizeObserver",
  description: "Runs a function when an element changes its size, without rendering.",
  category: "hooks",
  keywords: [
    "ResizeObserver",
    "resize",
    "canvas size",
    "element resize",
    "loop completed with undelivered notifications",
    "device pixel ratio",
  ],
  imports: ["useResizeObserver"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage: `export function Plan() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useResizeObserver(box, ({ width, height }) => {
    if (!canvas.current) return;
    canvas.current.width = width;
    canvas.current.height = height;
    // Setting the size empties a canvas, so draw here.
  });

  return (
    <div ref={box} className="relative h-64">
      <canvas ref={canvas} className="absolute size-full" />
    </div>
  );
}`,
  clientUsage: true,
  examples: ["use-resize-observer-basic"],
  exampleTitles: { "use-resize-observer-basic": "A canvas that stays sharp" },
  notes: [
    {
      id: "which-one",
      title: "This or useElementSize",
      text: "Take this one for work that isn't drawing in React: a canvas, a marker to move, a chat to scroll to its end. If the component draws something else at another size, `useElementSize` gives the numbers and renders. If only the look changes, a container query needs no script.",
    },
    {
      id: "loop",
      title: "ResizeObserver loop completed with undelivered notifications",
      text: "The browser says this when the function changes the size of the element it watches. Watch the element around it instead, and take the one you change out of the flow, as the canvas above. A size that swings back and forth all the same is reported a few times, then rests until it is quiet.",
    },
    {
      id: "sharp",
      title: "A sharp canvas",
      text: "Sizes are in CSS pixels, and most screens have more. Multiply by `devicePixelRatio`, as the example does. The ratio also changes when the window moves to another screen, which changes no size: listen to `matchMedia` if that matters to you.",
    },
    {
      id: "when",
      title: "When it is called",
      text: "Once when the element is first there, then at every change, each time before the browser paints. A hidden element reports 0 by 0, and its size again when it is shown. An element that React replaces is followed. One that goes ends the watch without a call. Transforms change no size, and inline text has none: give a `span` the class `inline-block`.",
    },
    {
      id: "child",
      title: "An element that comes later",
      text: "The hook looks at the ref whenever its own component renders. If a child shows and hides the element by itself, call the hook in that child.",
    },
  ],
  signature:
    "useResizeObserver(ref: RefObject<Element | null>, onResize: (size: { width: number; height: number }, entry: ResizeObserverEntry) => void, options?: UseResizeObserverOptions): void",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The element to watch." },
    onResize: {
      type: "(size: { width: number; height: number }, entry: ResizeObserverEntry) => void",
      description:
        "Gets the size in CSS pixels, with parts of a pixel, and the browser's own entry. It may be a new function in every render.",
    },
    "options.box": {
      type: '"border-box" | "content-box"',
      default: '"border-box"',
      description:
        "What to measure: with padding and border, or only the room inside. A change of the other isn't reported.",
    },
    "options.enabled": {
      type: "boolean",
      default: "true",
      description: "Whether to watch. Turned on again, it begins with a call.",
    },
  },
  returns: {
    type: "void",
    description: "Nothing. It stops when the component leaves the page.",
  },
  accessibility:
    "It shows nothing and says nothing. A canvas is an empty box to a screen reader: give it `role` and a name, or hide it if it is decoration.",
  motion: "All elements of the page share one observer for each kind of box.",
} as const satisfies Item;
