import type { DateStripOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<DateStripOwnProps> = {
  value: {
    type: "PlainDate | null",
    description:
      'The chosen day, such as "2026-12-24", when you keep it yourself. null is none. The row moves to a value that is out of view.',
  },
  defaultValue: {
    type: "PlainDate | null",
    description: "The day at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: PlainDate) => void",
    description: "Runs with the day that was pressed. A second press on it leaves it chosen.",
  },
  days: {
    type: 'number | "auto"',
    default: "7",
    description:
      "How many days are seen, 1 to 31. auto shows as many as fit, 3 at least, and whole weeks where there is room for one and aligned is on.",
  },
  step: {
    type: "number",
    description:
      "How many days the buttons and a swipe go, no more than are seen. Without it, all that are seen.",
  },
  aligned: {
    type: "boolean",
    default: "true",
    description:
      "Begins with the first day of a week. With false it begins today, or at min when that is later, as booking pages do.",
  },
  min: { type: "PlainDate | null", description: "The first day that can be chosen." },
  max: { type: "PlainDate | null", description: "The last day that can be chosen." },
  isDateDisabled: {
    type: "DateMatcher",
    description: "Days that can't be chosen: a function, or a list of days and ranges.",
  },
  getDayDescription: {
    type: "(date: PlainDate) => string | undefined",
    description:
      "Said behind a date by screen readers: a price, or why the day can't be chosen. Without it, “unavailable”.",
  },
  marks: {
    type: "(date: PlainDate) => CalendarMark | readonly CalendarMark[] | null | undefined",
    description:
      "What is on a day: { tone, label, count? }. Drawn as up to three dots, and said as in “Events: 3”.",
  },
  renderDay: {
    type: "(date: PlainDate, state: CalendarDayState) => ReactNode",
    description:
      "What stands under the number of a day, such as a price. It has one short line. Say it with getDayDescription too.",
  },
  onPageChange: {
    type: "(page: { start, end }) => void",
    description: "Runs when other days come into view, for what you load by the page.",
  },
  findNextFree: {
    type: "(after: PlainDate) => PlainDate | null | undefined",
    description:
      "Gives the next free day after the last one in view. While no day in view is free, a button leads there.",
  },
  showMonth: { type: "boolean", default: "true", description: "Writes the month above the days." },
  withCalendar: {
    type: "boolean",
    default: "false",
    description: "Adds a button that opens the whole month, for days far away.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Days that are 52, 60 or 72 pixels high.",
  },
  name: {
    type: "string",
    description: "The name the day is submitted under. A Field can give it too.",
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description: "Refuses an empty value when its form is sent.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be used." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "One can look through the days and choose nothing. The value is submitted.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks it as wrong. In a Field, use the Field's invalid.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of names and numbers. Without it, the reader's own, or what a DateSettingsProvider says.",
  },
  timeZone: { type: "string", description: "Whose today it is." },
  weekStartsOn: {
    type: "Weekday",
    description: "0 for Sunday to 6 for Saturday. Without it, the locale's.",
  },
  system: {
    type: "CalendarSystem",
    description: "Months of another kind than the Gregorian ones. Values stay as they are.",
  },
  today: {
    type: "PlainDate",
    description: "Without it, the reader's own day, or that of timeZone.",
  },
  now: {
    type: "string | number | Date",
    description: "The moment on the server, so that it can draw the days of today too.",
  },
  labels: {
    type: "Partial<DateStripLabels>",
    description:
      "Your own words: previousDays, nextDays, backTo(date), nextFree(date), outOfRange, and those of DateSettingsProvider.",
  },
};

export default {
  kind: "component",
  id: "date-strip",
  title: "Date Strip",
  description: "One row of days to pick from, a week at a time, for phones and narrow places.",
  category: "dates",
  keywords: ["week strip", "horizontal calendar", "day picker", "booking", "appointment", "agenda"],
  imports: ["DateStrip"],
  usage:
    'export function DayView() {\n  const [day, setDay] = useState("2026-12-24");\n\n  return <DateStrip aria-label="Day" value={day} onValueChange={setDay} />;\n}',
  usageImports: [{ from: "react", names: ["useState"] }],
  clientUsage: true,
  examples: [
    "date-strip-basic",
    "date-strip-booking",
    "date-strip-with-calendar",
    "date-strip-auto",
    "date-strip-form",
  ],
  exampleTitles: {
    "date-strip-basic": "A phone's day view",
    "date-strip-booking": "Free places from today on",
    "date-strip-with-calendar": "The whole month behind a button",
    "date-strip-auto": "As many days as fit",
    "date-strip-form": "In a form",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "For a day that is near: today's agenda, a table this week, a delivery in the next days. For a birthday or a holiday next summer people need a Calendar or a Date Field. `withCalendar` puts one behind a button.",
    },
    {
      id: "loading",
      title: "What you load by the page",
      text: "`onPageChange` tells which days are seen now, once the row has come to rest. The page before and the one after are drawn as well, so `renderDay` and `marks` are asked about days a little outside it. Rows with `renderDay` are as high without a text as with one, so nothing moves when your data arrives.",
    },
    {
      id: "nothing-free",
      title: "When nothing is free",
      text: "Nobody wants to turn seven empty pages. Pass `findNextFree`, and a button leads to the next free day while all days in view are off. Its place is kept, so nothing below it moves.",
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the reader's day. Without a value or `today` it draws the row at its full size, and the days come in the browser. Pass the `locale` too, or the first paint is in American English.",
    },
  ],
  props: [
    {
      component: "DateStrip",
      rows,
      inherits: {
        text: "Name it with an aria-label, or put it in a Field. Every other prop goes to the box around the row. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      aligned: ["weeks", "from-today"],
      marks: ["none", "dots", "text"],
      state: ["default", "selected", "disabled"],
    },
    except: [
      {
        when: { size: ["sm"], marks: ["text"] },
        why: "The days of the small size are too narrow for a text under the number.",
      },
    ],
  },
  keyboard: [
    { keys: "Left or Right arrow", action: "Moves by a day, also to the next page." },
    { keys: "Home or End", action: "Moves to the first or the last day in view." },
    { keys: "Page Up or Page Down", action: "Moves by a page." },
    { keys: "Enter or Space", action: "Chooses the day." },
  ],
  accessibility:
    "The row is a grid named by its month. Tab reaches one day, and the arrow keys the others. Days are read in full, such as “Thursday 24 December 2026, Today, selected”. The keys also walk over days that can't be chosen, which say why if you tell them with `getDayDescription`. After a button or a swipe the days that came into view are said, such as “28 December 2026 – 3 January 2027”. Everything a swipe does, the two buttons do too. A chosen day that is out of view stays chosen, and a button brings it back.",
  motion:
    "The row glides to the next page and snaps to it. With reduced motion, and for days further away, it is there at once.",
  size: {
    limit: 6000,
    why: "A row that scrolls by pages without end, follows a swipe, the keys and its value, and is a form control with marks, texts and the whole month behind a button.",
  },
  variables: [
    {
      name: "--glowyx-date-strip-height",
      default: "3.75rem",
      description: "How high a day is.",
      part: "date-strip-tile",
    },
    {
      name: "--glowyx-date-strip-radius",
      type: "radius",
      default: "var(--radius)",
      description: "The corner of a day.",
      part: "date-strip-tile",
    },
    {
      name: "--glowyx-date-strip-fill",
      type: "color",
      default: "var(--primary)",
      description: "The day that is chosen. What stands on it stays `--primary-foreground`.",
      part: "date-strip-tile",
    },
  ],
} as const satisfies Item;
