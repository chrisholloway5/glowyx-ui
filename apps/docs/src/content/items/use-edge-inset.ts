import type { UseEdgeInsetOptions } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseEdgeInsetOptions> = {
  active: {
    type: "boolean",
    default: "true",
    description:
      "false gives the bar's room back. Set it when the bar begins to leave, so that the others move with it.",
  },
  order: {
    type: "number",
    default: "0",
    description:
      "Bars with a lower number are nearer the edge. Those with the same number stand in the order they came.",
  },
  container: {
    type: "RefObject<HTMLElement | null>",
    description:
      "The element that scrolls, when it isn't the page. The variables are set on it, so the bars have to be inside it.",
  },
};

export default {
  kind: "hook",
  id: "use-edge-inset",
  title: "useEdgeInset",
  description: "Lets bars fixed to an edge make room for each other and for what has focus.",
  category: "hooks",
  keywords: ["sticky bar", "fixed footer", "cookie bar", "scroll padding", "overlap", "safe area"],
  imports: ["useEdgeInset"],
  usage:
    'export function SaveBar() {\n  const bar = useEdgeInset("bottom");\n\n  return (\n    <div ref={bar} className="fixed inset-x-0 bottom-[var(--glowyx-inset-before,0px)] bg-card p-4">\n      Unsaved changes\n    </div>\n  );\n}',
  clientUsage: true,
  examples: ["use-edge-inset-basic"],
  exampleTitles: { "use-edge-inset-basic": "Two bars and a floating button" },
  notes: [
    {
      id: "variables",
      title: "What it sets",
      text: "Each bar gets `--glowyx-inset-before`, the height of the bars nearer the edge: use it as the bar's `bottom` or `top`. The page gets `--glowyx-inset-bottom` or `--glowyx-inset-top`, the height of all bars there. Margins count, so give a floating bar its gap as a margin. The hook also adds that height, and 8px for a focus ring, to the page's `scroll-padding`, on top of your own, and takes everything back when the last bar goes.",
    },
    {
      id: "scroll-margins",
      title: "Headings with a margin of their own",
      text: "The browser adds a heading's `scroll-margin-top` to the page's `scroll-padding-top`. So the hook also writes `--glowyx-kept-top`, the room that the padding keeps already, and the library's headings, sections and list items take it off their own margin. Do the same in yours. A box that scrolls by itself and has a bar of its own sets `--glowyx-sticky-top` to the bar's height and `--glowyx-kept-top` to `0px`.",
      code: "h2 {\n  scroll-margin-top: calc(var(--glowyx-inset-top, 0px) - var(--glowyx-kept-top, 0px) + 1rem);\n}",
    },
    {
      id: "stay-clear",
      title: "Things that only stay clear",
      text: "A chat button isn't a bar. Give it `edgeInsetStyle`, which works in a server component too, and its gap as a margin. If you copied the source, it is in `@/lib/edge-inset`.",
      code: '<Button className="fixed end-6 mb-6" style={edgeInsetStyle("bottom")}>\n  Help\n</Button>',
    },
    {
      id: "end-of-page",
      title: "The end of the page",
      text: "Leave room below the last line, or a bar covers it for good.",
      code: '<main className="pb-[var(--glowyx-inset-bottom,0px)]" />',
    },
    {
      id: "toasts",
      title: "Toasts above the bars",
      text: "Toaster stays above the bars by itself. So it does with a Selection Bar, a Save Bar or FormActions that stick to the window's edge only for a while: these tell the page with `--glowyx-covered-bottom` how much they cover, and `edgeInsetStyle` reads that too. For something of your own that stays clear, take the larger of the two.",
      code: '<div className="fixed end-6 bottom-[calc(max(var(--glowyx-inset-bottom,0px),var(--glowyx-covered-bottom,0px))+1.5rem)]" />',
    },
    {
      id: "phones",
      title: "Phones with a home bar",
      text: "The bar at the edge covers the strip that a phone keeps for itself, so it needs room there. One that stands on another bar doesn't. This padding is right for both:",
      code: '<div className="pb-[max(0px,calc(env(safe-area-inset-bottom)-var(--glowyx-inset-before,0px)))]" />',
    },
  ],
  signature:
    'useEdgeInset(edge: "top" | "bottom", options?: UseEdgeInsetOptions): RefCallback<HTMLElement>',
  parameters: {
    edge: { type: '"top" | "bottom"', description: "The edge the bar is fixed to." },
    "options.active": options.active,
    "options.order": options.order,
    "options.container": options.container,
  },
  returns: {
    type: "RefCallback<HTMLElement>",
    description: "The ref for the bar. It is the same function in every render.",
  },
  accessibility:
    "A control that is reached with Tab scrolls clear of the bars instead of hiding behind one (WCAG 2.4.11). When Tab leads into a bar that has left, and you set `active` again for the focus, the page stays where it is.",
  motion:
    "The hook moves nothing. To let bars glide, add `transition-[bottom] duration-150 motion-reduce:transition-none` to them. One that comes back for Tab is there at once.",
  size: {
    limit: 1600,
    why: "Browsers scroll a page for each letter and for Tab in a bar that sticks, each in its own way, and the hook keeps it still.",
  },
} as const satisfies Item;
