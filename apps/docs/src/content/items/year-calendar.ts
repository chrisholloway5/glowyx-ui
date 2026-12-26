import type { YearCalendarOwnProps, YearCalendarRangeProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

type Rows = Omit<YearCalendarRangeProps, "selection" | "value" | "defaultValue" | "onValueChange"> &
  Pick<YearCalendarOwnProps, "selection" | "value" | "defaultValue" | "onValueChange">;

const rows: PropDocs<Rows> = {
  year: {
    type: "number",
    description:
      "The year that is shown, when you keep it yourself. With startMonth, the year it starts in.",
  },
  defaultYear: {
    type: "number",
    default: "this year",
    description: "The year at the start. Without it, that of the chosen day comes first.",
  },
  onYearChange: {
    type: "(year: number) => void",
    description: "Called when another year is to be shown.",
  },
  startMonth: {
    type: "number",
    default: "1",
    description:
      "The first month, 1 to 12: 9 for a school year, 4 for a fiscal year that starts in April.",
  },
  marks: {
    type: "(date: string) => YearCalendarMark | YearCalendarMark[] | null",
    description:
      "What is on a day: { tone, label, name? }. The label is the kind of day, and name says which one it is. It is asked for each day of the year.",
  },
  spans: {
    type: "readonly YearCalendarSpan[]",
    description: "Days in a row, each drawn as one band: { start, end, tone, label, name? }.",
  },
  legend: {
    type: "boolean",
    default: "false",
    description: "Says below the months what the marks mean, and how many days each kind has.",
  },
  selection: {
    type: '"none" | "single" | "range"',
    default: '"none"',
    description: "What a press chooses: nothing, a day, or a first and a last day.",
  },
  value: {
    type: "string | { start, end } | null",
    description:
      'What is chosen, when you keep it yourself: "2026-12-24", or a range of two such days. null is none.',
  },
  defaultValue: {
    type: "string | { start, end } | null",
    default: "null",
    description: "What is chosen at the start.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      "Called with the day, or with both ends of a range once the second is chosen. The earlier day is its start.",
  },
  acrossDisabled: {
    type: "boolean",
    default: "false",
    description: "A range may run over days that can't be chosen.",
  },
  onDayPress: {
    type: "(date: string) => void",
    description: "Runs when a day that can be chosen is pressed. It works without a selection too.",
  },
  onMonthPress: {
    type: "(month: string) => void",
    description: 'Makes the name of each month a button. Runs with a month such as "2026-12".',
  },
  size: {
    type: '"sm" | "md"',
    default: '"md"',
    description: "Days of 24 or 28 pixels, and of 32 or 36 on a phone.",
  },
  loading: {
    type: "boolean",
    default: "false",
    description: "The marks are still on their way. The months pulse, and nothing is counted.",
  },
  scrollToToday: {
    type: "boolean",
    default: "false",
    description:
      "With one month below the other, as on a phone, brings the present one to the top when the calendar appears.",
  },
  min: {
    type: "string | null",
    description: "The first day that can be chosen. No year before its own can be shown.",
  },
  max: {
    type: "string | null",
    description: "The last day that can be chosen. No year after its own can be shown.",
  },
  isDateDisabled: {
    type: "DateMatcher",
    description: "Days that can't be chosen: a function, or a list of days and ranges.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be used." },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the names and the first day of the week. Without it, the reader's own, or what a DateSettingsProvider says.",
  },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    description: "The first day of the week, 0 for Sunday. Without it, the locale's.",
  },
  weekend: {
    type: "readonly Weekday[]",
    description: "The days off, which are drawn quietly. Without it, the locale's.",
  },
  timeZone: { type: "string", description: "Whose today it is. Without it, the reader's own." },
  now: {
    type: "string | number | Date",
    description: "The moment on the server, so that its HTML can show this year and today.",
  },
  labels: {
    type: "Partial<YearCalendarLabels>",
    description: "Your own words. Those you leave out are English, or a DateSettingsProvider's.",
  },
};

