import type { UseStickToBottomOptions, UseStickToBottomReturn } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseStickToBottomOptions> = {
  enabled: {
    type: "boolean",
    default: "true",
    description: "Pass false to never move the view. atEnd is still right then.",
  },
  threshold: {
    type: "number",
    default: "48",
    description: "How many pixels from the end still count as being there.",
  },
};

const rows: PropDocs<UseStickToBottomReturn> = {
  viewportRef: { type: "RefCallback<HTMLElement>", description: "For the element that scrolls." },
  contentRef: {
    type: "RefCallback<HTMLElement>",
    description: "For the element in it that grows.",
  },
  atEnd: {
    type: "boolean",
    description: "Whether the end is in view, or nearly. True on a server.",
  },
  following: {
    type: "boolean",
    description: "Whether the end will be kept in view. False once the reader has scrolled away.",
  },
  scrollToEnd: {
    type: "(options?: { behavior?: ScrollBehavior }) => void",
    description:
      'Goes to the end and follows again. Smoothly, or at once with behavior: "instant" and with reduced motion.',
  },
};

export default {
  kind: "hook",
  id: "use-stick-to-bottom",
  title: "useStickToBottom",
  description: "Keeps a scrolling area at its end while it grows, until the reader scrolls away.",
  category: "hooks",
  keywords: ["auto scroll", "chat scroll", "scroll to bottom", "log", "terminal", "follow", "tail"],
  imports: ["useStickToBottom"],
  usage:
    'export function Log({ lines }: { lines: string[] }) {\n  const { viewportRef, contentRef } = useStickToBottom();\n\n  return (\n    <section ref={viewportRef} tabIndex={0} aria-label="Log" className="h-64 overflow-y-auto">\n      <pre ref={contentRef}>{lines.join("\\n")}</pre>\n    </section>\n  );\n}',
  clientUsage: true,
  examples: ["use-stick-to-bottom-log", "use-stick-to-bottom-chat"],
  exampleTitles: {
    "use-stick-to-bottom-log": "A log, and how many lines are new",
    "use-stick-to-bottom-chat": "A chat, where your own message goes to the end",
  },
  notes: [
    {
      id: "two-elements",
      title: "Two elements",
      text: "One that scrolls, with a height and `overflow-y-auto`, and one in it that holds everything and grows. The hook watches the size of both, so a picture that loads late, an answer that gets longer or a phone's keyboard that opens doesn't lose the end.",
    },
    {
      id: "lets-go",
      title: "When it lets go",
      text: "When the reader goes up: with the wheel, a finger, a key or the scrollbar, or because the browser's search found something further up. Its own scrolling and a page that grows are never taken for that. Back within `threshold` of the end, it follows again.",
    },
    {
      id: "selection",
      title: "While text is selected",
      text: "The view holds still, so that nobody loses the line they are about to copy. It goes on when nothing is selected any more, unless a lot has come in the meantime: then the reader stays where they are.",
    },
    {
      id: "own-ref",
      title: "With a ref of your own",
      text: "`viewportRef` is a function. Join it with yours through `useMergedRefs`, as the first example does.",
      code: "const viewport = useRef<HTMLDivElement>(null);\nconst ref = useMergedRefs(viewportRef, viewport);",
    },
    {
      id: "older",
      title: "Older messages at the top",
      text: "For a reader further up, the browser keeps the place when something is put in above, except Safari. The hook leaves that to the browser.",
    },
  ],
  signature: "useStickToBottom(options?: UseStickToBottomOptions): UseStickToBottomReturn",
  parameters: {
    "options.enabled": options.enabled,
    "options.threshold": options.threshold,
  },
  returns: {
    type: "UseStickToBottomReturn",
    description:
      "Two refs, where the reader is, and a way to the end. It renders only when atEnd or following changes, not on every scroll.",
    rows,
  },
  accessibility:
    "It never moves the focus. Give the area a name and tabIndex 0, or the keyboard can't scroll it in every browser. When a button that jumps to the end goes away, put the focus on the area, as the first example does.",
  motion:
    "While something grows the view moves at once, since smooth scrolling that begins anew with each word never arrives. scrollToEnd is smooth, and at once with reduced motion.",
} as const satisfies Item;
