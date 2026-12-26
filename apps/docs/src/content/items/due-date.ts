import type { DueDateLabels, DueDateOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DueDateOwnProps> = {
  value: {
    type: "string | number | Date | null",
    description:
      "A day such as “2026-12-24”, which is due until its end, or a moment for a deadline with a time: an ISO text with its zone, milliseconds or a Date. Required.",
  },
  completedAt: {
    type: "string | number | Date | boolean | null",
    description:
      "When it was done, as a day or a moment. true when nobody knows when. It then says “Done”, and by how much it was late.",
  },
  soon: {
    type: "number | { hours: number }",
    default: "3",
    description:
      "From how many days before on it counts as near, or how many hours before a moment.",
  },
  format: {
    type: '"relative" | "date" | "both"',
    default: '"relative"',
    description:
      "Words up to six days ahead and 30 days after, and the date beyond them. The date alone. Or the words with the date behind them.",
  },
  variant: {
    type: '"text" | "icon" | "badge"',
    default: '"text"',
    description: "Words alone, words behind an icon that says the state too, or a badge.",
  },
  size: { type: '"sm" | "md"', default: '"md"', description: "12 or 14px." },
  placeholder: {
    type: "ReactNode",
    description: "What stands there without a value, such as “No due date”. Without it, nothing.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language. Without it, a DateSettingsProvider's, else the reader's own.",
  },
  timeZone: {
    type: "string",
    description:
      "Where the day ends, such as “Europe/London”. Without it, a DateSettingsProvider's, else where the reader is.",
  },
  hourCycle: {
    type: "12 | 24",
    description: "12 for AM and PM. Without it, what the language uses.",
  },
  now: {
    type: "string | number | Date",
    description:
      "The time on the server, for the words in its HTML. Without it that has the date, and the words follow when the page is hydrated.",
  },
  labels: { type: "Partial<DueDateLabels>", description: "Your own words, as listed below." },
  children: {
    type: "({ state, days, text }) => ReactNode",
    description:
      "Draws your own content. state and days are null until it is known what day it is, and days is below 0 when it is over.",
  },
};

const labelRows: PropDocs<DueDateLabels> = {
  due: {
    type: "(when: string) => string",
    default: '"Due tomorrow"',
    description: "Up to six days ahead.",
  },
  dueOn: {
    type: "(date: string) => string",
    default: '"Due 24 Dec"',
    description: "Further away.",
  },
  at: {
    type: "(day: string, time: string) => string",
    default: '"today at 17:00"',
    description: "The day and the time of a moment that is today or tomorrow.",
  },
  overdue: {
    type: "(length: string) => string",
    default: '"3 days overdue"',
    description: "Since yesterday or longer.",
  },
  overdueSince: {
    type: "(time: string) => string",
    default: '"Overdue since 17:00"',
    description: "A moment that is over since today, or for less than twelve hours.",
  },
  overdueOn: {
    type: "(date: string) => string",
    default: '"24 Nov, overdue"',
    description: "After more than 30 days.",
  },
  done: { type: "string", default: '"Done"', description: "Without a date for it." },
  doneOn: {
    type: "(date: string) => string",
    default: '"Done 23 Dec"',
    description: "In time.",
  },
  doneLate: {
    type: "(length: string) => string",
    default: '"Done 2 days late"',
    description: "Too late.",
  },
  both: {
    type: "(words: string, date: string) => string",
    default: '"Due tomorrow · 24 Dec"',
    description: "With both as the format.",
  },
};

export default {
  kind: "component",
  id: "due-date",
  title: "Due Date",
  description: "Due tomorrow, 3 days overdue, done: a deadline that says how close it is.",
  category: "dates",
  keywords: ["deadline", "overdue", "task", "invoice", "days left", "late", "reminder"],
  imports: ["DueDate"],
  usage: '<DueDate value="2026-12-24" />',
  examples: ["due-date-list", "due-date-invoice", "due-date-done"],
  exampleTitles: {
    "due-date-list": "Tasks",
    "due-date-invoice": "Invoices, in the zone of the company",
    "due-date-done": "Done in time, and late",
  },
  notes: [
    {
      id: "end",
      title: "When a day is over",
      text: "A day is due until its end: on the 24th it says “Due today”, and it is overdue from the 25th on. Which day it is depends on where one is. Without `timeZone` that is where the reader is. For an invoice that has to be paid by midnight in London, say so. A moment is overdue one minute after it. Until the day ends, and for twelve hours in any case, it then says since when, so that five minutes after midnight aren't a day.",
      code: '<DueDate value="2026-12-24" timeZone="Europe/London" />\n<DueDate value="2026-12-24T17:00:00Z" soon={{ hours: 24 }} />',
    },
    {
      id: "midnight",
      title: "It turns by itself",
      text: "At midnight, and when a moment has passed, the words change without a reload. All of them on a page share one timer, also in a table with hundreds of rows.",
    },
    {
      id: "server",
      title: "On a server",
      text: "By the time a page is read, the day may be another one. So the server's HTML has the date, and the words follow when the page is hydrated. If your server renders each request, pass its time as `now`, with the reader's `timeZone` if you know it. For a whole page set both on DateSettingsProvider.",
    },
    {
      id: "sorting",
      title: "In a table",
      text: 'Sort and filter by the value and not by the words. With `format="date"` a column stays narrow, and an icon says what the colour says. Give it the class `whitespace-nowrap` where the columns are narrow.',
    },
    {
      id: "own",
      title: "Your own form",
      text: "A function gets the state, the days until then and the text. It keeps the element, its colour and the timer.",
      code: "<DueDate value={task.due}>\n  {({ days, text }) => (days !== null && days < 0 ? <strong>{text}</strong> : text)}\n</DueDate>",
    },
  ],
  props: [
    {
      component: "DueDate",
      rows,
      inherits: {
        text: "Every other prop goes to the element, which is",
        label: "a time",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/time",
      },
    },
    { component: "DueDateLabels", rows: labelRows },
  ],
  variants: {
    axes: {
      variant: ["text", "icon", "badge"],
      format: ["relative", "date", "both"],
      size: ["sm", "md"],
      state: ["upcoming", "soon", "today", "overdue", "done"],
    },
    except: [
      {
        when: { variant: ["text"], format: ["date"], state: ["soon", "today", "overdue", "done"] },
        why: "A date alone says its state with an icon, so that it is the same as the variant icon.",
      },
    ],
  },
  accessibility:
    "A `time` element with the machine's date in `dateTime`. The state is in the words, and never in the colour alone. With the date as the format the words are there for screen readers, and an icon stands for them. The text changes without an announcement, or a list of tasks would speak at midnight.",
  motion: "Nothing moves.",
} as const satisfies Item;
