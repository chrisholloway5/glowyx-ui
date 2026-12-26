import type { DayHeadingOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DayHeadingOwnProps> = {
  date: {
    type: "string | null",
    description:
      "The day, such as 2026-12-24: the date of a group from groupByDay. null is its group without a time.",
  },
  headingLevel: {
    type: "1 | 2 | 3 | 4 | 5 | 6 | null",
    default: "3",
    description: "One below the heading of the list. null makes it plain text.",
  },
  variant: {
    type: '"plain" | "line" | "pill"',
    default: '"plain"',
    description: "At the start, between two lines as in a chat, or a small label in the middle.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "The text: 12 or 14px." },
  sticky: {
    type: "boolean",
    default: "false",
    description: "Keeps it at the top of what scrolls, until the next one comes.",
  },
  dateStyle: {
    type: '"full" | "long" | "medium" | "short"',
    default: '"long"',
    description:
      "How a day further away than six days is written. full has the weekday. The year is there only when it isn't this one.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language. Default: that of DateSettingsProvider, else the visitor's once the page is hydrated, and en-US until then.",
  },
  timeZone: {
    type: "string",
    description:
      "Where it is today. Default: that of DateSettingsProvider, else the visitor's. Give groupByDay the same.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server. Without it the server's HTML has the date, and Today follows in the browser.",
  },
  labels: {
    type: "Partial<DayHeadingLabels>",
    description:
      "Your own words: named, what a screen reader says for a day with a name, and noDate. Today and Yesterday come from the language.",
  },
  children: {
    type: "ReactNode",
    description: "What stands at the end, such as a sum or a count. It isn't part of the heading.",
  },
};

export default {
  kind: "component",
  id: "day-heading",
  title: "Day Heading",
  description: "Today, Yesterday or the date, over a chat, a feed or a list grouped by day.",
  category: "dates",
  keywords: ["date separator", "group by day", "date divider", "today", "yesterday", "timeline"],
  imports: ["DayHeading", "groupByDay"],
  usage:
    'export function Payments({ payments }: { payments: { id: string; at: string; to: string }[] }) {\n  const timeZone = "Europe/London";\n  return groupByDay(payments, (payment) => payment.at, { timeZone }).map(({ date, items }) => (\n    <section key={date}>\n      <DayHeading date={date} timeZone={timeZone} />\n      <ul>\n        {items.map(({ id, to }) => (\n          <li key={id}>{to}</li>\n        ))}\n      </ul>\n    </section>\n  ));\n}',
  examples: ["day-heading-feed", "day-heading-chat", "day-heading-sticky"],
  exampleTitles: {
    "day-heading-feed": "Payments with a sum for each day",
    "day-heading-chat": "Between messages",
    "day-heading-sticky": "In a long list",
  },
  notes: [
    {
      id: "grouping",
      title: "Whose days they are",
      text: "Cutting an ISO text to its first ten letters gives the days in Greenwich, so an evening in New York lands under tomorrow. `groupByDay` asks for the zone. Give the heading the same one, or set it once for both on DateSettingsProvider.",
    },
    {
      id: "midnight",
      title: "At midnight, and on a server",
      text: "A page that is left open changes Today to Yesterday by itself. A server doesn't know the reader's day, so without `now` its HTML has the date. The word follows in the browser at the same height.",
    },
    {
      id: "sticky",
      title: "Sticky headings",
      text: 'Put each heading and its items in a `section`, and the next heading pushes the last one away. What takes the focus beside the heading stops below it and not under it. On a card, pass `className="bg-card"`. A pill lets presses through to what is under it, but for links and buttons in it.',
    },
    {
      id: "older-items",
      title: "Older items loaded above",
      text: "In a chat the first day may be only half loaded. Use the day as the `key` of its group. The messages that come later join it, and the heading isn't drawn twice.",
    },
    {
      id: "marker",
      title: "In a chat with other marks",
      text: "Conversation Marker also draws unread messages, events and checkpoints in the same row. Take that one when a chat needs them, and Day Heading where days are headings to jump between.",
    },
  ],
  props: [{ component: "DayHeading", rows, inherits: renderNote("div") }],
  variants: {
    axes: {
      variant: ["plain", "line", "pill"],
      size: ["sm", "md"],
      sticky: ["off", "on"],
    },
    except: [
      {
        when: { variant: ["line"], sticky: ["on"] },
        why: "A line that stays at the top says nothing more than the pill, which covers less.",
      },
    ],
  },
  accessibility:
    "A real heading, so people can jump from day to day. Its name always has the whole date: “Today, Thursday 24 December 2026”. The lines are decoration. What stands at the end is read after the heading and isn't part of its name.",
  variables: [
    {
      name: "--glowyx-day-heading-radius",
      type: "radius",
      default: "min(calc(var(--radius) * 4), 0.875rem)",
      description: "The corner of a heading that is a pill.",
      part: "day-heading-pill",
    },
  ],
} as const satisfies Item;
