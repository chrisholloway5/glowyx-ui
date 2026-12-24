import type { RelativeTimeOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { renderNote } from "../shared/parts.ts";
import type { PropDocs } from "../types.ts";

const relativeTimeProps: PropDocs<RelativeTimeOwnProps> = {
  value: {
    type: "string | number | Date | null",
    description:
      "A moment, as an ISO text with its zone, milliseconds or a Date, or a day such as 2026-12-24. null and undefined draw nothing. So does anything else, with a warning in development.",
  },
  format: {
    type: '"auto" | "always" | "elapsed"',
    default: '"auto"',
    description:
      "auto says it in words and writes the date from threshold on. always keeps the words. elapsed says how long and not when: 3d.",
  },
  unitStyle: {
    type: '"long" | "short" | "narrow"',
    default: '"long"',
    description:
      'In English 3 hours ago, 3 hr. ago or 3h ago. With format="elapsed" the default is "narrow".',
  },
  numeric: {
    type: '"auto" | "always"',
    default: '"auto"',
    description: "auto says yesterday and tomorrow, always 1 day ago and in 1 day.",
  },
  threshold: {
    type: "number",
    default: "7",
    description: 'From how many days away on it is the date, with format="auto".',
  },
  dateStyle: {
    type: '"full" | "long" | "medium" | "short"',
    default: '"medium"',
    description: "How that date is written.",
  },
  tone: {
    type: '"default" | "muted"',
    default: '"default"',
    description: "The colour of the text around it, or muted beside what matters more.",
  },
  tooltip: {
    type: "boolean",
    default: "false",
    description: "Shows the full date and time on hover and focus. It is a tab stop then.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language. Default: that of DateSettingsProvider, else the visitor's once the page is hydrated, and en-US until then.",
  },
  timeZone: {
    type: "string",
    description:
      "Whose yesterday it is, such as Europe/Berlin. Default: that of DateSettingsProvider, else the visitor's.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for the words in its HTML. The visitor's own clock counts once the page is hydrated.",
  },
};

export default {
  kind: "component",
  id: "relative-time",
  title: "Relative Time",
  description: "How long ago or how soon, in the reader's language, kept up to date by itself.",
  category: "dates",
  keywords: ["time ago", "timeago", "from now", "yesterday", "timestamp", "last seen", "due"],
  imports: ["RelativeTime"],
  usage:
    'export function Edited() {\n  return (\n    <p>\n      Edited <RelativeTime value="2026-12-24T09:30:00Z" />\n    </p>\n  );\n}',
  examples: [
    "relative-time-basic",
    "relative-time-table",
    "relative-time-deadline",
    "relative-time-tooltip",
    "relative-time-sentence",
  ],
  exampleTitles: {
    "relative-time-basic": "Comments",
    "relative-time-table": "Short, in a table",
    "relative-time-deadline": "Days to come",
    "relative-time-tooltip": "With the full date",
    "relative-time-sentence": "Inside a sentence",
  },
  notes: [
    {
      id: "words",
      title: "When it says what",
      text: "Up to 45 seconds are now, and so is less than a minute ahead, because a server's clock and the visitor's never agree. Only full units count, so 90 minutes are 1 hour ago. Hours go up to 12, and further on the same day. After that, yesterday is the calendar's: 23:00 is 2 hours ago at 1:00 and yesterday at 14:00. Weeks and months are counted by the calendar too, and are never called last week or last month, which are other days.",
    },
    {
      id: "days",
      title: "Moments and days",
      text: "Pass a moment with its zone, or a day without a time. A day is never less than a day away: today, and not 14 hours ago. A time without a zone is refused, because a server and a visitor would read two moments in it.",
      code: '<RelativeTime value="2026-12-24T09:30:00Z" />\n<RelativeTime value="2026-12-24" />',
    },
    {
      id: "server",
      title: "On a server",
      text: "By the time a page is read, the words that a server wrote are wrong. So its HTML has the date, and the words follow when the page is hydrated. If your server renders each request, pass its time as `now` and the words are there from the start. Give it the visitor's `timeZone` as well if you know it, since yesterday depends on it. For a whole page, set both on DateSettingsProvider.",
      code: "<DateSettingsProvider now={Date.now()} timeZone={visitor.timeZone}>\n  <Comments />\n</DateSettingsProvider>",
    },
    {
      id: "sentences",
      title: "In a sentence",
      text: "Languages put the time in different places, so don't glue words to it in a page with several languages. `formatRelativeTime` gives the text to put into your translated sentence.",
      code: 'const when = formatRelativeTime(page.editedAt, { now, locale });\nt("editedBy", { name, when });',
    },
    {
      id: "cost",
      title: "Many of them",
      text: "All times on a page share one timer, which wakes up when the next text changes. A list of dates from last year has none.",
    },
  ],
  props: [{ component: "RelativeTime", rows: relativeTimeProps, inherits: renderNote("span") }],
  variants: {
    axes: {
      unitStyle: ["long", "short", "narrow"],
      tone: ["default", "muted"],
      tooltip: ["off", "on"],
    },
  },
  keyboard: [
    { keys: "Tab", action: "With `tooltip`, moves to the time and shows its full date." },
    { keys: "Escape", action: "Hides the full date." },
  ],
  accessibility:
    "A `time` element with the machine's date in `dateTime`. Its text changes without a word: in a live region a page of comments would never stop talking. A screen reader reads 3h ago and 3d as 3 hours ago and 3 days ago. With `tooltip` the full date is its description too. A finger can't hover, so where people need the exact time, write it out.",
  motion:
    "The tooltip fades in. With reduced motion it appears at once. The text itself never moves.",
} as const satisfies Item;