export default {
  kind: "component",
  id: "year-calendar",
  title: "Year Calendar",
  description: "Twelve small months at once, with days marked by kind, for holidays and leave.",
  category: "dates",
  keywords: [
    "annual calendar",
    "holidays",
    "leave planner",
    "absence",
    "school year",
    "fiscal year",
    "12 months",
    "year view",
  ],
  imports: ["YearCalendar"],
  usage:
    'export function Closures() {\n  return (\n    <YearCalendar\n      aria-label="When the shop is closed"\n      spans={[{ start: "2026-08-03", end: "2026-08-16", tone: "brand", label: "Closed" }]}\n      legend\n    />\n  );\n}',
  examples: ["year-calendar-holidays", "year-calendar-leave", "year-calendar-school"],
  exampleTitles: {
    "year-calendar-holidays": "Public holidays",
    "year-calendar-leave": "Days off, and asking for more",
    "year-calendar-school": "A year from September",
  },
  notes: [
    {
      id: "when",
      title: "When to use it",
      text: "To see a whole year and what kind of day each one is. To choose one date in a form, take a DateField.",
    },
    {
      id: "marks",
      title: "Marks and spans",
      text: "`marks` is asked for each day, and a mark is a tile. A span is a band from its first to its last day, through weeks and months. Two kinds on one day share its tile. Of three or more the first is drawn, with a small sign for each of three, and the name of the day says all of them.",
    },
    {
      id: "legend",
      title: "What the legend counts",
      text: "It counts days of the year that is shown. A day counts once for each kind, also when two spans of that kind overlap. A kind is a tone with a label, so give the same ones to all days that belong together, and what differs as `name`.",
    },
    {
      id: "surface",
      title: "On a card",
      text: "In one or two columns the year stays at the top while the page scrolls, on the colour of the page. On another surface set `--glowyx-year-calendar-surface`. If a bar of yours is fixed above it, set `--glowyx-sticky-top` to its height.",
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the reader's day. Without a `year` it draws the names of the months and the room for the days, and the browser fills them in. Pass `year`, `defaultYear` or `now` to have them at once. In a server component, give `spans`: `marks` is a function, and those stay in the browser.",
    },
  ],
  props: [
    {
      component: "YearCalendar",
      rows,
      inherits: {
        text: "Name it with aria-label. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      selection: ["none", "single", "range"],
      legend: ["hidden", "shown"],
      size: ["sm", "md"],
      state: ["default", "marked", "loading"],
    },
    except: [
      {
        when: { legend: ["shown"], state: ["loading"] },
        why: "Before the marks are there, a legend has nothing to say.",
      },
    ],
  },
  keyboard: [
    { keys: "Arrow keys", action: "Move by a day or a week, also into the next month and year." },
    { keys: "Home or End", action: "Moves to the first or the last day of the week." },
    { keys: "Page Up or Page Down", action: "Moves by a month." },
    { keys: "Shift + Page Up or Page Down", action: "Moves by a year." },
    { keys: "Enter or Space", action: "Chooses the day." },
    { keys: "Escape", action: "Takes back the first day of a range that has no last one yet." },
  ],
  accessibility:
    "Each month is a table named by its month. When days can be pressed it is a grid: Tab reaches one day of the year, and the arrow keys the others. Such a day is read in full, as in “Thursday 24 December, Today, Public holiday: Christmas Eve”. When nothing can be pressed, the days are plain table cells to read, and only today and marked ones have more than their number. Kinds differ by a small sign as well as by colour, the same one as in the legend, which is a list. Days are at least 24 or 28 pixels high, so give people who press them the larger ones. With the half of a range chosen, a screen reader hears what comes next.",
  motion: "The months pulse while `loading`. With reduced motion they only have a grey ground.",
  size: {
    limit: 5800,
    why: "Marks, bands, a day or a range to choose and the legend, all in one light drawing of twelve months.",
  },
  variables: [
    {
      name: "--glowyx-year-calendar-day-height",
      default: "1.75rem",
      description: "How high a day is on a screen.",
      part: "year-calendar-day",
    },
    {
      name: "--glowyx-year-calendar-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a day, and of both ends of a time that is marked.",
      part: ["year-calendar-number", "year-calendar-fill"],
    },
    {
      name: "--glowyx-year-calendar-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The day that is chosen, and the tint of a range. The number stays `--primary-foreground`.",
      part: ["year-calendar-number", "year-calendar-range"],
    },
  ],
} as const satisfies Item;
