import type { ScrollAreaProps, ScrollFadeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf, renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const scrollFadeProps: PropDocs<ScrollFadeOwnProps> = {
  axis: { type: '"y" | "x" | "both"', default: '"y"', description: "The way it scrolls." },
  variant: {
    type: '"mask" | "shadow" | "line"',
    default: '"mask"',
    description:
      "A mask lets the content melt into whatever is behind it. A shadow lays a soft shade over the edge. A line draws a hairline, as below a header that stays in place.",
  },
  size: {
    type: "number | string",
    default: "8",
    description:
      "How deep the fade is. A number counts quarter rems, so 8 is 2rem. A string is any CSS length. A line is always 1px.",
  },
  edges: {
    type: '"auto" | "always" | "start" | "end"',
    default: '"auto"',
    description:
      "Which edges fade: those with more behind them, both at all times, or only the first or the last when there is more.",
  },
};

const scrollAreaProps = {
  fade: {
    type: '"mask" | "shadow" | "line"',
    description:
      'The same looks for a Scroll Area. Without it nothing fades, unless scrollbar is "hidden": then it is "mask".',
  },
  scrollbar: {
    type: '"always" | "hover" | "hidden"',
    default: '"always"',
    description:
      "When the scrollbar shows: while there is overflow, only under the pointer and during scrolling, or never.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How thick the scrollbar is: 4 or 6px.",
  },
} satisfies Partial<PropDocs<ScrollAreaProps>>;

export default {
  kind: "component",
  id: "scroll-fade",
  title: "Scroll Fade",
  description: "Fades the edge of a scrolling area where there is more to see.",
  category: "layout",
  keywords: [
    "scroll shadow",
    "fade edge",
    "overflow gradient",
    "scroll mask",
    "more content",
    "hidden scrollbar",
  ],
  imports: ["ScrollFade"],
  usage:
    'export function Notes() {\n  return (\n    <ScrollFade aria-label="Notes" className="h-48">\n      <p>Water the plants on Tuesday and on Friday.</p>\n      <p>The spare key hangs in the shed, behind the ladder.</p>\n      <p>The post comes at eleven.</p>\n    </ScrollFade>\n  );\n}',
  examples: [
    "scroll-fade-basic",
    "scroll-fade-sideways",
    "scroll-fade-shadow",
    "scroll-fade-in-a-scroll-area",
  ],
  exampleTitles: { "scroll-fade-in-a-scroll-area": "In a Scroll Area" },
  notes: [
    {
      id: "which-one",
      title: "Scroll Fade or Scroll Area",
      text: "Scroll Fade is one element with the browser's own scrollbar. Scroll Area draws a slim scrollbar in the theme, and has the same looks in its `fade` prop. Take Scroll Fade for a row of filters or a list of your own, with `render={<ul />}`, and Scroll Area where people drag the scrollbar.",
    },
    {
      id: "hidden-scrollbars",
      title: "Hidden scrollbars",
      text: 'Without a scrollbar, a fade or arrows are the only sign that there is more. So hide it only together with one of them, and keep it for long lists: people who use a mouse without a wheel have nothing else to drag. In Scroll Fade the class `[scrollbar-width:none]` hides it, and in Scroll Area `scrollbar="hidden"`, which turns the fade on.',
    },
    {
      id: "size",
      title: "It needs a size",
      text: "Give it a height, or a width for a row, or let it fill what a flex box leaves with `flex-1`. Without one it grows with its content and has nothing to scroll. For room around the content use its padding, which scrolls along. Put a border and a background on a box around it: a mask fades what the element itself has at its corners.",
    },
  ],
  props: [
    { component: "ScrollFade", rows: scrollFadeProps, inherits: renderNote("div") },
    {
      component: "ScrollArea",
      rows: scrollAreaProps,
      inherits: everyPropOf("scroll-area", "Base UI Scroll Area"),
    },
  ],
  variants: {
    axes: {
      axis: ["x", "y", "both"],
      variant: ["mask", "shadow", "line"],
      edges: ["auto", "always", "start", "end"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "Stops at the area when nothing in it takes the focus." },
    { keys: "Arrow keys", action: "Scroll the focused area." },
  ],
  accessibility:
    "An area that scrolls and holds nothing to focus is a Tab stop, so that the arrow keys can scroll it. Name it with aria-label or aria-labelledby, and it is a region with that name. What gets the focus is scrolled clear of the fade. In forced colours, and where people ask for more contrast, a line takes the fade's place. While the area itself has the focus its mask is off, so that the focus ring shows whole.",
  motion: "Nothing moves by itself. The fade follows the scrolling.",
} as const satisfies Item;
