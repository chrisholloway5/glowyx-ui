import type { RangeCalendarOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import {
  calendarInherits,
  calendarKeys,
  calendarMotion,
  calendarOnServer,
  calendarRows,
} from "../shared/calendars.ts";
import type { PropDocs } from "../types.ts";

const rows: PropDocs<RangeCalendarOwnProps> = {
  value: {
    type: "DateRange | null",
    description:
      "The range, { start, end }, when you keep it yourself. null is none. With one end null, the next press chooses that end.",
  },
  defaultValue: {
    type: "DateRange | null",
    description: "The range at the start, and after a reset of the form.",
  },
  onValueChange: {
    type: "(value: { start: PlainDate; end: PlainDate }) => void",
    description: "Runs when both ends are chosen, with the earlier day as start.",
  },
  onDraftChange: {
    type: "(draft: DateRange | null) => void",
    description:
      "Runs with { start, end: null } after the first press, and with null when that is over: the range is whole, or was given up.",
  },
  minDays: {
    type: "number",
    default: "1",
    description: "How many days a range has at least, with both its ends.",
  },
  maxDays: {
    type: "number",
    description: "How many days a range has at most, with both its ends.",
  },
  allowSingleDay: {
    type: "boolean",
    default: "true",
    description:
      "A second press on the first day makes a range of that one day. When it's false, that press gives the day up.",
  },
  isDateDisabled: {
    type: "RangeDateMatcher",
    description:
      "Days that can't be chosen: a list of days and ranges, or a function (date, { anchor }) => boolean. anchor is the end that was chosen first, and null before.",
  },
  acrossDisabled: {
    type: "boolean",
    default: "false",
    description: "A range may run over days that can't be chosen.",
  },
  months: {
    type: "number",
    description:
      "How many months are shown, 1 to 12. Without it, two where they have room beside each other, and one elsewhere.",
  },
  showSummary: {
    type: "boolean",
    default: "false",
    description: "Writes the range and its length below the months.",
  },
  names: {
    type: "readonly [string, string]",
    description: "The names the first and the last day are submitted under.",
  },
  labels: {
    type: "Partial<RangeCalendarLabels>",
    description:
      "Your own words: rangeStart, rangeEnd, chooseEnd, chosen, escapeHint, tooShort, tooLong, outOfRange, and those of DateSettingsProvider.",
  },
  ...calendarRows,
};

export default {
  kind: "component",
  id: "range-calendar",
  title: "Range Calendar",
  description: "A calendar to pick a first and a last day, over as many months as it takes.",
  category: "dates",
  keywords: [
    "date range picker",
    "booking calendar",
    "check-in and check-out",
    "period",
    "stay",
    "holiday request",
  ],
  imports: ["RangeCalendar"],
  usage:
    'export function StayCalendar() {\n  return (\n    <RangeCalendar\n      aria-label="Your stay"\n      onValueChange={({ start, end }) => findRooms(start, end)}\n    />\n  );\n}',
  usageImports: [{ from: "./api", names: ["findRooms"] }],
  clientUsage: true,
  examples: [
    "range-calendar-basic",
    "range-calendar-limits",
    "range-calendar-arrive-leave",
    "range-calendar-long",
  ],
  exampleTitles: {
    "range-calendar-limits": "A shortest and a longest range",
    "range-calendar-arrive-leave": "Leaving on the day somebody arrives",
    "range-calendar-long": "Over several months",
  },
  notes: [
    {
      id: "draft",
      title: "Half a range",
      text: "The first press sets one end, the second the other, in any order. In between the value stays what it was: `onValueChange` runs once, with a whole range. Escape, or going on to something outside the calendar, gives the first day up and brings the old range back. In a popover the first Escape does only that, and the next one closes it. If you need every step, there is `onDraftChange`.",
    },
    {
      id: "nights",
      title: "Nights and days",
      text: "`minDays` and `maxDays` count both ends, so two nights are three days. If a day that is taken can still be one to leave on, let `isDateDisabled` say so once `anchor` is there. Whether a range runs over a taken day is still judged as if nothing were chosen, so nobody can stay a taken night.",
      code: "<RangeCalendar\n  minDays={3}\n  isDateDisabled={(date, { anchor }) =>\n    takenNights.includes(date) && !(anchor && date > anchor)\n  }\n/>",
    },
    {
      id: "in-a-form",
      title: "In a form",
      text: "`names` submits each end under a name of its own. A form isn't sent with an end outside the limits. Check the range on your server as well.",
      code: '<RangeCalendar names={["from", "to"]} required aria-label="Your stay" />',
    },
    calendarOnServer,
  ],
  props: [{ component: "RangeCalendar", rows, inherits: calendarInherits }],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      months: ["one", "two"],
      caption: ["label", "menus"],
      state: ["empty", "start-chosen", "range", "disabled", "read-only"],
    },
    except: [
      {
        when: { state: ["disabled", "read-only"], months: ["two"] },
        why: "Disabled and read-only change each month in the same way.",
      },
    ],
  },
  keyboard: [
    ...calendarKeys,
    { keys: "Enter or Space", action: "Chooses the first day, and then the last." },
    { keys: "Escape", action: "Gives up the first day, and brings the old range back." },
  ],
  accessibility:
    "Each month is a table with the role grid, named by its month, in which several days can be selected. The ends are read as “start of range” and “end of range”. After the first press a screen reader hears “Start 24 December 2026. Choose the last day.”, and after the second the whole range and its length. The band between the ends has a dashed edge while it is only a preview. Name the calendar with a FieldLabel or an `aria-label`.",
  motion: calendarMotion,
} as const satisfies Item;
