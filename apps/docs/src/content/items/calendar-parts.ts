import type {
  CalendarDayOwnProps,
  CalendarFrameOwnProps,
  CalendarLegendOwnProps,
  CalendarMonthGridOwnProps,
  CalendarWeekNumberOwnProps,
  UseCalendarMonthsOptions,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import type { PropDocs } from "../types.ts";

const options: PropDocs<UseCalendarMonthsOptions> = {
  month: {
    type: "PlainMonth",
    description: "The first month that is shown, such as 2026-12. Use with onMonthChange.",
  },
  defaultMonth: {
    type: "PlainMonth",
    description:
      "The month at the start. Without it, that of selected, else today's, or the nearest that min and max allow.",
  },
  onMonthChange: {
    type: "(month: PlainMonth, details) => void",
    description:
      'Runs when another month is to be shown. details.reason is "previous", "next", "menu", "keyboard" or "day".',
  },
  months: { type: "number", default: "1", description: "How many months are shown, 1 to 12." },
  step: {
    type: "number",
    default: "1",
    description: "How many months the buttons go. With 12 they are named by the year.",
  },
  min: { type: "PlainDate | null", description: "The first day that can be chosen." },
  max: { type: "PlainDate | null", description: "The last day that can be chosen." },
  isDateDisabled: {
    type: "DateMatcher",
    description: "Days that can't be chosen: a function, or a list of days and ranges.",
  },
  selected: {
    type: "PlainDate | null",
    description: "The day the keys start from. When it changes, its month comes into view.",
  },
  today: {
    type: "PlainDate",
    description: "Without it, the reader's own day, or that of timeZone.",
  },
  dayState: {
    type: "(date: PlainDate) => CalendarDayChoice | undefined",
    description:
      "What is chosen, and what is marked: selected, rangeStart, rangeMiddle, rangeEnd, preview, label and marks. A mark is { tone, label, count? }, drawn as up to three dots and said as in “Events: 3”.",
  },
  onDayPress: {
    type: "(date: PlainDate, event: MouseEvent) => void",
    description: "Runs when a day that can be chosen is pressed.",
  },
  onDayHighlight: {
    type: "(date: PlainDate | null) => void",
    description:
      "Runs with the day under the mouse or with the focus, and with null when there is none. Not for touch.",
  },
  getDayDescription: {
    type: "(date: PlainDate) => string | undefined",
    description: "Said behind a date: a price, or why the day can't be chosen.",
  },
  minimalDays: {
    type: "number",
    description:
      "How many days of the new year make a week its first. Without it 4 when weeks begin on Monday, as in ISO weeks, else 1.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be used." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "One can look through the months, and choose nothing.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of names and numbers. Without it, the reader's own, or what a DateSettingsProvider says. This holds for the settings below as well.",
  },
  timeZone: { type: "string", description: "Whose today it is." },
  weekStartsOn: {
    type: "Weekday",
    description: "0 for Sunday to 6 for Saturday. Without it, the locale's.",
  },
  weekend: { type: "readonly Weekday[]", description: "Days off. Without it, the locale's." },
  hourCycle: { type: "12 | 24", description: "For the parts of yours that show a time." },
  now: {
    type: "string | number | Date",
    description: "The moment on the server, so that it can draw today too.",
  },
  system: {
    type: "CalendarSystem",
    description: "Months of another kind than the Gregorian ones.",
  },
  labels: {
    type: "Partial<DateLabels>",
    description:
      "Your own words, such as today, selected, unavailable, previousMonth, nextMonth, chooseMonth and chooseYear, and the functions week(number) and range(start, end).",
  },
};

const frame: PropDocs<CalendarFrameOwnProps> = {
  calendar: {
    type: "UseCalendarMonthsReturn",
    description: "Needed. What useCalendarMonths returned.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Days of 32, 36 or 44 pixels. They get narrower where there is no room.",
  },
  caption: {
    type: '"label" | "menus"',
    default: '"label"',
    description: "Writes the month, or lets people choose it and the year from menus.",
  },
  showWeekNumbers: {
    type: "boolean",
    default: "false",
    description: "Puts the number of each week before it.",
  },
  showOutsideDays: {
    type: "boolean",
    description:
      "Shows the days of the months beside it, quietly. Without it, they are shown with one month and not with several.",
  },
  renderDay: {
    type: "(date: PlainDate, state: CalendarDayState) => ReactNode",
    description:
      "What stands under the number of a day, such as a price. It has one short line, and screen readers don't read it: say it with getDayDescription too.",
  },
  footer: { type: "ReactNode", description: "What stands below the months, such as a legend." },
  children: {
    type: "ReactNode",
    description: "Your own arrangement of the parts, in place of the header and the months.",
  },
};

const grid: PropDocs<CalendarMonthGridOwnProps> = {
  index: {
    type: "number",
    default: "0",
    description: "Which of the months in view it draws, from 0.",
  },
};

const day: PropDocs<CalendarDayOwnProps> = {
  date: { type: "PlainDate", description: "Needed. The day." },
  month: {
    type: "PlainMonth",
    description:
      "Needed. The month whose table it stands in. A day of another one is an outside day.",
  },
};

const week: PropDocs<CalendarWeekNumberOwnProps> = {
  date: { type: "PlainDate", description: "Needed. The first day of the week." },
};

const legend: PropDocs<CalendarLegendOwnProps> = {
  items: {
    type: "readonly CalendarMark[]",
    description:
      "Needed. What the marks mean: { tone, label, count? }. A tone is one of the usual ones, or chart-1 to chart-5.",
  },
  locale: {
    type: "Intl.LocalesArgument",
    description: "The language of the numbers.",
  },
};

export default {
  kind: "component",
  id: "calendar-parts",
  title: "Calendar Parts",
  description: "The month, its header, its keys and its days: what all calendars here are made of.",
  category: "dates",
  keywords: ["calendar", "month grid", "custom calendar", "useCalendarMonths", "week numbers"],
  imports: ["CalendarFrame", "useCalendarMonths"],
  usage:
    'export function ArrivalCalendar() {\n  const [day, setDay] = useState<string | null>(null);\n  const calendar = useCalendarMonths({\n    selected: day,\n    dayState: (date) => ({ selected: date === day }),\n    onDayPress: setDay,\n  });\n\n  return <CalendarFrame aria-label="Day of arrival" calendar={calendar} />;\n}',
  usageImports: [{ from: "react", names: ["useState"] }],
  clientUsage: true,
  examples: ["calendar-parts-own", "calendar-parts-week", "calendar-parts-legend"],
  exampleTitles: {
    "calendar-parts-own": "Something of your own on each day",
    "calendar-parts-week": "Choosing whole weeks",
    "calendar-parts-legend": "Marks, and what they mean",
  },
  notes: [
    {
      id: "own",
      title: "When to use it",
      text: "For a calendar that isn't here yet. The hook knows the months, the limits, the focus and the keys. You add only what “chosen” means: `dayState` says it for each day, and `onDayPress` changes it.",
    },
    {
      id: "dates",
      title: "Days are texts",
      text: "A day is a text such as `2026-12-24`, and a month `2026-12`. They have no time and no zone, so a day never becomes the one before on its way to the server.",
    },
    {
      id: "ranges",
      title: "A range under the mouse",
      text: "`onDayHighlight` tells which day the mouse or the focus is on. Return the days a press would choose with `preview: true`: their band is dashed, and screen readers don't take them for chosen.",
    },
    {
      id: "arrange",
      title: "Arranging the parts",
      text: "Give the frame children to place the parts yourself. Each reads the calendar from the frame.",
      code: '<CalendarFrame aria-label="Shifts" calendar={calendar}>\n  <CalendarMonthGrid />\n  <CalendarHeader />\n</CalendarFrame>',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the reader's day. Without a value or a month the frame is drawn at its full size and gets its numbers in the browser. Pass `defaultMonth`, `today` or `now` to have them at once.",
    },
  ],
  props: [
    { component: "useCalendarMonths", rows: options },
    { component: "CalendarFrame", rows: frame },
    { component: "CalendarMonthGrid", rows: grid },
    { component: "CalendarDay", rows: day },
    { component: "CalendarWeekNumber", rows: week },
    { component: "CalendarLegend", rows: legend },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      caption: ["label", "menus"],
      state: ["default", "marks", "disabled"],
    },
  },
  keyboard: [
    { keys: "Arrow keys", action: "Move by a day or a week, also into the next month." },
    { keys: "Home or End", action: "Moves to the first or the last day of the week." },
    {
      keys: "Page Up or Page Down",
      action:
        "Moves by a month. From 31 January it goes to 28 February, and the next press to 31 March.",
    },
    { keys: "Shift + Page Up or Page Down", action: "Moves by a year." },
    { keys: "Enter or Space", action: "Chooses the day." },
  ],
  accessibility:
    "Each month is a table with the role grid, named by its month. Tab reaches one day, and the arrow keys the others; left and right follow the reading direction. Days are read in full, such as “Thursday 24 December 2026, Today, selected”. The keys also walk over days that can't be chosen, which say so, or why. Days that you rule out are struck through, those beyond min and max only faint. The buttons for the months keep the focus at the last one, and the new month is said. Marks differ in shape as well as in colour. Name the frame with an aria-label.",
  motion: "Only the fill of a day fades, over 150 ms; with reduced motion it changes at once.",
  size: {
    limit: 6700,
    why: "Everything that the calendars share is here once: months, limits, keys, names of days, bands, marks and menus. Each of them adds little to it.",
  },
} as const satisfies Item;
