import type { IndicatorOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const props: PropDocs<IndicatorOwnProps> = {
  label: {
    type: "string",
    description:
      'What the mark means, such as "3 unread messages", with the true number in it. Required, since a number alone says nothing. Pass "" when the page says it already.',
  },
  count: {
    type: "number",
    description: "The number. 0, a number below it and NaN show nothing.",
  },
  max: {
    type: "number",
    default: "99",
    description: "The highest number that is written out: from the next one on it says 99+.",
  },
  showZero: { type: "boolean", default: "false", description: "Shows a 0 too." },
  dot: {
    type: "boolean",
    default: "false",
    description: "A dot in place of the number. A count of 0 hides it too.",
  },
  content: {
    type: "ReactNode",
    description: 'A short text such as "New", or an icon, in place of the number.',
  },
  tone: {
    type: '"error" | "brand" | "info" | "success" | "warning" | "default"',
    default: '"error"',
    description: "What it means. brand is the primary colour, default a grey.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The mark's height: 16, 18 or 20px, and 8, 10 or 12px for a dot.",
  },
  position: {
    type: '"top-end" | "top-start" | "bottom-end" | "bottom-start"',
    default: '"top-end"',
    description: "The corner. The end is right, or left where people read from right to left.",
  },
  shape: {
    type: '"circle" | "square"',
    default: '"circle"',
    description:
      "The shape of what is inside. On a circle the mark sits on the round edge, as on an avatar or a round button, on a square on the very corner.",
  },
  inset: {
    type: "number | string",
    default: "0",
    description:
      "Moves the mark inwards, in px or as a CSS length, where a box around it would cut it off.",
  },
  pulse: {
    type: "boolean",
    default: "false",
    description: "A slow ring round the mark, for what is going on right now.",
  },
  live: {
    type: "boolean",
    default: "false",
    description: "Has a screen reader read the label when it changes, once in ten seconds at most.",
  },
  children: {
    type: "ReactNode",
    description:
      "One element, such as a button or an avatar. Without it the mark stands alone, as at the end of a row.",
  },
};

export default {
  kind: "component",
  id: "indicator",
  title: "Indicator",
  description: "A number or dot on the corner of an icon, a button or an avatar.",
  category: "data-display",
  keywords: ["notification badge", "unread count", "counter", "dot", "new", "overlay badge"],
  imports: ["Button", "Indicator"],
  usage:
    'export function Messages() {\n  return (\n    <Indicator count={3} label="3 unread messages">\n      <Button variant="outline">Messages</Button>\n    </Indicator>\n  );\n}',
  examples: ["indicator-basic", "indicator-on-an-avatar", "indicator-in-a-list", "indicator-live"],
  exampleTitles: {
    "indicator-in-a-list": "At the end of a row",
    "indicator-live": "A number that changes",
  },
  notes: [
    {
      id: "surface",
      title: "On a card or in colour",
      text: "A thin gap keeps the mark apart from what it lies on. It has the page's colour. On another surface name that one, on the Indicator or on anything around it.",
      code: '<div className="bg-card [--glowyx-indicator-gap:var(--card)]">…</div>',
    },
    {
      id: "cut-off",
      title: "When a box cuts it off",
      text: "The mark hangs over the corner by half of its size. A box that scrolls, or has `overflow-hidden`, cuts that off when there is no room around the element. Give the box some padding, or move the mark inwards with `inset`.",
    },
    {
      id: "indicator-or-badge",
      title: "Indicator, Badge or Status",
      text: "An Indicator is something new on another element. A `Badge` stands in the text by itself. A `Status` says in a word how something is. An `IconButton` has a count of its own in `badge`, which stays inside the button.",
    },
  ],
  props: [{ component: "Indicator", rows: props, inherits: renderNote("span") }],
  variants: {
    axes: {
      tone: ["error", "brand", "info", "success", "warning", "default"],
      size: ["sm", "md", "lg"],
      position: ["top-end", "top-start", "bottom-end", "bottom-start"],
      content: ["number", "over the maximum", "dot", "word"],
    },
    except: [
      {
        when: {
          content: ["number", "over the maximum", "word"],
          position: ["top-start", "bottom-end", "bottom-start"],
        },
        why: "A number and a word can stand on every corner too. The table shows each corner with a dot.",
      },
    ],
  },
  accessibility:
    "The mark itself is hidden, and the label takes its place: in the description of the button or link inside, after its name, or as text after a picture that can't take the focus. So write a label that is complete by itself. A number that changes isn't read out unless you set live, and then once in ten seconds at most, with the latest label. The mark never takes a press: it goes through to the element.",
  motion:
    "A new number grows by an eighth and back, once. The pulse is one CSS animation of size and opacity that lays nothing out again. With reduced motion the number changes without moving and the ring stands still.",
  variables: [
    {
      name: "--glowyx-indicator-fill",
      type: "color",
      default: "var(--primary)",
      description: "The mark, unless `tone` names another colour.",
      part: "indicator-mark",
    },
  ],
} as const satisfies Item;
