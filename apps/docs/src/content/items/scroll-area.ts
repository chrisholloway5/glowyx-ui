import type { ScrollAreaProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { everyPropOf } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const scrollAreaProps = {
  fade: {
    type: '"mask" | "shadow" | "line"',
    description:
      'Fades the edges with more behind them, softly, with a shade or with a hairline. Default: none, or "mask" with scrollbar="hidden". Scroll Fade shows them.',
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
  "aria-label": {
    type: "string",
    description:
      "Names the scrolling element, which then is a region. Use aria-labelledby instead when a heading on the page names it.",
  },
  viewportRef: {
    type: "React.Ref<HTMLDivElement>",
    description: "A ref to the scrolling element, for scrolling it from code.",
  },
  onScroll: {
    type: "React.UIEventHandler<HTMLDivElement>",
    description:
      "Called as the content scrolls. The event's currentTarget is the scrolling element, so its scrollTop says how far.",
  },
} satisfies Partial<PropDocs<ScrollAreaProps>>;

export default {
  kind: "component",
  id: "scroll-area",
  title: "Scroll Area",
  description: "A scrolling region with a slim scrollbar drawn in the theme.",
  category: "layout",
  keywords: ["custom scrollbar", "scrollbar", "scroll view", "overflow"],
  imports: ["ScrollArea"],
  usage:
    'export function Tracking() {\n  const events = [\n    { status: "Out for delivery", when: "Today, 08:14", place: "Leeds" },\n    { status: "Arrived at the local depot", when: "Today, 05:40", place: "Leeds" },\n    { status: "Left the sorting centre", when: "Yesterday, 22:05", place: "Doncaster" },\n    { status: "Order received", when: "Monday, 09:47", place: "Bristol" },\n  ];\n\n  return (\n    <ScrollArea\n      aria-label="Tracking"\n      className="h-64 w-full max-w-sm rounded-md border border-border"\n    >\n      <div className="flex flex-col gap-4 p-4">\n        <p className="font-medium text-sm">Tracking for order #5306</p>\n        <ol className="flex flex-col gap-4">\n          {events.map((event) => (\n            <li key={event.when} className="flex flex-col gap-0.5">\n              <span className="font-medium text-sm">{event.status}</span>\n              <span className="text-muted-foreground text-xs">\n                {event.when}, {event.place}\n              </span>\n            </li>\n          ))}\n        </ol>\n      </div>\n    </ScrollArea>\n  );\n}',
  examples: ["scroll-area-basic", "scroll-area-horizontal"],
  props: [
    {
      component: "ScrollArea",
      rows: scrollAreaProps,
      inherits: everyPropOf("scroll-area", "Base UI Scroll Area"),
    },
  ],
  // Its bars follow what it holds.
  variants: null,
  notes: [
    {
      id: "pinned-and-hidden",
      title: "Pinned buttons and hidden text",
      text: "For a fade at the edges, use `fade`. To keep a button in place while the content scrolls, put it beside the Scroll Area, in a box with `position: relative`. Inside the Scroll Area, it scrolls away once the content has a form control with a `name`. If the content has visually hidden text of your own, wrap the content in a box with `position: relative`. Otherwise that text can add blank space at the end of the page.",
    },
  ],
  keyboard: [
    { keys: "Arrow keys", action: "Scroll the focused region." },
    { keys: "Page Up or Page Down", action: "Scrolls it by about a screen." },
    { keys: "Home or End", action: "Scrolls to the start or the end." },
  ],
  accessibility:
    "Once its content overflows, the scrolling region joins the Tab order, so keyboard users can scroll it. Name it with aria-label or aria-labelledby, or a screen reader has nothing to say when it stops there. The scrollbar is for the pointer and is hidden from screen readers. The region cuts off what reaches past its edge, so give content that holds controls some padding, or their focus rings are cut off too.",
  variables: [
    {
      name: "--glowyx-scroll-area-bar-size",
      default: "0.625rem",
      description: "How thick the scroll bar is.",
      part: "scroll-area-scrollbar",
    },
    {
      name: "--glowyx-scroll-area-thumb-radius",
      type: "radius",
      default: "calc(infinity * 1px)",
      description: "The corner of its thumb.",
      part: "scroll-area-thumb",
    },
  ],
} as const satisfies Item;
