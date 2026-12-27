import type { TimeRangeFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { datePartsKeys, datePartsMotion, datePartsRows } from "../shared/date-parts.ts";
import type { PropDocs } from "../types.ts";

const { name: _name, onValueChange: _onValueChange, ...shared } = datePartsRows;

const rows: PropDocs<TimeRangeFieldOwnProps> = {
  value: {
    type: "TimeRange | null",
    description:
      'The range, when you keep it yourself: { start: "09:00", end: "17:30" }, on a clock to 24 whatever is shown. null is empty.',
  },
  defaultValue: {
    type: "TimeRange | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: TimeRange | null) => void",
    description:
      "Called when both times are whole, and with null when the field is emptied or a time loses one of its parts.",
  },
  min: {
    type: "string | null",
    description: "The first time allowed. An earlier one can be typed and is then wrong.",
  },
  max: {
    type: "string | null",
    description: "The last time allowed. Before min, the night is between them.",
  },
  minDuration: { type: "number", description: "The shortest length, in minutes." },
  maxDuration: { type: "number", description: "The longest length, in minutes." },
  allowOvernight: {
    type: "boolean",
    default: "false",
    description:
      "An end that isn't after the start is on the next day, and marked +1. Otherwise it is wrong.",
  },
  keepDuration: {
    type: "boolean",
    default: "true",
    description: "Moves the end along when the start of a whole range changes.",
  },
  showDuration: {
    type: "boolean",
    default: "false",
    description: "Writes how long the range is behind it, such as “8 hr 30 min”.",
  },
  withList: {
    type: "boolean",
    default: "false",
    description:
      "Puts a button behind each time that opens a list of them. Those for the end have their length beside them.",
  },
  granularity: {
    type: '"hour" | "minute" | "second"',
    default: '"minute"',
    description: "The last part shown.",
  },
  minuteStep: {
    type: "number",
    default: "1",
    description:
      "How many minutes the arrow keys add. Others can still be typed. From 5 on the lists have these steps too, else they have 15. When only hours are shown, the lists have whole hours.",
  },
  names: {
    type: "[start: string, end: string]",
    description: "The names the start and the end are submitted under.",
  },
  labels: {
    type: "Partial<TimeRangeFieldLabels>",
    description:
      "Your own words: start, end, nextDay, choose, clear and empty, and a sentence for each reason: incomplete, tooEarly, tooLate, outside, missing, reversed, tooShort and tooLong.",
  },
  onInvalid: {
    type: '(reason: TimeRangeFieldProblem, side: "start" | "end" | null) => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. side is the time to mend, and null when it is about both.",
  },
  ...shared,
};

export default {
  kind: "component",
  id: "time-range-field",
  title: "Time Range Field",
  description: "From and to in one field, with the length in between and nights that end next day.",
  category: "dates",
  keywords: [
    "time range picker",
    "from to",
    "opening hours",
    "working hours",
    "shift",
    "duration",
    "start and end time",
    "overnight",
  ],
  imports: ["Field", "FieldError", "FieldLabel", "TimeRangeField"],
  usage:
    'export function ShiftField() {\n  return (\n    <Field validationMode="onBlur">\n      <FieldLabel>Your shift</FieldLabel>\n      <TimeRangeField names={["from", "to"]} locale="en-GB" showDuration />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: ["time-range-field-basic", "time-range-field-night", "time-range-field-with-list"],
  exampleTitles: {
    "time-range-field-basic": "Working hours",
    "time-range-field-night": "Over midnight",
    "time-range-field-with-list": "With lists",
  },
  notes: [
    {
      id: "night",
      title: "A night or a slip",
      text: "From 22:00 to 6:00 is a night shift in one app and a mistake in another, and only you know which. Without `allowOvernight` such an end is wrong. With it the field marks the end with +1 at once, so nobody is surprised, and the same time twice is 24 hours.",
    },
    {
      id: "moves",
      title: "The end moves along",
      text: "Once both times are there, another start takes the end along and the length stays, as in a calendar. An end that would leave `min` and `max`, or come after midnight without `allowOvernight`, stays where it was. Switch this off with `keepDuration={false}`.",
    },
    {
      id: "nine-to-five",
      title: "9 to 5",
      text: "On a clock to 12, people often leave out AM and PM. When the focus leaves such a time, the end takes the first one after the start, and the start one between 7 in the morning and 6 in the evening. What somebody chose stays. A pasted text such as “9 to 5” or “9:00-17:30” fills both times.",
    },
    {
      id: "length",
      title: "On the day the clocks change",
      text: "The length is that of the clock's own hours. On the two days a year when clocks change, a night is an hour longer or shorter. If you pay by the hour, count between moments, for which you need the date and the zone.",
      code: 'import { toInstant } from "glowyx-ui";\n\nconst zone = "Europe/London";\nconst start = Date.parse(toInstant("2027-03-27T22:00", zone));\nconst end = Date.parse(toInstant("2027-03-28T06:00", zone));\nconst hours = (end - start) / 3_600_000; // 7',
    },
  ],
  props: [
    {
      component: "TimeRangeField",
      rows,
      inherits: {
        text: "aria-label and every other prop go to the frame. It takes the props of",
        label: "a div",
        href: "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/div",
      },
    },
  ],
  variants: {
    axes: {
      size: ["sm", "md", "lg"],
      hourCycle: ["12", "24"],
      duration: ["hidden", "shown"],
      state: ["default", "filled", "disabled", "read-only", "invalid", "overnight"],
    },
    except: [
      {
        when: { state: ["overnight"], duration: ["hidden"] },
        why: "The mark of the next day is the same without the length.",
      },
      {
        when: { state: ["default"], duration: ["shown"] },
        why: "An empty field has no length.",
      },
    ],
  },
  keyboard: [
    ...datePartsKeys,
    { keys: "A or P", action: "Chooses AM or PM, from any part of the time." },
  ],
  accessibility:
    "The frame is a group with the name, hint and error of its Field, and in it are two more: “Start” and “End”. Each part is a spinbutton whose name comes in the language of `locale`. The arrow keys go from one time into the other. The length is read with the hint, “8 hours 30 minutes, ends the next day”, and announced politely after a change. Only the time that is wrong is marked, or both when it is about the two together. Without a Field, give it an `aria-label`.",
  motion: datePartsMotion,
  size: {
    limit: 5000,
    why: "Two times that speak as one, an end that moves along, a guess of AM and PM, eight sentences for what can be wrong, two lists, and the looks of the frame.",
  },
} as const satisfies Item;
