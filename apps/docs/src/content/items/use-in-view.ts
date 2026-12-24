import type { UseInViewOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseInViewOptions> = {
  rootMargin: {
    type: "string",
    default: '"0px"',
    description:
      'Grows or shrinks the area that counts as on screen: one to four values in px or %, each with its unit. "200px 0px" reports an element 200px before it scrolls into view.',
  },
  root: {
    type: "RefObject<Element | null>",
    description:
      "The scrolling box to measure against, by default the window. Until the box is there the element isn't watched.",
  },
  amount: {
    type: "number",
    default: "0",
    description:
      "How much of the element must be seen, from 0 to 1. With 0 any part will do. An element larger than the window, or than root, has to fill that share of it instead: otherwise it could never be seen by half.",
  },
  once: {
    type: "boolean",
    default: "false",
    description:
      "Stops watching once the element has been seen. The answer then stays true for good, also when another element takes its place. Give the component a new key to start again.",
  },
  initial: {
    type: "boolean",
    default: "false",
    description:
      "The answer before the first look, and in a server's HTML. Set it for what stands at the top of the page.",
  },
  onInViewChange: {
    type: "(inView: boolean, entry: IntersectionObserverEntry | null) => void",
    description:
      "Called after each change of the answer, but not when the first look only confirms initial. It may be a new function in every render. The entry is null when the element is gone, or the browser has no IntersectionObserver.",
  },
};

export default {
  kind: "hook",
  id: "use-in-view",
  title: "useInView",
  description: "Whether an element is on screen.",
  category: "hooks",
  keywords: [
    "intersection observer",
    "visible",
    "on screen",
    "scroll into view",
    "lazy load",
    "infinite scroll",
    "viewport",
    "impression",
    "threshold",
  ],
  imports: ["useInView"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage:
    'export function Clip() {\n  const box = useRef<HTMLDivElement>(null);\n  const inView = useInView(box);\n\n  return <div ref={box}>{inView ? "Playing" : "Paused"}</div>;\n}',
  clientUsage: true,
  examples: ["use-in-view-basic", "use-in-view-once", "use-in-view-amount", "use-in-view-infinite"],
  exampleTitles: {
    "use-in-view-once": "Load a map when it comes near",
    "use-in-view-amount": "Count an advert seen by half",
    "use-in-view-infinite": "Load the next page at the end of a list",
  },
  notes: [
    {
      id: "margin-does-nothing",
      title: "When rootMargin does nothing",
      text: "The margin grows the window, or the box in `root`. An element inside a scrolling box is cut off by that box first, so without `root` a margin has no effect there. It has none either in a frame from another site.",
      code: 'const list = useRef<HTMLDivElement>(null);\nconst nearEnd = useInView(end, { root: list, rootMargin: "0px 0px 200px 0px" });',
    },
    {
      id: "endless-lists",
      title: "Lists that load on",
      text: "`onInViewChange` tells of changes only. If the end of the list is still in view after a page has arrived, nothing changes and nothing more is loaded. So load in an effect that depends on the answer and on the number of rows, as the example does, and keep a button beside it.",
    },
    {
      id: "never-hidden",
      title: "Nothing hidden for good",
      text: "Text that stays invisible until it is seen is missing on paper, where nobody scrolls, and for whoever searches the page. Hide it only where a script runs, and show it in print with `print:opacity-100`.",
    },
    {
      id: "late-elements",
      title: "An element that comes later",
      text: "The element may appear, change or go away later, as long as the component that calls `useInView` renders when it does. An element that only a child component shows or hides goes unnoticed: call the hook in that child.",
    },
  ],
  signature: "useInView(ref: RefObject<Element | null>, options?: UseInViewOptions): boolean",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The ref of the element to watch." },
    "options.once": options.once,
    "options.amount": options.amount,
    "options.root": options.root,
    "options.rootMargin": options.rootMargin,
    "options.initial": options.initial,
    "options.onInViewChange": options.onInViewChange,
  },
  returns: {
    type: "boolean",
    description:
      "true while the element is on screen, by amount. It starts as initial, on the server too, and is false again once the element is gone, unless once is set and it has been seen. Where the browser has no IntersectionObserver it is always true.",
  },
  accessibility:
    "Let nothing depend on scrolling alone. Somebody who moves by headings or by Tab jumps past the end of a list, so a list that loads on needs a button as well, and a line that says how much is there.",
} as const satisfies Item;
