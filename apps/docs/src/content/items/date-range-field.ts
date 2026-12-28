import type { DateRangeFieldOwnProps } from "glowyx-ui";
import type { Item } from "../item.ts";
import { datePartsKeys, datePartsMotion, datePartsRows } from "../shared/date-parts.ts";
import type { PropDocs } from "../types.ts";

const { name: _name, onValueChange: _onValueChange, ...shared } = datePartsRows;

const rows: PropDocs<DateRangeFieldOwnProps> = {
  value: {
    type: "DateRange | null",
    description:
      'The range, when you keep it yourself: { start: "2026-12-24", end: "2026-12-28" }, or in the form that granularity asks for. null is empty.',
  },
  defaultValue: {
    type: "DateRange | null",
    description: "What it starts with, and goes back to when its form resets.",
  },
  onValueChange: {
    type: "(value: DateRange | null) => void",
    description:
      "Called when both dates are whole, and with null when the field is emptied or a date loses one of its parts. With allowOpen also when only one of them is there.",
  },
  granularity: {
    type: '"month" | "day" | "minute"',
    default: '"day"',
    description:
      'What the dates end with. "month" gives "2026-12", and "minute" gives "2026-12-24T14:30".',
  },
  min: {
    type: "string | null",
    description: "The first date allowed. An earlier one can be typed and is then wrong.",
  },
  max: { type: "string | null", description: "The last date allowed." },
  minDays: {
    type: "number",
    description: "How many days a range has at least, with both its ends. Months don't look at it.",
  },
  maxDays: {
    type: "number",
    description: "How many days a range has at most, with both its ends. Months don't look at it.",
  },
  isDateDisabled: {
    type: "RangeDateMatcher",
    description:
      "Days that can't be taken: a list of days and ranges, or a function. That one also gets the start as anchor when it is asked about the end.",
  },
  acrossDisabled: {
    type: "boolean",
    default: "false",
    description: "A range may run over days that can't be taken.",
  },
  allowOpen: {
    type: "boolean",
    default: "false",
    description: "One date alone is a range too, such as “from 1 January”. The other end is null.",
  },
  locked: {
    type: '"start" | "end"',
    description:
      "A date that stays as it is while the other can be changed. It is submitted, and isn't checked.",
  },
  showLength: {
    type: "boolean",
    default: "false",
    description: "Writes how long the range is behind it, such as “5 days”.",
  },
  minuteStep: {
    type: "number",
    default: "1",
    description: "How many minutes the arrow keys add. Others can still be typed.",
  },
  names: {
    type: "[start: string, end: string]",
    description: "The names the start and the end are submitted under.",
  },
  labels: {
    type: "Partial<DateRangeFieldLabels>",
    description:
      "Your own words: startDate, endDate, clear and empty, and a sentence for each reason: incomplete, impossible, tooEarly, tooLate, unavailable, missing, reversed, tooShort, tooLong and crossed.",
  },
  onInvalid: {
    type: '(reason: DateRangeFieldProblem, side: "start" | "end" | null) => void',
    description:
      "Called when the focus leaves the field, or Enter is pressed, and what stands there can't be used. side is the date to mend, and null when it is about both.",
  },
  ...shared,
};

export default {
  kind: "component",
  id: "date-range-field",
  title: "Date Range Field",
  description: "A start and an end typed into one frame, checked as one range.",
  category: "dates",
  keywords: [
    "date range input",
    "from to",
    "start and end date",
    "period",
    "stay",
    "booking dates",
    "date filter",
    "validity",
  ],
  imports: ["DateRangeField", "Field", "FieldError", "FieldLabel"],
  usage:
    'export function StayField() {\n  return (\n    <Field validationMode="onBlur">\n      <FieldLabel>Your stay</FieldLabel>\n      <DateRangeField names={["from", "to"]} locale="en-GB" min="2026-12-24" />\n      <FieldError />\n    </Field>\n  );\n}',
  examples: [
    "date-range-field-basic",
    "date-range-field-filter",
    "date-range-field-open",
    "date-range-field-locked",
    "date-range-field-times",
  ],
  exampleTitles: {
    "date-range-field-basic": "A stay with a shortest length",
    "date-range-field-filter": "Above a list",
    "date-range-field-open": "Without an end",
    "date-range-field-locked": "A start that is fixed",
    "date-range-field-times": "With times",
  },
  notes: [
    {
      id: "whole",
      title: "When it speaks",
      text: "`onValueChange` hears nothing until both dates are whole. After that it hears each change, also a range that can't be used: the field says what is wrong with it and the form isn't sent. An end before the start stays as it was typed. The field never changes the two round, because more often one of them is a slip.",
    },
    {
      id: "paste",
      title: "Pasting a range",
      text: "A range from an email or a sheet fills both dates, whichever part it is put in: `24/12/2026 – 28/12/2026`, `24 – 28 December 2026`, `2026-12-24/2026-12-28`, or two cells side by side. One date alone goes to the side it is pasted into.",
    },
    {
      id: "days",
      title: "Days and nights",
      text: "`minDays`, `maxDays` and the length count both ends, as in Range Calendar: two nights are three days. With times the length is the time between them, and the limits still count days.",
      code: '<DateRangeField\n  showLength\n  minDays={3}\n  maxDays={14}\n  labels={{ tooShort: () => "Two nights at least." }}\n/>',
    },
    {
      id: "open",
      title: "A range with one end",
      text: "With `allowOpen` one date is enough, and `required` asks for one of them. The other end is `null`, and nothing is submitted for it. Say in the hint what an empty end means.",
    },
    {
      id: "translate",
      title: "In other languages",
      text: "The parts, their order and their names come from the browser. The sentences are English: pass yours in `labels`. Those about one date are told which one.",
      code: 'const labels = {\n  startDate: "Anreise",\n  endDate: "Abreise",\n  missing: (side: "start" | "end") =>\n    side === "end" ? "Bitte auch die Abreise eingeben." : "Bitte auch die Anreise eingeben.",\n  reversed: "Die Abreise liegt vor der Anreise.",\n};\n\n<DateRangeField locale="de-DE" labels={labels} />;',
    },
  ],
  props: [
    {
      component: "DateRangeField",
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
      granularity: ["month", "day", "minute"],
      state: ["default", "filled", "disabled", "read-only", "invalid", "locked"],
    },
    except: [
      {
        when: { granularity: ["minute"], size: ["sm", "lg"] },
        why: "The times add parts of the same kind, whose sizes the days show.",
      },
    ],
  },
  keyboard: [
    ...datePartsKeys,
    { keys: "A letter", action: "In the month, picks the next one that begins with it." },
  ],
  accessibility:
    "The frame is a group with the name, hint and error of its Field, and in it are two more: “Start date” and “End date”. Each part is a spinbutton whose name comes in the language of `locale`. The arrow keys go from one date into the other. Only the date that is wrong is marked, or both when it is about the two together. The length is read with the hint. Without a Field, give it an `aria-label`.",
  motion: datePartsMotion,
  size: {
    limit: 4200,
    why: "Two dates that speak as one, eleven sentences for what can be wrong with either or both, a locked side, and the looks of the frame.",
  },
} as const satisfies Item;
