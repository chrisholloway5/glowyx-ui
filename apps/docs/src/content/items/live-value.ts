import type { LiveValueOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<LiveValueOwnProps> = {
  value: {
    type: "number | string | null",
    description:
      "The value now. A number, also one in a string, is written in the reader's language, and any other string as it is. null, undefined and NaN show a dash.",
  },
  format: {
    type: "Intl.NumberFormatOptions",
    description: "How the number is written: a currency, a unit, how many decimals.",
  },
  mark: {
    type: '"flash" | "arrow" | "none"',
    default: '"flash"',
    description: "What shows a change: a tint behind the value, an arrow before it, or nothing.",
  },
  good: {
    type: '"up" | "down" | "neither"',
    default: '"up"',
    description:
      "Which way is good, and so green. The other way is red. With neither both have one tint, or an arrow in the text's colour.",
  },
  hold: {
    type: "number",
    default: "800",
    description:
      "Milliseconds the mark stays after the last change, in tenths of a second. Less than 350 counts as 350, since a light that flashes more than three times a second can harm people.",
  },
  updatedAt: {
    type: "string | number | Date | null",
    description: "When the value was measured: an ISO text with its zone, milliseconds or a Date.",
  },
  staleAfter: {
    type: "number",
    description:
      "Seconds after updatedAt from which on the value counts as old: it is drawn paler, with a small clock before it.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. With it the server's HTML shows already that a value is old. Without it that follows when the page is hydrated.",
  },
  announce: {
    type: '"off" | "changes" | { every: number }',
    default: '"off"',
    description:
      "What a screen reader says by itself: nothing, each change but no more than one a second, or the newest value every so many seconds when it has changed.",
  },
  label: {
    type: "string",
    description: "What the value is, said before it by announce. It isn't seen.",
  },
  align: {
    type: '"start" | "end"',
    default: '"start"',
    description:
      "On which side the value stands in the room that is kept for longer ones. Take end in a column of numbers.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "14, 16 or 28 px. In a table take sm.",
  },
  compare: {
    type: "(value, before) => number",
    description:
      "Says which is more: above 0 when value is, below 0 when before is, 0 when nothing is to be marked. Without it numbers are compared, and other strings are only marked as changed.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    default: "the visitor's",
    description:
      "The language of the number. Without it the server writes en-US, and the visitor's own follows when the page is hydrated.",
  },
  labels: {
    type: "Partial<LiveValueLabels>",
    description:
      'The words for screen readers: up, down, stale, "out of date", and none, "no value".',
  },
  children: {
    type: "ReactNode",
    description:
      "Drawn in place of the written value, which is still what is compared and announced. No room is kept then.",
  },
};

export default {
  kind: "component",
  id: "live-value",
  title: "Live Value",
  description: "Marks a value for a moment when it rises or falls, and shows when it is old.",
  category: "data-display",
  keywords: ["real-time", "price flash", "ticker", "live data", "stale data", "stock price"],
  imports: ["LiveValue"],
  usage:
    'export function Price({ euros }: { euros: number }) {\n  return <LiveValue value={euros} format={{ style: "currency", currency: "EUR" }} />;\n}',
  examples: ["live-value-prices", "live-value-seats", "live-value-stale", "live-value-ticker"],
  exampleTitles: {
    "live-value-prices": "Prices in a table",
    "live-value-seats": "Seats left, read out",
    "live-value-stale": "A value that gets old",
    "live-value-ticker": "Rates in a marquee",
  },
  notes: [
    {
      id: "what-is-marked",
      title: "What is marked",
      text: "Each `value` you pass is compared with the one before, as it is written: from 1.001 to 1.002 both are 1.00, and nothing is marked. The first value isn't marked either, nor one that comes after a dash. When values come faster than `hold`, the mark stays and goes after the last, and it turns from green to red at most three times a second, however wildly they jump. It ends on the way the last one went. What changes off the screen or in a hidden tab is simply there when somebody looks.",
    },
    {
      id: "width",
      title: "Columns that stand still",
      text: "All digits are as wide as each other, and the room of the longest of the last eight values is kept. So a price that falls from 1,000 to 999 doesn't move what is beside it. The place for the arrow is there before the arrow comes, and that of the clock as soon as you pass `staleAfter`.",
    },
    {
      id: "old",
      title: "Old values",
      text: "A connection that is gone leaves the last value on the page, and it looks as good as new. Pass the time it was measured and how many seconds that is good for.",
      code: "<LiveValue value={reading.level} updatedAt={reading.at} staleAfter={30} />",
    },
  ],
  exceptions: [
    {
      check: "reduced-motion",
      example: "live-value-prices",
      why: "A new price comes every one and a half seconds, and its mark stands behind it for a moment: that is its job. It comes and goes without a fade, as its own test sees, and nothing beside it moves.",
    },
  ],
  props: [{ component: "LiveValue", rows, inherits: renderNote("span") }],
  variants: {
    axes: {
      mark: ["flash", "arrow", "none"],
      good: ["up", "down", "neither"],
      size: ["sm", "md", "lg"],
      state: ["still", "up", "down", "stale", "empty"],
    },
    except: [
      {
        when: { state: ["still", "stale", "empty"], good: ["down", "neither"] },
        why: "Without a change nothing is good or bad.",
      },
      {
        when: { mark: ["none"], state: ["up", "down", "stale"] },
        why: "Without a mark a change looks like any other value, and an old one as it does with an arrow.",
      },
    ],
  },
  accessibility:
    "Silent unless you ask: a price that is read out each second makes a page unusable. While a mark stands, the value is followed by the hidden word up or down, and an old one by out of date, so neither is told by colour alone. With announce a polite live region says the label, the value and which way it went. In forced colours the tint is a line around the value.",
  motion:
    "The tint comes at once and fades in half a second. With reduced motion it comes and goes without a fade.",
} as const satisfies Item;
