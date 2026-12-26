import type { StickyBarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<StickyBarOwnProps> = {
  edge: {
    type: '"top" | "bottom"',
    default: '"top"',
    description: "The edge it sticks to.",
  },
  offset: {
    type: '"auto" | number | string',
    default: '"auto"',
    description:
      "How far from the edge it sticks. auto is next to the bars that stick there already. With a length it stands exactly there, and neither the other bars nor the page hear of it. A number counts quarter rems.",
  },
  order: {
    type: "number",
    default: "0, or 1 with stuckOnly",
    description:
      "Its place among the bars at one edge. A lower number is nearer to the edge, and bars with the same one stand as they do in the document.",
  },
  variant: {
    type: '"plain" | "surface" | "floating"',
    default: '"plain"',
    description:
      "plain has no look. surface gets the page's background, a blur and a hairline once it sticks. floating is a rounded card that keeps clear of the edge.",
  },
  hideOnScroll: {
    type: "boolean",
    default: "false",
    description:
      "Lets it leave while people scroll towards the end. It comes back when they turn round, and when the keyboard's focus gets into it.",
  },
  stuckOnly: {
    type: "boolean",
    default: "false",
    description: "Shows it only while it sticks. It takes no room in the page.",
  },
  onStuckChange: {
    type: "(stuck: boolean) => void",
    description: "Called when it begins to stick, and when it stops.",
  },
};

export default {
  kind: "component",
  id: "sticky-bar",
  title: "Sticky Bar",
  description:
    "Keeps a bar in sight while people scroll, and lets it look different once it sticks.",
  category: "layout",
  keywords: ["sticky header", "position sticky", "sticky filters", "buy bar", "fixed bar", "affix"],
  imports: ["Button", "StickyBar"],
  usage:
    '<StickyBar edge="bottom" variant="surface" className="flex justify-between gap-4 p-4">\n  <span>£38.00</span>\n  <Button>Add to basket</Button>\n</StickyBar>',
  examples: ["sticky-bar-basic", "sticky-bar-buy", "sticky-bar-stacked", "sticky-bar-stuck-only"],
  exampleTitles: {
    "sticky-bar-buy": "A price and a button at the bottom",
    "sticky-bar-stacked": "One bar below another",
    "sticky-bar-stuck-only": "A title that appears",
  },
  notes: [
    {
      id: "where-to-put-it",
      title: "Where to put it",
      text: "Straight into the element that holds what it belongs to. A bar sticks as long as the element around it is in sight, and not a moment longer: in a small box of its own it has no room to stick. It finds the area that scrolls by itself, a panel as well as the page.",
      code: '<main>\n  <h1>Walks</h1>\n  <StickyBar variant="surface">…</StickyBar>\n  <ul>…</ul>\n</main>',
    },
    {
      id: "it-does-not-stick",
      title: "When it doesn't stick",
      text: "Then an element around it has `overflow: hidden` or `overflow: auto`, often only to cut something off at the side. The browser takes that element for the one that scrolls. In development the bar names it in the console. `overflow: clip` cuts off the same way and lets the bar stick.",
    },
    {
      id: "looks",
      title: "Another look while it sticks",
      text: "It has `data-stuck` then. Use `data-stuck:` on the bar itself and `group-data-stuck/sticky-bar:` on what is in it. Leave its height as it is: a bar that gets lower as it sticks pulls the page up, which can make it stop sticking, and the page trembles.",
      code: '<StickyBar className="data-stuck:bg-card">\n  <span className="group-data-stuck/sticky-bar:font-semibold">Walks</span>\n</StickyBar>',
    },
    {
      id: "other-bars",
      title: "Several bars",
      text: 'Each tells the page its height in `--glowyx-inset-top` or `--glowyx-inset-bottom`, together with the header of App Shell, Bottom Nav and all else that does. So the next one stands below it, also when it wraps, and what gets the focus or is jumped to scrolls clear of them. When each section of a page has a bar of its own, they would all count: give those `offset="var(--glowyx-inset-top, 0px)"`, and each stands in the same place.',
    },
  ],
  props: [{ component: "StickyBar", rows: props, inherits: renderNote("div") }],
  variants: {
    axes: {
      edge: ["top", "bottom"],
      variant: ["plain", "surface", "floating"],
      hideOnScroll: ["off", "on"],
    },
  },
  accessibility:
    "It has no role of its own: give it one with render, such as a header or a nav with a name. It stays in its place in the document, so Tab gets to it in the order in which it is read. What has the focus never ends up behind it. A bar that has left comes back when the focus gets into it, and one with stuckOnly can't be reached while it isn't shown. A bar higher than half the window, as on a phone on its side or at 400% zoom, scrolls away with the page.",
  motion:
    "The surface fades in over 150 ms, and a bar that leaves slides out in 200 ms. With reduced motion both happen at once.",
  variables: [
    {
      name: "--glowyx-sticky-bar-radius",
      type: "radius",
      default: "calc(var(--radius) * 1.5)",
      description: "The corner of a bar that floats.",
    },
  ],
} as const satisfies Item;
