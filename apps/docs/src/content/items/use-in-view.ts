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
};

export default {
  kind: "hook",
  id: "use-in-view",
  title: "useInView",
  description: "Whether an element is on screen.",
  category: "hooks",
  keywords: ["intersection observer", "visible", "on screen", "scroll into view", "lazy load"],
  imports: ["useInView"],
  usageImports: [{ from: "react", names: ["useRef"] }],
  usage:
    'export function Clip() {\n  const box = useRef<HTMLDivElement>(null);\n  const inView = useInView(box);\n\n  return <div ref={box}>{inView ? "Playing" : "Paused"}</div>;\n}',
  clientUsage: true,
  examples: ["use-in-view-basic"],
  notes: [
    {
      id: "late-elements",
      title: "An element that comes later",
      text: "The element may appear, change or go away later, as long as the component that calls `useInView` renders when it does. An element that only a child component shows or hides goes unnoticed: call the hook in that child.",
    },
  ],
  signature: "useInView(ref: RefObject<Element | null>, options?: UseInViewOptions): boolean",
  parameters: {
    ref: { type: "RefObject<Element | null>", description: "The ref of the element to watch." },
    "options.rootMargin": options.rootMargin,
  },
  returns: {
    type: "boolean",
    description:
      "true while any part of the element is on screen. It starts as false, on the server too, and is false again once the element is gone. Where the browser has no IntersectionObserver it is always true.",
  },
} as const satisfies Item;
