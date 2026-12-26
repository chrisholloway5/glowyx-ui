import type { ScrollRowOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { partsNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<ScrollRowOwnProps> = {
  label: {
    type: "string",
    description:
      'Required. What is in the row, such as "New arrivals". It names the region and its arrows, and with arrows="header" it is the heading.',
  },
  gap: {
    type: "Responsive<number | string>",
    default: "4",
    description: "The room between the items. A number counts quarter rems.",
  },
  itemWidth: {
    type: 'Responsive<number | string | "auto">',
    default: '"auto"',
    description:
      "How wide each item is, at most as wide as the row. auto is as wide as its content.",
  },
  perView: {
    type: "Responsive<number>",
    description:
      "How many items the row shows, in place of itemWidth. With 2.2 a piece of the third one peeps in, which says that there is more.",
  },
  respondTo: {
    type: '"screen" | "container"',
    default: '"screen"',
    description: "What the widths in the other props are widths of.",
  },
  snap: {
    type: '"none" | "start" | "center"',
    default: '"none"',
    description: "Where an item comes to rest after a swipe. none leaves it where it stops.",
  },
  arrows: {
    type: '"none" | "sides" | "header"',
    default: '"sides"',
    description:
      "sides shows them over both ends, to people with a mouse. header shows them in a line above, beside label as a heading. none leaves them out.",
  },
  headingLevel: {
    type: "2 | 3 | 4 | 5 | 6",
    default: "2",
    description: 'The level of the heading with arrows="header".',
  },
  fade: {
    type: "boolean",
    default: "true",
    description: "Fades an item that is cut at the edge. A whole one never fades.",
  },
  scrollbar: {
    type: "boolean",
    default: "false",
    description: "Shows the browser's scrollbar.",
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "How large the arrows are: 32 or 40px.",
  },
  bleed: {
    type: "number | string",
    default: "1.5",
    description:
      "How far the row runs over the room at both sides, while the first and the last item line up with the text. The default is the room that a focus ring needs.",
  },
  onEndReached: {
    type: "() => void",
    description: "Called when the last item is in sight, and again when another one is the last.",
  },
  previousLabel: {
    type: "string",
    default: '"Previous"',
    description: "The name of the arrow back. That of the row is read after it.",
  },
  nextLabel: {
    type: "string",
    default: '"Next"',
    description: "The name of the arrow on. That of the row is read after it.",
  },
};

export default {
  kind: "component",
  id: "scroll-row",
  title: "Scroll Row",
  description: "A row that scrolls sideways, with arrows and snapping: cards, filters, pictures.",
  category: "layout",
  keywords: [
    "carousel",
    "horizontal scroll",
    "card row",
    "scroll snap",
    "shelf",
    "slider",
    "chips",
  ],
  imports: ["ScrollRow", "ScrollRowItem", "ScrollRowViewport"],
  usage:
    '<ScrollRow label="Days" itemWidth={48} snap="start">\n  <ScrollRowViewport>\n    <ScrollRowItem>Monday</ScrollRowItem>\n    <ScrollRowItem>Tuesday</ScrollRowItem>\n    <ScrollRowItem>Wednesday</ScrollRowItem>\n  </ScrollRowViewport>\n</ScrollRow>',
  examples: ["scroll-row-basic", "scroll-row-filters", "scroll-row-header", "scroll-row-bleed"],
  exampleTitles: {
    "scroll-row-header": "Arrows beside the heading",
    "scroll-row-bleed": "To the edge of the screen",
  },
  notes: [
    {
      id: "how-it-scrolls",
      title: "How it scrolls",
      text: "As the browser does it: with a finger, a trackpad, Shift and the wheel, or the arrow keys. A plain wheel moves the page and never the row. The row can't be dragged with a mouse, since that gets in the way of links and of marking text.",
    },
    {
      id: "own-arrows",
      title: "Arrows in a place of your own",
      text: 'Put `ScrollRowPrevious` and `ScrollRowNext` anywhere in the ScrollRow, with `arrows="none"`. They are there only when the row scrolls.',
      code: '<ScrollRow label="New arrivals" arrows="none">\n  <div className="flex items-center gap-2">\n    <h2 className="me-auto">New arrivals</h2>\n    <a href="/new">See all</a>\n    <ScrollRowPrevious />\n    <ScrollRowNext />\n  </div>\n  <ScrollRowViewport>…</ScrollRowViewport>\n</ScrollRow>',
    },
    {
      id: "to-the-edge",
      title: "To the edge of the screen",
      text: "Give `bleed` the margin of your page, and the cards run under it while the first one lines up with the text above. On a page without any margin set it to 0, or the row is a little wider than the page.",
    },
    {
      id: "loading-more",
      title: "Loading more",
      text: "Add items at the end when `onEndReached` is called. The row stays where it is. It does so too when items before those in sight come or go.",
    },
  ],
  props: [{ component: "ScrollRow", rows: props, inherits: partsNote }],
  size: {
    limit: 3_900,
    why: "The steps of the arrows, the fades, the anchoring that browsers lack sideways, and the arrows for two places.",
  },
  variants: {
    axes: {
      arrows: ["sides", "header", "none"],
      snap: ["none", "start", "center"],
      size: ["sm", "md"],
    },
    except: [{ when: { arrows: ["none"], size: ["sm"] }, why: "Without arrows there is no size." }],
  },
  keyboard: [
    {
      keys: "Tab",
      action:
        "Goes through the arrows and what is in the items. An item that was cut comes into sight.",
    },
    {
      keys: "Left arrow, Right arrow",
      action:
        "Scroll the row, when it has the focus: it does when no item holds a link or a button.",
    },
    {
      keys: "Enter, Space",
      action: "On an arrow: moves on by as many items as are wholly in sight.",
    },
  ],
  accessibility:
    'A region with a name and a list in it. The arrows are buttons that read "Next New arrivals". At an end the arrow says that it is unavailable and keeps the focus. All that they lead to can be reached without them. When everything fits there are no arrows, and the row is no stop of Tab.',
  motion:
    "The row glides to where an arrow leads. With reduced motion it jumps there. Nothing moves by itself.",
  variables: [
    {
      name: "--glowyx-scroll-row-button-size",
      default: "2.5rem",
      description:
        "How large a button at the side is. Under a finger it is as large as a finger needs.",
      part: ["scroll-row-previous", "scroll-row-next"],
    },
  ],
} as const satisfies Item;
