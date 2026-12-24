import type { UseScrollStateOptions, UseScrollStateReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseScrollStateOptions> = {
  target: {
    type: "RefObject<Element | null>",
    default: "the page",
    description: "The ref of the area that scrolls.",
  },
  threshold: {
    type: "number",
    default: "8",
    description:
      "How far, in px, a move has to go the other way before direction turns round, so that a trembling finger doesn't turn it.",
  },
  axis: { type: '"x" | "y"', default: '"y"', description: "Which way the area scrolls." },
};

const rows: PropDocs<UseScrollStateReturn> = {
  atStart: {
    type: "boolean",
    description: "Whether it stands at its start, or within 1px of it.",
  },
  atEnd: {
    type: "boolean",
    description: "Whether nothing follows. Also true when everything fits.",
  },
  direction: {
    type: '"forward" | "back" | null',
    description: 'The way it last moved: "forward" is towards the end. null until it moves.',
  },
  overflowing: { type: "boolean", description: "Whether there is more than fits." },
  subscribe: {
    type: "(listener: (progress: number) => void) => () => void",
    description:
      "Calls the listener with how far it is scrolled, from 0 to 1, at once and after each move, without rendering. Returns the function that ends it.",
  },
};

export default {
  kind: "hook",
  id: "use-scroll-state",
  title: "useScrollState",
  description:
    "Tells whether the page or an area is at its start, at its end, and which way it moves.",
  category: "hooks",
  keywords: [
    "scroll position",
    "scroll direction",
    "sticky header",
    "hide on scroll",
    "scroll progress",
    "scroll shadow",
    "back to top",
  ],
  imports: ["useScrollState"],
  usage:
    'export function Header() {\n  const { atStart } = useScrollState();\n\n  return (\n    <header className={atStart ? "sticky top-0" : "sticky top-0 border-border border-b"}>\n      Harbour News\n    </header>\n  );\n}',
  clientUsage: true,
  examples: [
    "use-scroll-state-basic",
    "use-scroll-state-direction",
    "use-scroll-state-area",
    "use-scroll-state-progress",
  ],
  exampleTitles: {
    "use-scroll-state-basic": "A header that gets a line",
    "use-scroll-state-direction": "A bar that goes on the way down",
    "use-scroll-state-area": "Whether more follows",
  },
  notes: [
    {
      id: "every-pixel",
      title: "For every pixel, subscribe",
      text: "The component renders only when one of the answers changes. What follows the scrolling exactly, such as a progress bar, takes `subscribe` and writes to its element itself.",
      code: 'useEffect(\n  () => subscribe((progress) => {\n    bar.current?.style.setProperty("--progress", String(progress));\n  }),\n  [subscribe],\n);',
    },
    {
      id: "own-scrolling",
      title: "Moves that nobody made",
      text: "When something above grows, or the end is taken away, the browser moves the area by itself. `direction` stays as it was, so a bar that hides on the way down doesn't jump.",
    },
    {
      id: "late-elements",
      title: "An area that comes later",
      text: "The area may appear, change or go away later, as long as the component that calls `useScrollState` renders when it does. With `ScrollArea`, give the ref to `viewportRef`: that is the element that scrolls.",
    },
  ],
  signature: "useScrollState(options?: UseScrollStateOptions): UseScrollStateReturn",
  parameters: {
    "options.target": options.target,
    "options.threshold": options.threshold,
    "options.axis": options.axis,
  },
  returns: {
    type: "UseScrollStateReturn",
    description:
      "Where it stands. On the server and before the first measure it is at its start and at its end, with nothing overflowing.",
    rows,
  },
  accessibility:
    "Keep what you hide on the way down in reach of the keyboard: show it again while the focus is in it, as the second example does. An area that scrolls and holds nothing focusable needs `tabIndex={0}`, a role and a name, so that people can scroll it with the keys.",
  motion:
    "The hook moves nothing. All who ask about the same area share one listener, which reads once a frame.",
} as const satisfies Item;
