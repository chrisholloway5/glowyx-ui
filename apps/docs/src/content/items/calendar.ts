import type { CalendarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  calendarInherits,
  calendarKeys,
  calendarMotion,
  calendarOnServer,
  calendarRows,
} from "../shared/calendars.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<CalendarOwnProps> = {
  value: {
    type: "PlainDate | null, or readonly PlainDate[]",
    description:
      'The chosen day, such as "2026-12-24", when you keep it yourself. null is none. With multiple, a list.',
  },
  defaultValue: {
    type: "PlainDate | null, or readonly PlainDate[]",
    description: "What is chosen at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value) => void",
    description:
      "Runs with the day that was pressed, and with null when it was the chosen one. With multiple it gets all chosen days, in order of date.",
  },
  multiple: {
    type: "boolean",
    default: "false",
    description: "Several days can be chosen, and the value is a list.",
  },
  maxSelected: {
    type: "number",
    description:
      "With multiple: how many days can be chosen at most. The others are off then, and the chosen ones can still be taken out.",
  },
  name: {
    type: "string",
    description: "The name the day is submitted under. Several days are sent under the same one.",
  },
  months: {
    type: "number",
    default: "1",
    description: "How many months are shown, 1 to 12. They wrap where there is no room.",
  },
  isDateDisabled: {
    type: "DateMatcher",
    description: "Days that can't be chosen: a function, or a list of days and ranges.",
  },
  labels: {
    type: "Partial<CalendarLabels>",
    description:
      "Your own words: full, outOfRange, and those of DateSettingsProvider, such as today, selected, unavailable, previousMonth and nextMonth.",
  },
  ...calendarRows,
  required: {
    type: "boolean",
    default: "false",
    description:
      "Refuses an empty value when its form is sent. A second press on the chosen day then leaves it chosen.",
  },
};

export default {
  kind: "component",
  id: "calendar",
  title: "Calendar",
  description: "A month to pick a day from, or several days, with keys, limits and marks.",
  category: "dates",
  keywords: [
    "date picker",
    "inline calendar",
    "month view",
    "multiple dates",
    "availability",
    "price calendar",
    "birthday",
  ],
  imports: ["Calendar"],
  usage:
    'export function DeliveryDay() {\n  return <Calendar aria-label="Day of delivery" onValueChange={(day) => findSlots(day)} />;\n}',
  usageImports: [{ from: "./api", names: ["findSlots"] }],
  clientUsage: true,
  examples: [
    "calendar-basic",
    "calendar-limits",
    "calendar-several",
    "calendar-fares",
    "calendar-birthday",
    "calendar-two-months",
    "calendar-with-time",
  ],
  exampleTitles: {
    "calendar-limits": "Limits, each with its reason",
    "calendar-several": "Up to five days",
    "calendar-fares": "A price under each day",
    "calendar-birthday": "Menus for the month and the year",
    "calendar-two-months": "Two months with marks",
  },
  notes: [
    {
      id: "values",
      title: "Days are texts",
      text: "A day is a text such as `2026-12-24`. It has no time and no zone, so it can't become the day before on its way to a server. To get the day of a moment, say where: `toWallTime(moment, zone).slice(0, 10)`.",
    },
    {
      id: "in-a-form",
      title: "In a form",
      text: "Give it a `name`, or put it in a Field that has one. The Field's label names it, and a reset of the form brings `defaultValue` back. A form isn't sent with a day outside the limits, except among several days: there, days gone by may stay. Check it on your server as well.",
      code: '<Field name="pickup">\n  <FieldLabel>Pick-up day</FieldLabel>\n  <Calendar required min="2026-12-24" />\n  <FieldError />\n</Field>',
    },
    {
      id: "loading",
      title: "What you load by month",
      text: "`onMonthChange` tells which month is shown next. `renderDay` is asked again whenever your component renders, and the rows are as high without a price as with one, so nothing moves when the prices arrive.",
    },
    calendarOnServer,
  ],
  props: [{ component: "Calendar", rows, inherits: calendarInherits }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      caption: ["label", "menus"],
      selection: ["single", "multiple"],
      state: ["default", "selected", "disabled", "read-only"],
      weekNumbers: ["off", "on"],
    },
    except: [
      {
        when: { selection: ["multiple"], state: ["default"] },
        why: "Without a chosen day, one or several look the same.",
      },
      {
        when: { state: ["disabled", "read-only"], size: ["sm", "lg"] },
        why: "Disabled and read-only change every size in the same way.",
      },
      {
        when: { state: ["disabled", "read-only"], weekNumbers: ["on"] },
        why: "Disabled and read-only leave the week numbers as they are.",
      },
    ],
  },
  keyboard: [
    ...calendarKeys,
    { keys: "Enter or Space", action: "Chooses the day, or takes it out." },
  ],
  accessibility:
    "Each month is a table with the role grid, named by its month. Tab reaches one day, and the arrow keys the others. Days are read in full, such as “Thursday 24 December 2026, Today, selected”. The keys also walk over days that can't be chosen, which say why if you tell them with `getDayDescription`. Name the calendar with a FieldLabel or an `aria-label`.",
  motion: calendarMotion,
  exceptions: (["axe", "wireframe"] as const).map((check) => ({
    check,
    example: "calendar-fares",
    why: "The name of a day begins with its date, which holds the number that people see and say. axe asks for the price under it right behind the number too. The price is said, but behind the whole date.",
  })),
  variables: [
    {
      name: "--glowyx-calendar-day-size",
      default: "2.25rem",
      description:
        "How large a day is, in every calendar of a month and in the pickers that open one.",
      part: "calendar-day",
    },
    {
      name: "--glowyx-calendar-day-radius",
      type: "radius",
      default: "calc(var(--radius) * 0.875)",
      description: "The corner of a day, and of both ends of a range.",
      part: "calendar-day",
    },
    {
      name: "--glowyx-calendar-fill",
      type: "color",
      default: "var(--primary)",
      description:
        "The day that is chosen, and the tint of a range. The number stays `--primary-foreground`.",
      part: ["calendar-day", "calendar-day-cell"],
    },
  ],
} as const satisfies Item;
