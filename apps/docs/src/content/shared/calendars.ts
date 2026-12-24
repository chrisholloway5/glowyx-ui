import type { PropRow } from "../types.ts";

/** The props that Calendar and Range Calendar have in common. */
export const calendarRows = {
  min: { type: "PlainDate | null", description: "The first day that can be chosen." },
  max: { type: "PlainDate | null", description: "The last day that can be chosen." },
  getDayDescription: {
    type: "(date: PlainDate) => string | undefined",
    description:
      "Said behind a date by screen readers: a price, or why the day can't be chosen. Without it, “unavailable”.",
  },
  marks: {
    type: "(date: PlainDate) => CalendarMark | readonly CalendarMark[] | null | undefined",
    description:
      "What is on a day: { tone, label, count? }. Drawn as up to three dots, and said as in “Events: 3”. Explain the dots with a CalendarLegend in the footer.",
  },
  renderDay: {
    type: "(date: PlainDate, state: CalendarDayState) => ReactNode",
    description:
      "What stands under the number of a day, such as a price. It has one short line, and the row keeps its height while there is nothing yet. Say it with getDayDescription too.",
  },
  footer: { type: "ReactNode", description: "What stands below the months." },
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
  month: {
    type: "PlainMonth",
    description: "The first month that is shown, such as 2026-12. Use with onMonthChange.",
  },
  defaultMonth: {
    type: "PlainMonth",
    description:
      "The month at the start. Without it, the value's, else today's, or the nearest that min and max allow.",
  },
  onMonthChange: {
    type: "(month: PlainMonth, details) => void",
    description:
      'Runs when another month is to be shown. details.reason is "previous", "next", "menu", "keyboard" or "day".',
  },
  step: {
    type: "number",
    default: "1",
    description: "How many months the buttons go. With 12 they are named by the year.",
  },
  required: {
    type: "boolean",
    default: "false",
    description: "Refuses an empty value when its form is sent.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be used." },
  readOnly: {
    type: "boolean",
    default: "false",
    description: "One can look through the months and choose nothing. The value is submitted.",
  },
  invalid: {
    type: "boolean",
    default: "false",
    description: "Marks the calendar as wrong. In a Field, use the Field's invalid.",
  },
  form: { type: "string", description: "The id of a form that isn't around the calendar." },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of names and numbers. Without it, the reader's own, or what a DateSettingsProvider says. The same goes for the settings below.",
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
  today: {
    type: "PlainDate",
    description: "Without it, the reader's own day, or that of timeZone.",
  },
  minimalDays: {
    type: "number",
    description:
      "How many days of the new year make a week its first. Without it 4 when weeks begin on Monday, as in ISO weeks, else 1.",
  },
  system: {
    type: "CalendarSystem",
    description: "Months of another kind than the Gregorian ones. Values stay as they are.",
  },
  children: {
    type: "ReactNode",
    description:
      "Your own arrangement of CalendarHeader and CalendarMonthGrid, in place of the header and the months.",
  },
} as const satisfies Record<string, PropRow>;

export const calendarKeys = [
  { keys: "Arrow keys", action: "Move by a day or a week, also into the next month." },
  { keys: "Home or End", action: "Moves to the first or the last day of the week." },
  { keys: "Page Up or Page Down", action: "Moves by a month." },
  { keys: "Shift + Page Up or Page Down", action: "Moves by a year." },
] as const;

export const calendarMotion =
  "Only the fill of a day fades, over 150 ms; with reduced motion it changes at once.";

export const calendarInherits = {
  text: "Name it with an aria-label, or put it in a Field. Every other prop goes to the frame. It takes the props of",
  label: "a div",
  href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
} as const;

export const calendarOnServer = {
  id: "server",
  title: "On a server",
  text: "A server doesn't know the reader's day. Without a value or a `defaultMonth` it draws the frame at its full size, and the days come in the browser. Pass the `locale` too, or the first paint is in American English.",
} as const;
