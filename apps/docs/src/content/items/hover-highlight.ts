import type { HoverHighlightItemOwnProps, HoverHighlightOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const hoverHighlightProps: PropDocs<HoverHighlightOwnProps> = {
  value: {
    type: "string | null",
    default: "null",
    description:
      "The value of the item the pane rests on while nothing is pointed at: the current page or the chosen tab. Without one it fades away.",
  },
  onHighlightChange: {
    type: "(value: string | null) => void",
    description:
      "Runs when the pane goes to another item, with its value, or with null when it fades away. For a picture or a text beside the list.",
  },
  follow: {
    type: '"hover" | "focus" | "both"',
    default: '"both"',
    description: "What the pane follows: the pointer, the focus of the keyboard, or both.",
  },
  variant: {
    type: '"fill" | "outline" | "underline"',
    default: '"fill"',
    description: "A pane behind the item, a thin line round it, or a bar at its foot.",
  },
  duration: {
    type: "number",
    default: "0.25",
    description: "How long the way to another item takes, in seconds.",
  },
};

const itemProps: PropDocs<HoverHighlightItemOwnProps> = {
  value: {
    type: "string",
    description: "Names the item for value and onHighlightChange. Each item needs one of its own.",
  },
};

export default {
  kind: "effect",
  id: "hover-highlight",
  title: "Hover Highlight",
  description: "A soft pane that glides to the item under the pointer or the focus.",
  category: "interactive-effects",
  keywords: [
    "sliding highlight",
    "hover background",
    "moving indicator",
    "navigation hover",
    "active indicator",
    "card hover",
  ],
  imports: ["HoverHighlight", "HoverHighlightItem"],
  usage:
    'export function Pages() {\n  return (\n    <HoverHighlight value="docs">\n      <nav aria-label="Main" style={{ display: "flex" }}>\n        <HoverHighlightItem\n          value="docs"\n          style={{ padding: "0.5rem 0.75rem", borderRadius: 8 }}\n          render={<a href="/docs" aria-current="page">Docs</a>}\n        />\n        <HoverHighlightItem\n          value="blog"\n          style={{ padding: "0.5rem 0.75rem", borderRadius: 8 }}\n          render={<a href="/blog">Blog</a>}\n        />\n      </nav>\n    </HoverHighlight>\n  );\n}',
  notes: [
    {
      id: "place",
      title: "Where it goes",
      text: "Put Hover Highlight round the list and not in its place: the pane is a `span` of its own, which a `ul` or a `tablist` may not hold. The items can be as deep inside as you like. Pass the link, button or tab itself as `render`, with its padding and corners: the pane takes its size and its corners from there.",
    },
    {
      id: "backgrounds",
      title: "Items with a background",
      text: 'The `fill` lies behind the items, so an item with a background of its own covers it. Leave that background out, or take `variant="outline"`, which lies on top.',
    },
    {
      id: "state",
      title: "It isn't a state",
      text: "The pane is decoration. Give the current link `aria-current`, a chosen tab or button its own state, and each item its focus ring.",
    },
    {
      id: "touch",
      title: "On a touch screen",
      text: "It doesn't follow a finger, since a pane that stays after a tap looks like a choice. It still rests on `value`.",
    },
  ],
  examples: [
    "hover-highlight-navigation",
    "hover-highlight-card-grid",
    "hover-highlight-list",
    "hover-highlight-outline",
    "hover-highlight-underline",
  ],
  props: [
    { component: "HoverHighlight", rows: hoverHighlightProps, inherits: renderNote("div") },
    { component: "HoverHighlightItem", rows: itemProps, inherits: renderNote("div") },
  ],
  variants: {
    axes: { variant: ["fill", "outline", "underline"], state: ["current", "empty"] },
    except: [
      {
        when: { variant: ["outline", "underline"], state: ["empty"] },
        why: "Without a current item there is no pane at rest, whatever its look.",
      },
    ],
  },
  accessibility:
    "The pane is hidden from screen readers and adds no role: the list, the navigation or the tabs inside stay yours. The focus of the keyboard moves it as the pointer does, and never in place of a focus ring. It goes past items that are disabled. In forced colours it is a line in the colour of a selection.",
  motion:
    "One pane glides from item to item and slows down towards the end. Where nothing was lit it fades in in place, so it never flies in from a corner. It moves by transform; its width, height and corners change on the way, which redraws the pane and lays out nothing else. With reduced motion it doesn't travel: it fades in at the new item.",
  variables: [
    {
      name: "--glowyx-hover-highlight-fill",
      type: "color",
      default: "var(--muted, oklch(0.955 0.006 265))",
      description: "The pane behind an item, or the line round it or under it.",
      part: ">span",
    },
    {
      name: "--glowyx-hover-highlight-duration",
      type: "time",
      default: "0.25s",
      description: "How long the way to another item takes; the duration prop comes before it.",
      part: ">span",
    },
  ],
} as const satisfies Item;
