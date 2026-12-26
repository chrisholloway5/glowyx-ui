import type { PeriodStepperOwnProps, PeriodStepperPickerOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { pickerMotion, pickerOpenRows, pickerSettingsRows } from "../shared/date-pickers.ts";
import { classNameRow, everyPropOf, renderNote, renderRow } from "../shared/parts.ts";
import { alignRow, sideRow } from "../shared/popups.ts";
import type { PropDocs } from "../types.ts";

const stepperRows: PropDocs<PeriodStepperOwnProps> = {
  unit: {
    type: '"day" | "week" | "month" | "quarter" | "year"',
    description: "What one step is, when you keep it yourself.",
  },
  defaultUnit: {
    type: '"day" | "week" | "month" | "quarter" | "year"',
    default: '"month"',
    description: "What one step is at the start.",
  },
  onUnitChange: {
    type: "(unit: PeriodUnit) => void",
    description: "Runs with another unit, before onValueChange runs with the period in it.",
  },
  units: {
    type: "readonly PeriodUnit[]",
    description: "Offers these units to choose from.",
  },
  value: {
    type: "string | null",
    description:
      'The period, when you keep it yourself: "2026-12-24", "2026-W52", "2026-12", "2026-Q4" or "2026". A day counts as the week or month that it is in, and null is the present one.',
  },
  defaultValue: {
    type: "string | null",
    default: "the present one",
    description: "The period at the start.",
  },
  onValueChange: {
    type: "(value: string, details: { start, end, reason, event }) => void",
    description:
      "Runs at every step, with the period, its first and last day, what was pressed, and the press.",
  },
  onValueCommitted: {
    type: "(value: string, dates: { start, end }) => void",
    description: "Runs once, 300 ms after the last of several quick steps.",
  },
  min: {
    type: 'string | "today" | null',
    description:
      "The first period that can be reached, as a day, a month or the like. The one that a day is in counts whole.",
  },
  max: {
    type: 'string | "today" | null',
    description: "The last one, in the same way.",
  },
  hrefFor: {
    type: "(value: string) => string",
    description: "The address of a period. It turns the buttons into links.",
  },
  renderLink: {
    type: "(link: { href: string; value: string }) => ReactElement",
    description: "Draws those links with your router's own.",
  },
  format: {
    type: "(value: string, dates: { start, end }) => string",
    description: "Writes a period in your own way, in the label and in the names of the buttons.",
  },
  showPartial: {
    type: "boolean",
    default: "false",
    description: "Says of the present period that it isn't over: “December 2026 so far”.",
  },
  variant: {
    type: '"plain" | "joined"',
    default: '"plain"',
    description: "Round arrows beside the period, or all three in one outline.",
  },
  size: {
    type: '"sm" | "md" | "lg"',
    default: '"md"',
    description: "The height: 32, 40 or 44px.",
  },
  disabled: { type: "boolean", default: "false", description: "Takes everything out of use." },
  weekStartsOn: {
    type: "0 | 1 | 2 | 3 | 4 | 5 | 6",
    default: "1",
    description: "The first day of a week, from 0 (Sunday), whatever the language.",
  },
  minimalDays: {
    type: "number",
    default: "4",
    description:
      "How many days of the new year make a week its first, as in periodOf: 1 in the US.",
  },
  fiscalYearStart: {
    type: "number",
    default: "1",
    description:
      'The month a year begins with, 1 to 12, for quarters and years. With 4, "2026-Q1" is April to June and the year is written 2026/27.',
  },
  locale: {
    type: "Intl.LocalesArgument",
    description:
      "The language of the period. Without it, a DateSettingsProvider's, else en-US until the page is hydrated and the reader's own after that.",
  },
  timeZone: pickerSettingsRows.timeZone,
  now: pickerSettingsRows.now,
  labels: {
    type: "Partial<PeriodStepperLabels>",
    description:
      "Your own words: period, previous, next, thisPeriod, unit, units, soFar, week, quarter, fiscalYear, change and choose.",
  },
  children: {
    type: "ReactNode",
    default: "PeriodStepperRow, PeriodStepperUnits, PeriodStepperToday",
    description: "The parts in your own order. Without units there is no PeriodStepperUnits.",
  },
};

const pickerRows: PropDocs<PeriodStepperPickerOwnProps> = {
  ...pickerOpenRows,
  side: sideRow("the calendar", "the period"),
  align: alignRow("the calendar", "the period"),
  labels: {
    type: "Partial<CalendarLabels & WeekPickerLabels & MonthPickerLabels>",
    description: "The words in the calendars, such as previousYear.",
  },
};

const part = { render: renderRow, className: classNameRow };

export default {
  kind: "component",
  id: "period-stepper",
  title: "Period Stepper",
  description: "Go to the previous or next day, week, month or year, with the period between.",
  category: "dates",
  keywords: [
    "month switcher",
    "date navigation",
    "previous month",
    "next month",
    "week navigation",
    "report period",
    "timesheet",
    "calendar toolbar",
    "archive",
    "fiscal quarter",
  ],
  imports: ["PeriodStepper"],
  usage:
    'export function ReportMonth() {\n  return <PeriodStepper defaultUnit="month" max="today" />;\n}',
  examples: [
    "period-stepper-month",
    "period-stepper-timesheet",
    "period-stepper-jump",
    "period-stepper-links",
  ],
  exampleTitles: {
    "period-stepper-month": "A report",
    "period-stepper-timesheet": "Day, week or month",
    "period-stepper-jump": "A calendar behind the period",
    "period-stepper-links": "Pages of an archive",
  },
  needs: ["period-stepper-picker"],
  notes: [
    {
      id: "nothing-moves",
      title: "Nothing moves under the pointer",
      text: "The period takes the room of the longest one, so that the arrows stay where they are from May to September. At a limit an arrow is switched off and not hidden, and it keeps the focus. “This month” stands at the end all the time: as a button, and as a quiet word while it is what you see. It is missing when `min` and `max` rule the present out.",
    },
    {
      id: "loading",
      title: "Loading once",
      text: "`onValueChange` runs at every press. Five quick presses count as five, also while a router is still on the way to the first. To load something, wait for `onValueCommitted`: it runs once, 300 ms after the last press, with the first and the last day.",
      code: "<PeriodStepper onValueCommitted={(month, { start, end }) => load(start, end)} />",
    },
    {
      id: "units",
      title: "Day, week or month",
      text: "With `units` people choose what one step is. The day they were on is kept: from 31 March to the month, one month back and to the day again is 28 February. When nobody has been on a day, it is today if that is in the period, and else the first one.",
      code: '<PeriodStepper units={["day", "week", "month"]} defaultUnit="week" />',
    },
    {
      id: "picker",
      title: "A calendar behind the period",
      text: "Put a `PeriodStepperPicker` in the place of the label, and a press on the period opens the calendar for its unit. It has a file of its own, so a stepper without it doesn't load one.",
      code: "<PeriodStepper>\n  <PeriodStepperRow>\n    <PeriodStepperPrevious />\n    <PeriodStepperPicker />\n    <PeriodStepperNext />\n  </PeriodStepperRow>\n  <PeriodStepperToday />\n</PeriodStepper>",
    },
    {
      id: "links",
      title: "As links",
      text: "With `hrefFor` every button is a link, which works before the page's script has loaded and opens in a new tab. Take the period from the address and pass it as `value`. For a router of your own there is `renderLink`.",
      code: `<PeriodStepper
  value={month}
  hrefFor={(month) => \`/journal/\${month}\`}
  renderLink={({ href }) => <RouterLink href={href} />}
/>`,
    },
    {
      id: "weeks",
      title: "Weeks",
      text: 'Weeks begin on Monday in every language, as in Week Picker, so that "2026-W52" is the same week for everybody. For other weeks pass `weekStartsOn` and `minimalDays` here, and to `periodRange` when you read the value.',
    },
    {
      id: "server",
      title: "On a server",
      text: "A server doesn't know the reader's day. Without a `value` its HTML keeps the room for the period, which comes with the page's script. Pass `now` and `timeZone` to have it there at once.",
    },
  ],
  props: [
    { component: "PeriodStepper", rows: stepperRows, inherits: renderNote("div") },
    { component: "PeriodStepperRow", rows: part, inherits: renderNote("div") },
    { component: "PeriodStepperLabel", rows: part, inherits: renderNote("div") },
    {
      component: "PeriodStepperPrevious, PeriodStepperNext, PeriodStepperToday",
      rows: {
        ...part,
        children: {
          type: "ReactNode",
          description: "What stands in the button, in place of the arrow or the words.",
        },
      },
      inherits: {
        ...everyPropOf("button", "Base UI Button"),
        text: "Also take variant, size and every prop of",
      },
    },
    {
      component: "PeriodStepperUnits",
      rows: { className: classNameRow },
      inherits: everyPropOf("toggle-group", "Base UI Toggle Group"),
    },
    {
      component: "PeriodStepperPicker",
      rows: pickerRows,
      inherits: everyPropOf("button", "Base UI Button"),
    },
  ],
  variants: {
    axes: {
      variant: ["plain", "joined"],
      unit: ["day", "week", "month", "quarter", "year"],
      size: ["sm", "md", "lg"],
      state: ["default", "at-limit", "disabled"],
    },
    except: [
      {
        when: { unit: ["day", "week", "quarter", "year"], state: ["at-limit", "disabled"] },
        why: "The limit and what is out of use look the same for every unit.",
      },
    ],
  },
  keyboard: [
    { keys: "Tab", action: "Goes through the arrows, the units and the way back to the present." },
    {
      keys: "Enter or Space",
      action: "Goes to the period, or opens the calendar of a PeriodStepperPicker.",
    },
    { keys: "Escape", action: "Closes the calendar and gives the focus back to the period." },
  ],
  accessibility:
    "A group named “Period”. Each arrow says where it leads: “Previous month, November 2026”. A new period is said to screen readers. A PeriodStepperPicker is a button named “Change month, December 2026”, and its calendar works with the arrow keys. Two quick taps on an arrow don't zoom the page.",
  motion: `Only colours change, over 150 ms, and at once with reduced motion. ${pickerMotion}`,
} as const satisfies Item;
