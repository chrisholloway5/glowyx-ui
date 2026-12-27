import type {
  WeekCalendarOwnProps,
  WeekPickerContentProps,
  WeekPickerOwnProps,
  WeekPickerTriggerOwnProps,
} from "glowyx-ui";
import type { Item } from "../item.ts";
import { baseUi, everyPropOf } from "../shared/parts.ts";
import { alignRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const calendar: PropDocs<WeekCalendarOwnProps> = {
  numbering: {
    type: '"iso" | "locale"',
    default: '"iso"',
    description:
      "iso counts weeks from Monday to Sunday in every language, and the value is a text. locale takes the reader's own weeks, and the value is { start, end }.",
  },
  value: {
    type: "PlainWeek | null, or { start, end } | null",
    description:
      'The chosen week, such as "2026-W52", when you keep it yourself. null is none. With numbering="locale", its first and last day.',
  },
  defaultValue: {
    type: "PlainWeek | null, or { start, end } | null",
    description: "The week at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      "Runs with the week that was pressed. In a calendar that isn't required, a second press on the chosen week takes it out, and the value is null.",
  },
  min: { type: "PlainDate | null", description: "The first day of the first week." },
  max: { type: "PlainDate | null", description: "The last day of the last week." },
  allowPartial: {
    type: "boolean",
    default: "true",
    description: "Lets weeks be chosen that lie only in part between min and max.",
  },
  getWeekDescription: {
    type: "(week: { start, end, week, year }) => string | undefined",
    description:
      "One short line under a week, such as the hours booked in it. Screen readers say it behind the week.",
  },
  showWeekNumbers: {
    type: "boolean",
    description:
      "Puts the number of each week before it. Without it, they are shown with ISO weeks only.",
  },
  weekStartsOn: {
    type: "Weekday",
    description:
      'With numbering="locale": 0 for Sunday to 6 for Saturday. Without it, the locale\'s. ISO weeks always begin on Monday.',
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "Rows of 32, 36 or 44 pixels, and the button with them.",
  },
  caption: {
    type: '"label" | "menus"',
    default: '"label"',
    description: "Writes the month, or lets people choose it and the year from menus.",
  },
  footer: { type: "ReactNode", description: "What stands below the month." },
  month: {
    type: "PlainMonth",
    description: "The month that is shown, such as 2026-12. Use with onMonthChange.",
  },
  defaultMonth: {
    type: "PlainMonth",
    description:
      "The month at the start. Without it, that of most days of the chosen week, else today's, or the nearest that min and max allow.",
  },
  onMonthChange: {
    type: "(month: PlainMonth, details) => void",
    description: "Runs when another month is to be shown, for what you load by the month.",
  },
  step: {
    type: "number",
    default: "1",
    description: "How many months the buttons go. With 12 they are named by the year.",
  },
  name: {
    type: "string",
    description: "The name an ISO week is submitted under. A Field can give it too.",
  },
  names: {
    type: "[start: string, end: string]",
    description:
      'With numbering="locale": the names the first and the last day are submitted under.',
  },
  form: { type: "string", description: "The id of a form that isn't around it." },
  required: {
    type: "boolean",
    default: "false",
    description:
      "Refuses an empty value when its form is sent. A second press on the chosen week then leaves it chosen.",
  },
  disabled: { type: "boolean", default: "false", description: "Nothing can be used." },
  readOnly: {
    type: "boolean",
    default: "false",
    description:
      "The calendar can be looked through, and the picker doesn't open. The value is submitted.",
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
  today: {
    type: "PlainDate",
    description: "Without it, the reader's own day, or that of timeZone.",
  },
  now: {
    type: "string | number | Date",
    description: "The moment on the server, so that it can draw today too.",
  },
  labels: {
    type: "Partial<WeekPickerLabels>",
    description:
      'Your own words: weekDates(week, dates) ("Week 52, 21–27 December 2026"), weekColumn, thisWeek, chooseWeek, outOfRange, and those of DateSettingsProvider.',
  },
};

const picker: PropDocs<Pick<WeekPickerOwnProps, "open" | "defaultOpen" | "onOpenChange">> = {
  open: { type: "boolean", description: "Whether the calendar is open. Use with onOpenChange." },
  defaultOpen: { type: "boolean", default: "false", description: "Open at the start." },
  onOpenChange: {
    type: "(open: boolean, details) => void",
    description: "Runs when the calendar opens or closes.",
  },
};

const content: PropDocs<Pick<WeekPickerContentProps, "align" | "children">> = {
  align: alignRow("the calendar", "the button", '"start"'),
  children: { type: "ReactNode", description: "What stands below the month." },
};

const trigger: PropDocs<WeekPickerTriggerOwnProps> = {
  placeholder: {
    type: "ReactNode",
    default: '"Choose a week"',
    description: "What stands there while no week is chosen.",
  },
  variant: {
    type: '"outline" | "soft" | "plain"',
    default: '"outline"',
    description:
      "The look: a border, a soft fill, or neither until it has the focus. A FieldVariantProvider can set it for many.",
  },
};

export default {
  kind: "component",
  id: "week-picker",
  title: "Week Picker",
  description: "Pick a whole week by any of its days, by ISO number or by the reader's own weeks.",
  category: "dates",
  keywords: ["iso week", "week number", "calendar week", "timesheet", "week calendar", "payroll"],
  imports: ["WeekPicker"],
  usage:
    'export function TimesheetWeek() {\n  const [week, setWeek] = useState("2026-W52");\n\n  return <WeekPicker value={week} onValueChange={(next) => next && setWeek(next)} />;\n}',
  usageImports: [{ from: "react", names: ["useState"] }],
  clientUsage: true,
  examples: ["week-picker-basic", "week-picker-hours", "week-picker-american", "week-picker-form"],
  exampleTitles: {
    "week-picker-basic": "The week of a timesheet",
    "week-picker-hours": "What is booked in each week",
    "week-picker-american": "Sunday to Saturday",
    "week-picker-form": "In a form",
  },
  notes: [
    {
      id: "year",
      title: "The year of a week",
      text: "1 January 2027 is in week 53 of 2026. Whoever joins the year of a date and the number of its week writes `2027-W53`, a week that doesn't exist. The value here has the right year. To get the week of a day, use `weekOf(date)`, and for the days of a week `periodRange(week)`. A value that names no week leaves the picker empty, and says so in the console while you develop.",
      code: 'weekOf("2027-01-01"); // { year: 2026, week: 53 }\nperiodRange("2026-W53"); // { start: "2026-12-28", end: "2027-01-03" }',
    },
    {
      id: "own-weeks",
      title: "Weeks that begin on another day",
      text: 'In the United States a week is Sunday to Saturday, in Egypt Saturday to Friday. Such weeks have no number that everybody counts the same, so with `numbering="locale"` the value is the first and the last day. To have the same week for all your readers, whatever their language, set `weekStartsOn` as well.',
      code: '<WeekPicker numbering="locale" weekStartsOn={0} names={["from", "to"]} />',
    },
    {
      id: "calendar",
      title: "With or without a button",
      text: "WeekCalendar is the month alone. WeekPicker shows it behind a button. Without children it draws both parts; write them out to give the button a name, or to put something of yours below the month.",
      code: '<WeekPicker>\n  <WeekPickerTrigger aria-label="Week of the report" />\n  <WeekPickerContent>\n    <p>Reports are due on Fridays.</p>\n  </WeekPickerContent>\n</WeekPicker>',
    },
  ],
  props: [
    {
      component: "WeekCalendar",
      rows: calendar,
      inherits: {
        text: "Name it with an aria-label, or put it in a Field. Every other prop goes to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "WeekPicker",
      rows: picker,
      inherits: {
        text: "Also takes every prop of WeekCalendar. The rest goes to the box around the button. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
    {
      component: "WeekPickerTrigger",
      rows: trigger,
      inherits: everyPropOf("popover", "Base UI's Popover.Trigger"),
    },
    {
      component: "WeekPickerContent",
      rows: content,
      inherits: {
        text: "It takes the props of PopoverContent, and every prop of",
        label: "Base UI's Popover.Popup",
        href: baseUi("popover"),
      },
    },
  ],
  variants: {
    axes: {
      numbering: ["iso", "locale"],
      anatomy: ["calendar", "button"],
      size: ["sm", "md", "lg"],
      state: ["default", "filled", "disabled", "read-only"],
    },
    except: [
      {
        when: { anatomy: ["button"], state: ["read-only"] },
        why: "A read-only button looks like a filled one. It doesn't open.",
      },
    ],
  },
  keyboard: [
    { keys: "Enter or Space", action: "On the button, opens the calendar at the chosen week." },
    {
      keys: "Arrow keys",
      action:
        "Move by a week, also into the next month. Left and right do the same as up and down.",
    },
    { keys: "Home or End", action: "Moves to the first or the last week of the month." },
    { keys: "Page Up or Page Down", action: "Moves by a month, and with Shift by a year." },
    { keys: "Enter or Space", action: "Chooses the week, and closes the popup." },
    { keys: "Escape", action: "Closes the popup without a change." },
  ],
  accessibility:
    "The month is a grid whose rows are the choices. Each has one button, read in full, such as “Week 52, 21–27 December 2026, this week, selected”, and Tab reaches one of them. The whole row can be pressed, and lights up as one, so nobody expects to pick a single day. Weeks that can't be chosen are still reached by the keys and say so. The picker's button is named by its Field, or by an `aria-label`, and by the chosen week.",
  motion:
    "The bar of a week fades in over 150 ms, and the popup fades and scales in. With reduced motion both appear at once.",
  size: {
    limit: 5300,
    why: "Two pieces and two kinds of week in one: a month whose rows are the choices, with its own keys and limits, and a form control behind a button.",
  },
  variables: [
    {
      name: "--glowyx-week-picker-week-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a week.",
      part: ["week-calendar-week", "week-calendar-bar"],
    },
    {
      name: "--glowyx-week-picker-fill",
      type: "color",
      default: "var(--primary)",
      description: "The week that is chosen. What stands on it stays `--primary-foreground`.",
      part: "week-calendar-bar",
    },
  ],
} as const satisfies Item;
